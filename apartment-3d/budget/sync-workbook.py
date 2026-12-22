#!/usr/bin/env python3
"""Reconcile src/survey.js, the renovation workbook and the app's budget.

The default export reads saved formula caches. Only --apply-survey writes to
the workbook, after recalculating and validating a temporary copy.
"""

import argparse
from contextlib import nullcontext
from datetime import datetime
from decimal import Decimal, InvalidOperation, ROUND_CEILING
import json
from pathlib import Path
import posixpath
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import BadZipFile, ZipFile


MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
OFFICE_RELS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PACKAGE_RELS = "http://schemas.openxmlformats.org/package/2006/relationships"
NS = {"m": MAIN}
ROOMS = (
    ("r_living", "Stue"),
    ("r_dining", "Spisestue"),
    ("r_kitchen", "Kjøkken"),
    ("r_bed1", "Soverom 1"),
    ("r_bed2", "Soverom 2"),
    ("r_entry", "Entré og gang"),
)
TOLERANCE = Decimal("0.00001")
DIRECTORY = Path(__file__).resolve().parent


class WorkbookError(ValueError):
    """The workbook is missing data or no longer matches the supported layout."""


def text_content(element):
    return "".join(t.text or "" for t in element.iter(f"{{{MAIN}}}t"))


class Workbook:
    def __init__(self, path):
        self.sheets = {}
        with ZipFile(path) as archive:
            relationships = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
            targets = {}
            shared_strings_path = None
            for relationship in relationships.findall(f"{{{PACKAGE_RELS}}}Relationship"):
                if relationship.get("TargetMode") == "External":
                    continue
                target = relationship.get("Target", "")
                target = target.lstrip("/") if target.startswith("/") else posixpath.join("xl", target)
                target = posixpath.normpath(target)
                if target.startswith("../"):
                    raise WorkbookError("Workbook relationship points outside the XLSX archive")
                targets[relationship.get("Id")] = target
                if relationship.get("Type", "").endswith("/sharedStrings"):
                    shared_strings_path = target

            self.strings = []
            if shared_strings_path:
                shared_strings = ET.fromstring(archive.read(shared_strings_path))
                self.strings = [text_content(si) for si in shared_strings.findall("m:si", NS)]

            workbook = ET.fromstring(archive.read("xl/workbook.xml"))
            for sheet in workbook.findall("m:sheets/m:sheet", NS):
                relation_id = sheet.get(f"{{{OFFICE_RELS}}}id")
                if relation_id not in targets:
                    raise WorkbookError(f"Missing worksheet relationship for {sheet.get('name')!r}")
                root = ET.fromstring(archive.read(targets[relation_id]))
                self.sheets[sheet.get("name")] = {
                    cell.get("r"): cell for cell in root.findall("m:sheetData/m:row/m:c", NS)
                }

    def cell(self, sheet, address):
        if sheet not in self.sheets:
            raise WorkbookError(f"Missing worksheet {sheet!r}")
        cell = self.sheets[sheet].get(address)
        if cell is None:
            raise WorkbookError(f"Missing cell {sheet}!{address}")
        return cell

    def text(self, sheet, address):
        cell = self.cell(sheet, address)
        kind = cell.get("t")
        if kind == "inlineStr":
            inline = cell.find("m:is", NS)
            if inline is None:
                raise WorkbookError(f"Missing inline string at {sheet}!{address}")
            return text_content(inline)
        value = cell.find("m:v", NS)
        if value is None or value.text is None:
            raise WorkbookError(f"Missing text value at {sheet}!{address}")
        if kind == "s":
            try:
                return self.strings[int(value.text)]
            except (IndexError, ValueError) as error:
                raise WorkbookError(f"Invalid shared string at {sheet}!{address}") from error
        if kind == "e":
            raise WorkbookError(f"Excel error at {sheet}!{address}: {value.text}")
        return value.text

    def number(self, sheet, address, *, allow_negative=False):
        cell = self.cell(sheet, address)
        value = cell.find("m:v", NS)
        if value is None or not value.text:
            if cell.find("m:f", NS) is not None:
                raise WorkbookError(
                    f"Missing numeric formula cache at {sheet}!{address}. "
                    "Recalculate and save the workbook in Excel before syncing."
                )
            raise WorkbookError(f"Missing numeric value at {sheet}!{address}")
        if cell.get("t") not in (None, "n"):
            raise WorkbookError(f"Expected a number at {sheet}!{address}, got {value.text!r}")
        try:
            number = Decimal(value.text)
        except InvalidOperation as error:
            raise WorkbookError(f"Invalid number at {sheet}!{address}: {value.text!r}") from error
        if not number.is_finite() or (number < 0 and not allow_negative):
            kind = "finite number" if allow_negative else "finite non-negative number"
            raise WorkbookError(f"Expected a {kind} at {sheet}!{address}")
        return number

    def expect(self, sheet, address, expected):
        actual = self.text(sheet, address)
        if actual != expected:
            raise WorkbookError(
                f"Workbook layout changed at {sheet}!{address}: expected {expected!r}, got {actual!r}"
            )


def reconcile(actual, expected, label):
    if abs(actual - expected) > TOLERANCE:
        raise WorkbookError(f"Values do not reconcile for {label}: {actual} vs {expected}")


def money(materials, labour_min, labour_max, minimum, maximum, label):
    reconcile(minimum, materials + labour_min, f"{label} minimum")
    reconcile(maximum, materials + labour_max, f"{label} maximum")
    if labour_min > labour_max or minimum > maximum:
        raise WorkbookError(f"Minimum exceeds maximum for {label}")
    return {
        "materials": materials,
        "labourMin": labour_min,
        "labourMax": labour_max,
        "min": minimum,
        "max": maximum,
    }


def sum_costs(rooms, category):
    return {key: sum(room[category][key] for room in rooms) for key in rooms[0][category]}


def bathroom_costs(book, project_total):
    """Read two independent bathroom alternatives; never add both to the base."""
    for sheet, address, expected in (
        ("Grunnlag", "A77", "Bad – flis på flis"),
        ("Grunnlag", "A85", "Gulv til flislegging"),
        ("Grunnlag", "A86", "Netto vegg til flislegging"),
        ("Budsjett", "A69", "Flis på flis, gulv"),
        ("Budsjett", "A70", "Flis på flis, vegger"),
        ("Budsjett", "A75", "Uten dokumentasjon"),
        ("Budsjett", "A76", "Med dokumentasjon"),
    ):
        book.expect(sheet, address, expected)
    rate = lambda address: book.number("Grunnlag", address)
    assumptions = {
        "width": rate("B80"), "depth": rate("B81"), "height": rate("B82"),
        "doorWidth": rate("B83"), "doorHeight": rate("B84"),
        "tileWaste": rate("B87"), "floorTilePerM2": rate("B88"),
        "wallTilePerM2": rate("B89"), "consumablesPerM2": rate("B90"),
        "floorPackSize": rate("B212"), "wallPackSize": rate("B213"),
        "floorLabour": {"min": rate("B93"), "max": rate("D93")},
        "wallLabour": {"min": rate("B94"), "max": rate("D94")},
        "documentation": {"min": rate("B95"), "max": rate("D95")},
    }
    for key in ("width", "depth", "height", "doorWidth", "doorHeight"):
        if assumptions[key] <= 0:
            raise WorkbookError(f"Bathroom {key} must be positive")
    for key in ("floorLabour", "wallLabour", "documentation"):
        if assumptions[key]["min"] > assumptions[key]["max"]:
            raise WorkbookError(f"Bathroom {key} minimum exceeds maximum")
    floor_area, wall_area = rate("B85"), rate("B86")
    reconcile(floor_area, assumptions["width"] * assumptions["depth"], "bathroom floor area")
    reconcile(wall_area, 2 * (assumptions["width"] + assumptions["depth"]) * assumptions["height"]
              - assumptions["doorWidth"] * assumptions["doorHeight"], "bathroom wall area")
    if floor_area <= 0 or wall_area <= 0:
        raise WorkbookError("Bathroom areas must be positive")
    reconcile(floor_area, book.number("Budsjett", "B66"), "bathroom floor budget area")
    reconcile(wall_area, book.number("Budsjett", "E66"), "bathroom wall budget area")
    quantities = {}
    for category, row, area, pack_key, material_key in (
        ("floor", 212, floor_area, "floorPackSize", "floorTilePerM2"),
        ("walls", 213, wall_area, "wallPackSize", "wallTilePerM2"),
    ):
        pack_size = assumptions[pack_key]
        if pack_size <= 0:
            raise WorkbookError(f"Bathroom {category} pack size must be positive")
        quantity = {"requiredArea": rate(f"D{row}"), "packCount": rate(f"E{row}"),
                    "purchasedArea": rate(f"F{row}"), "tileCost": rate(f"G{row}")}
        reconcile(quantity["requiredArea"], area * (1 + assumptions["tileWaste"]), f"bathroom {category} required area")
        reconcile(quantity["packCount"], (quantity["requiredArea"] / pack_size).to_integral_value(rounding=ROUND_CEILING), f"bathroom {category} packs")
        reconcile(quantity["purchasedArea"], quantity["packCount"] * pack_size, f"bathroom {category} purchased area")
        reconcile(quantity["tileCost"], quantity["purchasedArea"] * assumptions[material_key], f"bathroom {category} tile cost")
        quantities[category] = quantity
    costs = {}
    for category, row, area, material_key, labour_key in (
        ("floor", 69, floor_area, "floorTilePerM2", "floorLabour"),
        ("walls", 70, wall_area, "wallTilePerM2", "wallLabour"),
    ):
        value = lambda column: book.number("Budsjett", f"{column}{row}")
        cost = money(value("B"), value("C"), value("D"), value("E"), value("F"), f"bathroom {category}")
        reconcile(cost["materials"], quantities[category]["tileCost"] + area * assumptions["consumablesPerM2"], f"bathroom {category} material rate")
        for side, suffix in (("min", "Min"), ("max", "Max")):
            reconcile(cost[f"labour{suffix}"], area * assumptions[labour_key][side],
                      f"bathroom {category} labour {side}")
        costs[category] = cost
    for key, column in (("materials", "B"), ("labourMin", "C"), ("labourMax", "D"), ("min", "E"), ("max", "F")):
        reconcile(costs["floor"][key] + costs["walls"][key], book.number("Budsjett", f"{column}71"),
                  f"bathroom tile subtotal {key}")
    reconcile(assumptions["documentation"]["min"], book.number("Budsjett", "C72"), "documentation minimum")
    reconcile(assumptions["documentation"]["max"], book.number("Budsjett", "D72"), "documentation maximum")
    scenarios = []
    for scenario_id, row, overview_row in (("withoutDocumentation", 75, 21), ("withDocumentation", 76, 22)):
        value = lambda column: book.number("Budsjett", f"{column}{row}")
        label = book.text("Budsjett", f"A{row}")
        documentation = assumptions["documentation"] if scenario_id == "withDocumentation" else {"min": Decimal(0), "max": Decimal(0)}
        total = money(value("B"), value("C"), value("D"), value("E"), value("F"), f"bathroom {label}")
        reconcile(total["materials"], costs["floor"]["materials"] + costs["walls"]["materials"], f"{label} materials")
        project = {"min": value("G"), "max": value("H")}
        book.expect("Oversikt", f"A{overview_row}", label)
        for side, suffix, bath_col, project_col in (("min", "Min", "B", "D"), ("max", "Max", "C", "E")):
            reconcile(total[f"labour{suffix}"], costs["floor"][f"labour{suffix}"] + costs["walls"][f"labour{suffix}"]
                      + documentation[side], f"{label} labour {side}")
            reconcile(total[side], costs["floor"][side] + costs["walls"][side] + documentation[side], f"{label} total {side}")
            reconcile(project[side], project_total[side] + total[side], f"{label} project {side}")
            reconcile(total[side], book.number("Oversikt", f"{bath_col}{overview_row}"), f"{label} overview bathroom {side}")
            reconcile(project[side], book.number("Oversikt", f"{project_col}{overview_row}"), f"{label} overview project {side}")
        scenarios.append({"id": scenario_id, "label": label, "floor": costs["floor"], "walls": costs["walls"],
                          "documentation": documentation, "total": total, "projectTotal": project})
    sources = []
    for row in (46, 107, 108, 109, 110, 111, 226):
        label = re.sub(r"^\[\d+\]\s*", "", book.text("Grunnlag", f"A{row}"))
        url = book.text("Grunnlag", f"B{row}")
        if not url.startswith("https://"):
            raise WorkbookError(f"Expected an HTTPS bathroom source at Grunnlag!B{row}")
        sources.append({"label": label, "url": url})
    return {"id": "r_bath", "name": "Bad", "floorArea": floor_area, "wallArea": wall_area,
            "ceilingPriced": False, "scope": book.text("Grunnlag", "A97") + " " + book.text("Grunnlag", "A99"),
            "assumptions": assumptions, "materialQuantities": quantities, "scenarios": scenarios, "sources": sources,
            "notes": [book.text("Grunnlag", f"A{row}") for row in (98, 100, 101, 102, 103, 104, 113)]}


def kitchen_costs(book, project_total, bathroom):
    """Export fit-out once, separately from the room's already priced surfaces."""
    for sheet, address, expected in (
        ("Grunnlag", "A116", "Nytt kjøkken – IKEA med spesialfronter"),
        ("Grunnlag", "A139", "Hvitevare"),
        ("Grunnlag", "A146", "Sum hvitevarer"),
        ("Budsjett", "A101", "Sum nytt kjøkken"),
        ("Oversikt", "A31", "Nytt kjøkken"),
    ):
        book.expect(sheet, address, expected)
    assumptions = {"cabinetModules": book.number("Grunnlag", "B119"),
                   "worktopLength": book.number("Grunnlag", "B120"),
                   "frontFinish": book.text("Grunnlag", "B121")}
    if assumptions["cabinetModules"] <= 0 or assumptions["worktopLength"] <= 0 or not assumptions["frontFinish"].strip():
        raise WorkbookError("Kitchen scope assumptions must be populated and positive")
    item_specs = (
        ("metod", "METOD-skrog og innredning"),
        ("fronts", "Spesialfronter, dekksider og sokler"),
        ("worktop", "Laminatbenkeplate og skjøtebeslag"),
        ("sinkTap", "Kum og blandebatteri"),
        ("handlesLighting", "Håndtak og benkebelysning"),
        ("plumbingParts", "Rørdeler og lekkasjestopper"),
        ("electricalParts", "Elektromateriell/komfyrvakt"),
        ("appliances", "Nye hvitevarer, 6 stk"),
        ("assembly", "Kjøkkenmontering"),
        ("plumber", "Rørleggertilkopling"),
        ("electrician", "Elektrikertilkopling"),
        ("demolition", "Riving og avfall"),
        ("deliveryMeasurement", "Frakt og kontrollmåling"),
    )
    items = []
    for index, (item_id, label) in enumerate(item_specs):
        input_row, budget_row = 124 + index, 88 + index
        book.expect("Grunnlag", f"A{input_row}", label)
        book.expect("Budsjett", f"A{budget_row}", label)
        source = lambda column: book.number("Grunnlag", f"{column}{input_row}")
        value = lambda column: book.number("Budsjett", f"{column}{budget_row}")
        quantity, unit_material = source("B"), source("D")
        unit = book.text("Grunnlag", f"C{input_row}")
        if not unit.strip():
            raise WorkbookError(f"Missing kitchen unit at Grunnlag!C{input_row}")
        cost = money(value("B"), value("C"), value("D"), value("E"), value("F"), f"kitchen {label}")
        reconcile(cost["materials"], quantity * unit_material, f"kitchen {label} material quantity")
        reconcile(cost["labourMin"], quantity * source("E"), f"kitchen {label} labour minimum")
        reconcile(cost["labourMax"], quantity * source("F"), f"kitchen {label} labour maximum")
        if source("E") > source("F"):
            raise WorkbookError(f"Kitchen unit labour minimum exceeds maximum for {label}")
        items.append({"id": item_id, "label": label, "quantity": quantity, "unit": unit,
                      "unitMaterial": unit_material, **cost})
    total = money(*(book.number("Budsjett", f"{column}101") for column in ("B", "C", "D", "E", "F")), "kitchen total")
    for key, column in (("materials", "B"), ("labourMin", "C"), ("labourMax", "D"), ("min", "E"), ("max", "F")):
        reconcile(total[key], sum(item[key] for item in items), f"kitchen total {key}")
        reconcile(total[key], book.number("Oversikt", f"{column}31"), f"kitchen overview {key}")
    appliance_specs = (
        ("fridge", "FORSNÄS kjøleskap"), ("freezer", "FORSNÄS fryseskap"),
        ("dishwasher", "RÅGLANDA oppvaskmaskin"), ("oven", "FRILLESBO IKEA 500 dampovn"),
        ("hob", "MATMÄSSIG induksjonstopp"), ("hood", "UNDERVERK 60 cm ventilator"),
    )
    appliances = []
    for index, (appliance_id, label) in enumerate(appliance_specs):
        row = 140 + index
        book.expect("Grunnlag", f"A{row}", label)
        quantity, unit_material, materials = (book.number("Grunnlag", f"{column}{row}") for column in ("B", "D", "E"))
        reconcile(materials, quantity * unit_material, f"{label} material quantity")
        appliances.append({"id": appliance_id, "label": label, "quantity": quantity,
                           "unitMaterial": unit_material, "materials": materials})
    appliance_total = sum(appliance["materials"] for appliance in appliances)
    reconcile(appliance_total, book.number("Grunnlag", "E146"), "appliance subtotal")
    reconcile(appliance_total, book.number("Grunnlag", "D131"), "appliance material unit input")
    project = {"min": book.number("Budsjett", "B104"), "max": book.number("Budsjett", "C104")}
    for side, column in (("min", "B"), ("max", "C")):
        reconcile(project[side], project_total[side] + total[side], f"project with kitchen {side}")
        reconcile(project[side], book.number("Oversikt", f"{column}35"), f"project with kitchen overview {side}")
    combinations = []
    for index, scenario in enumerate(bathroom["scenarios"]):
        budget_row, overview_row = 105 + index, 36 + index
        combined = {"bathroomScenarioId": scenario["id"], "label": scenario["label"]}
        for side, column in (("min", "B"), ("max", "C")):
            combined[side] = book.number("Budsjett", f"{column}{budget_row}")
            reconcile(combined[side], project[side] + scenario["total"][side], f"kitchen + {scenario['label']} {side}")
            reconcile(combined[side], book.number("Oversikt", f"{column}{overview_row}"), f"kitchen bathroom overview {side}")
        combinations.append(combined)
    sources = []
    for row in (46, *range(159, 169), *range(228, 232)):
        label = re.sub(r"^\[\d+\]\s*", "", book.text("Grunnlag", f"A{row}"))
        url = book.text("Grunnlag", f"B{row}")
        if not url.startswith("https://"):
            raise WorkbookError(f"Expected an HTTPS kitchen source at Grunnlag!B{row}")
        sources.append({"label": label, "url": url})
    return {"id": "kitchenFitout", "roomId": "r_kitchen", "name": "Nytt kjøkken",
            "scope": book.text("Grunnlag", "A148"), "assumptions": assumptions,
            "items": items, "appliances": appliances, "total": total, "projectTotal": project,
            "projectWithBathroom": combinations, "sources": sources,
            "notes": [book.text("Grunnlag", f"A{row}") for row in (*range(149, 157), 170)]}


def ceiling_panel_costs(book, kitchen):
    """Price whole HDPS panels and remove the replaced hallway filling once."""
    for sheet, address, expected in (
        ("Grunnlag", "A173", "Spiletak – bad og gang til bad"),
        ("Budsjett", "A119", "Sum spiletak"),
        ("Budsjett", "A122", "Taksparkling i gang"),
        ("Budsjett", "A125", "Spiletak minus taksparkling"),
        ("Oversikt", "A47", "Sum spiletak"),
    ):
        book.expect(sheet, address, expected)
    product = {"label": book.text("Grunnlag", "B175"), "url": book.text("Grunnlag", "B202"),
               "unitPrice": book.number("Grunnlag", "B176"),
               "panelLength": book.number("Grunnlag", "B177"),
               "panelWidth": book.number("Grunnlag", "B178")}
    if product["panelLength"] <= 0 or product["panelWidth"] <= 0 or not product["url"].startswith("https://"):
        raise WorkbookError("Ceiling panel dimensions must be positive and product URL must be HTTPS")
    adhesive = {"label": "Deco Pluss 290 ml", "url": book.text("Grunnlag", "B227"),
                "unitPrice": book.number("Grunnlag", "B216"),
                "fullPanelsPerCartridge": book.number("Grunnlag", "B217")}
    if adhesive["fullPanelsPerCartridge"] <= 0 or not adhesive["url"].startswith("https://"):
        raise WorkbookError("Adhesive coverage must be positive and source URL must be HTTPS")
    rooms = []
    for room_id, name, input_row, rate_row, budget_row, overview_row in (
        ("bathroom", "Bad", 182, 186, 117, 45),
        ("hallway", "Gang til bad", 183, 187, 118, 46),
    ):
        for sheet, row in (("Grunnlag", input_row), ("Budsjett", budget_row), ("Oversikt", overview_row)):
            book.expect(sheet, f"A{row}", name)
        source = lambda column: book.number("Grunnlag", f"{column}{input_row}")
        rate = lambda column: book.number("Grunnlag", f"{column}{rate_row}")
        value = lambda column: book.number("Budsjett", f"{column}{budget_row}")
        length, width, area, count = (source(column) for column in ("B", "C", "D", "E"))
        if length <= 0 or width <= 0 or area <= 0:
            raise WorkbookError(f"Ceiling panel room dimensions must be positive for {name}")
        if length > product["panelLength"]:
            raise WorkbookError(f"Panel is too short for {name}; a new cut/joint plan is required")
        reconcile(area, length * width, f"{name} ceiling panel area")
        reconcile(count, (width / product["panelWidth"]).to_integral_value(rounding=ROUND_CEILING), f"{name} whole panel count")
        panel_materials, accessories = source("F"), source("G")
        reconcile(panel_materials, count * product["unitPrice"], f"{name} panel material price")
        glue_row = 221 if room_id == "bathroom" else 222
        equivalent_panels = book.number("Grunnlag", f"B{glue_row}")
        reconcile(equivalent_panels, count * length / product["panelLength"], f"{name} cut panel length equivalents")
        glue = {"cartridges": book.number("Grunnlag", f"C{glue_row}"), "materials": book.number("Grunnlag", f"D{glue_row}")}
        reconcile(glue["cartridges"], (equivalent_panels / adhesive["fullPanelsPerCartridge"]).to_integral_value(rounding=ROUND_CEILING), f"{name} whole adhesive cartridges")
        reconcile(glue["materials"], glue["cartridges"] * adhesive["unitPrice"], f"{name} adhesive cost")
        trims = book.number("Grunnlag", f"E{glue_row}")
        reconcile(trims, book.number("Grunnlag", "B179"), f"{name} ceiling trims")
        reconcile(accessories, trims + glue["materials"], f"{name} ceiling accessories")
        reconcile(accessories, book.number("Grunnlag", f"F{glue_row}"), f"{name} ceiling accessories subtotal")
        installation = {"min": area * rate("B"), "max": area * rate("C")}
        electrical = {"min": rate("E"), "max": rate("F")}
        if installation["min"] > installation["max"] or electrical["min"] > electrical["max"]:
            raise WorkbookError(f"Ceiling panel labour minimum exceeds maximum for {name}")
        cost = money(value("C"), value("D"), value("E"), value("F"), value("G"), f"{name} ceiling panels")
        reconcile(area, value("B"), f"{name} ceiling budget area")
        reconcile(cost["materials"], panel_materials + accessories, f"{name} ceiling materials")
        for side, suffix in (("min", "Min"), ("max", "Max")):
            reconcile(cost[f"labour{suffix}"], installation[side] + electrical[side], f"{name} ceiling labour {side}")
        for key, column in (("materials", "C"), ("labourMin", "D"), ("labourMax", "E"), ("min", "F"), ("max", "G")):
            reconcile(cost[key], book.number("Oversikt", f"{column}{overview_row}"), f"{name} ceiling overview {key}")
        reconcile(area, book.number("Oversikt", f"B{overview_row}"), f"{name} ceiling overview area")
        rooms.append({"id": room_id, "name": name, "area": area, "length": length, "width": width,
                      "panelCount": count, "panelMaterials": panel_materials, "accessories": accessories,
                      "adhesive": glue, "trims": trims,
                      "installation": installation, "electrical": electrical, "cost": cost})
    total = money(*(book.number("Budsjett", f"{column}119") for column in ("C", "D", "E", "F", "G")), "ceiling panels total")
    total_area = sum(room["area"] for room in rooms)
    reconcile(total_area, book.number("Budsjett", "B119"), "ceiling panels total area")
    reconcile(total_area, book.number("Oversikt", "B47"), "ceiling panels overview total area")
    for key, column in (("materials", "C"), ("labourMin", "D"), ("labourMax", "E"), ("min", "F"), ("max", "G")):
        reconcile(total[key], sum(room["cost"][key] for room in rooms), f"ceiling panel total {key}")
        reconcile(total[key], book.number("Oversikt", f"{column}47"), f"ceiling panel overview total {key}")
    credit = {"area": book.number("Budsjett", "B122"), "min": book.number("Budsjett", "C122"), "max": book.number("Budsjett", "D122")}
    reconcile(credit["area"], rooms[1]["area"], "hall ceiling filling replacement area")
    reconcile(credit["area"], book.number("Grunnlag", "B189"), "hall replacement input area")
    entrance_area = book.number("Grunnlag", "B11")
    if credit["area"] > entrance_area:
        raise WorkbookError("Hall ceiling replacement area exceeds priced entrance ceiling area")
    reconcile(entrance_area - credit["area"], book.number("Grunnlag", "B190"), "entrance ceiling remaining filled")
    net = {}
    for side, case, credit_col, overview_col, rate_col in (
        ("min", "lowCase", "C", "B", "B"), ("max", "highCase", "D", "C", "D"),
    ):
        reconcile(credit[side], credit["area"] * book.number("Grunnlag", f"{rate_col}27"), f"replaced ceiling filling {side}")
        reconcile(credit[side], book.number("Oversikt", f"{overview_col}50"), f"replacement credit overview {side}")
        net[case] = book.number("Budsjett", f"{overview_col}125", allow_negative=True)
        reconcile(net[case], total[side] - credit[side], f"ceiling panel project delta {case}")
        reconcile(net[case], book.number("Oversikt", f"{overview_col}52", allow_negative=True), f"ceiling delta overview {case}")
    # Deltas are signed paired cases, not an ordinary ordered min/max interval.
    prior = {"withoutBathroom": kitchen["projectTotal"]}
    prior.update({item["bathroomScenarioId"]: item for item in kitchen["projectWithBathroom"]})
    projects = []
    for index, project_id in enumerate(("withoutBathroom", "withoutDocumentation", "withDocumentation")):
        budget_row, overview_row = 128 + index, 56 + index
        label = book.text("Budsjett", f"A{budget_row}")
        book.expect("Oversikt", f"A{overview_row}", label)
        project = {"id": project_id, "label": label}
        for side, case, column in (("min", "lowCase", "B"), ("max", "highCase", "C")):
            project[side] = book.number("Budsjett", f"{column}{budget_row}")
            reconcile(project[side], prior[project_id][side] + net[case], f"project with ceiling panels {label} {side}")
            reconcile(project[side], book.number("Oversikt", f"{column}{overview_row}"), f"ceiling project overview {label} {side}")
        if project["min"] > project["max"]:
            raise WorkbookError(f"Project minimum exceeds maximum for {label}")
        projects.append(project)
    sources = []
    for row in (46, 202, 203, 204, 227):
        label = re.sub(r"^\[\d+\]\s*", "", book.text("Grunnlag", f"A{row}"))
        url = book.text("Grunnlag", f"B{row}")
        if not url.startswith("https://"):
            raise WorkbookError(f"Expected an HTTPS ceiling source at Grunnlag!B{row}")
        sources.append({"label": label, "url": url})
    return {"name": book.text("Grunnlag", "A173"), "product": product, "adhesive": adhesive, "rooms": rooms,
            "total": total, "replacementCredit": credit, "netAddition": net, "projectTotals": projects,
            "sources": sources, "notes": [book.text("Grunnlag", f"A{row}") for row in (*range(192, 200), 205, 218, 224)]}


def read_survey():
    result = subprocess.run(
        ["node", "-p", "JSON.stringify(require('./src/survey.js').budget)"],
        cwd=DIRECTORY.parent, stdout=subprocess.PIPE, text=True, check=True,
    )
    return json.loads(result.stdout, parse_float=Decimal, parse_int=Decimal)


def survey_cells(survey):
    """The Grunnlag import contract, shared by the updater and drift check."""
    bath = survey["r_bath"]
    width, depth = bath["dimensions"][0]
    hall_width, hall_length = survey["r_entry"]["dimensions"][1]
    cells = {
        "B15": survey["ceilingHeight"], "B16": survey["rehabDrop"],
        "B80": width, "B81": depth, "B82": bath["tileHeight"],
        "B83": bath["doorWidth"], "B84": bath["doorHeight"],
        "B183": hall_length, "C183": hall_width,
    }
    for row, (room_id, _) in enumerate(ROOMS, start=6):
        room = survey[room_id]
        for column, key in zip("BCD", ("area", "perimeter", "openings")):
            cells[f"{column}{row}"] = room[key]
    return cells


def export_workbook(path, survey=None):
    if survey is None:
        survey = read_survey()
    book = Workbook(path)
    for sheet, address, expected in (
        ("Oversikt", "B5", "Gulv"),
        ("Oversikt", "D5", "Vegger"),
        ("Oversikt", "F5", "Tak"),
        ("Oversikt", "H5", "Totalt"),
        ("Budsjett", "B7", "Materiell vegger fast"),
        ("Budsjett", "G7", "Taksparkling min"),
        ("Budsjett", "D52", "Materiell fast"),
        ("Budsjett", "E52", "Legging arbeid min"),
        ("Grunnlag", "G5", "Netto vegg (m²)"),
        ("Grunnlag", "A20", "Veggmaterialer"),
        ("Grunnlag", "A27", "Taksparkling, kun arbeid"),
        ("Grunnlag", "A58", "Materialpris gulv"),
    ):
        book.expect(sheet, address, expected)

    for address, expected in survey_cells(survey).items():
        if abs(book.number("Grunnlag", address) - expected) > Decimal("0.00000001"):
            raise WorkbookError(
                f"Grunnlag!{address} differs from src/survey.js (expected {expected}). "
                "Run python3 budget/sync-workbook.py --apply-survey from apartment-3d."
            )
    reconcile(book.number("Grunnlag", "B19"), survey["r_bath"]["area"], "bathroom ceiling")
    for address, value in zip(("B182", "C182"), survey["r_bath"]["dimensions"][0]):
        reconcile(book.number("Grunnlag", address), value, f"bathroom panel dimension {address}")

    rooms = []
    for index, (room_id, name) in enumerate(ROOMS):
        overview_row, wall_row, floor_row, area_row = index + 7, index + 8, index + 53, index + 6
        for sheet, row in (("Oversikt", overview_row), ("Budsjett", wall_row),
                           ("Budsjett", floor_row), ("Grunnlag", area_row)):
            book.expect(sheet, f"A{row}", name)
        ov = lambda column: book.number("Oversikt", f"{column}{overview_row}")
        wall = lambda column: book.number("Budsjett", f"{column}{wall_row}")
        floor = lambda column: book.number("Budsjett", f"{column}{floor_row}")
        area = book.number("Grunnlag", f"B{area_row}")
        dimensions = survey[room_id]["dimensions"]
        reconcile(area, sum(w * length for w, length in dimensions), f"{name} survey area")
        perimeter = book.number("Grunnlag", f"C{area_row}")
        openings = book.number("Grunnlag", f"D{area_row}")
        wall_area = book.number("Grunnlag", f"G{area_row}")
        reconcile(wall_area, perimeter * survey["ceilingHeight"] - openings, f"{name} net wall area")
        reconcile(area, floor("B"), f"{name} floor area")
        floor_cost = money(floor("D"), floor("E"), floor("F"), ov("B"), ov("C"), f"{name} floor")
        floor_cost["purchasedArea"] = floor("C")
        reconcile(floor_cost["min"], floor("G"), f"{name} floor budget minimum")
        reconcile(floor_cost["max"], floor("H"), f"{name} floor budget maximum")
        wall_cost = money(wall("B"), wall("C") + wall("E"), wall("D") + wall("F"),
                          ov("D"), ov("E"), f"{name} walls")
        wall_cost.update(installationMin=wall("C"), installationMax=wall("D"),
                         fillingMin=wall("E"), fillingMax=wall("F"))
        ceiling_cost = money(Decimal(0), wall("G"), wall("H"), ov("F"), ov("G"), f"{name} ceiling")
        total = money(floor_cost["materials"] + wall_cost["materials"],
                      floor_cost["labourMin"] + wall_cost["labourMin"] + ceiling_cost["labourMin"],
                      floor_cost["labourMax"] + wall_cost["labourMax"] + ceiling_cost["labourMax"],
                      ov("H"), ov("I"), f"{name} total")
        reconcile(total["min"], floor("I"), f"{name} all measures minimum")
        reconcile(total["max"], floor("J"), f"{name} all measures maximum")
        rooms.append({"id": room_id, "name": name, "dimensions": dimensions, "floorArea": area,
                      "wallPerimeter": perimeter, "openingArea": openings, "wallArea": wall_area,
                      "floor": floor_cost, "walls": wall_cost, "ceiling": ceiling_cost, "total": total})

    totals = {category: sum_costs(rooms, category) for category in ("floor", "walls", "ceiling", "total")}
    for category, min_column, max_column, budget_row in (
        ("floor", "B", "C", 22), ("walls", "D", "E", 20),
        ("ceiling", "F", "G", 21), ("total", "H", "I", 23),
    ):
        reconcile(totals[category]["min"], book.number("Oversikt", f"{min_column}13"), f"total {category} minimum")
        reconcile(totals[category]["max"], book.number("Oversikt", f"{max_column}13"), f"total {category} maximum")
        for key, column in (("labourMin", "C"), ("labourMax", "D"), ("min", "E"), ("max", "F")):
            reconcile(totals[category][key], book.number("Budsjett", f"{column}{budget_row}"), f"budget {category} {key}")
        if category != "ceiling":
            reconcile(totals[category]["materials"], book.number("Budsjett", f"B{budget_row}"), f"budget {category} materials")
    for key, column in (("installationMin", "C"), ("installationMax", "D"), ("fillingMin", "E"), ("fillingMax", "F")):
        reconcile(totals["walls"][key], book.number("Budsjett", f"{column}14"), f"wall {key}")
    reconcile(sum(room["floorArea"] for room in rooms), book.number("Grunnlag", "B12"), "total floor area")
    reconcile(sum(room["wallArea"] for room in rooms), book.number("Grunnlag", "G12"), "total wall area")

    rate = lambda address: book.number("Grunnlag", address)
    assumptions = {
        "wallMaterialPerM2": rate("B20"),
        "wallInstallation": {"min": rate("B23"), "max": rate("D23")},
        "wallFilling": {"min": rate("B24"), "max": rate("D24")},
        "ceilingFilling": {"min": rate("B27"), "max": rate("D27")},
        "floorMaterialPerM2": rate("B58"), "floorWaste": rate("B59"),
        "floorPackSize": rate("B211"), "floorPackCount": rate("E211"),
        "floorPurchasedArea": rate("F211"), "floorRequiredArea": rate("D211"),
        "ceilingHeight": rate("B15"),
        "floorInstallation": {"min": rate("B61"), "max": rate("D61")},
        "reserve": rate("B18"),
    }
    floor_area_total = sum(room["floorArea"] for room in rooms)
    if assumptions["floorPackSize"] <= 0:
        raise WorkbookError("Floor pack size must be positive")
    reconcile(assumptions["floorRequiredArea"], floor_area_total * (1 + assumptions["floorWaste"]), "floor required purchase area")
    reconcile(assumptions["floorPackCount"], (assumptions["floorRequiredArea"] / assumptions["floorPackSize"]).to_integral_value(rounding=ROUND_CEILING), "whole floor packs")
    reconcile(assumptions["floorPurchasedArea"], assumptions["floorPackCount"] * assumptions["floorPackSize"], "floor purchased area")
    reconcile(totals["floor"]["purchasedArea"], assumptions["floorPurchasedArea"], "allocated floor purchase area")
    reconcile(totals["floor"]["materials"], rate("G211"), "floor order material cost")
    for room in rooms:
        for category, cost_key, expected in (
            ("walls", "materials", room["wallArea"] * assumptions["wallMaterialPerM2"]),
            ("floor", "materials", room["floor"]["purchasedArea"] * assumptions["floorMaterialPerM2"]),
        ):
            reconcile(room[category][cost_key], expected, f"{room['name']} {category} material rate")
        reconcile(room["floor"]["purchasedArea"], assumptions["floorPurchasedArea"] * room["floorArea"] / floor_area_total,
                  f"{room['name']} shared floor purchase allocation")
        for side, suffix in (("min", "Min"), ("max", "Max")):
            for category, cost_key, area_key, rate_key in (
                ("floor", f"labour{suffix}", "floorArea", "floorInstallation"),
                ("walls", f"installation{suffix}", "wallArea", "wallInstallation"),
                ("walls", f"filling{suffix}", "wallArea", "wallFilling"),
                ("ceiling", f"labour{suffix}", "floorArea", "ceilingFilling"),
            ):
                reconcile(room[category][cost_key], room[area_key] * assumptions[rate_key][side],
                          f"{room['name']} {category} {cost_key} rate")

    checked_date = re.search(r"\b(\d{2}\.\d{2}\.\d{4})\b", book.text("Grunnlag", "A55"))
    if not checked_date:
        raise WorkbookError("Missing source-price date in Grunnlag!A55")
    as_of = datetime.strptime(checked_date.group(1), "%d.%m.%Y").date().isoformat()
    sources = []
    for row in (46, 47, 48, 49, 65, 66):
        label = re.sub(r"^\[\d+\]\s*", "", book.text("Grunnlag", f"A{row}"))
        url = book.text("Grunnlag", f"B{row}")
        if not url.startswith("https://"):
            raise WorkbookError(f"Expected an HTTPS source in Grunnlag!B{row}")
        sources.append({"label": label, "url": url})

    bathroom = bathroom_costs(book, totals["total"])
    kitchen = kitchen_costs(book, totals["total"], bathroom)
    ceiling_panels = ceiling_panel_costs(book, kitchen)
    return {"currency": "NOK", "vatIncluded": True, "asOf": as_of,
            "rooms": rooms, "totals": totals, "assumptions": assumptions, "sources": sources,
            "bathroom": bathroom,
            "kitchen": kitchen,
            "ceilingPanels": ceiling_panels,
            "excludedScope": "Avgrensninger for romtabellens gulv, vegger og tak. Kjøkken og spiletak har egne inkluderte tjenester.",
            "excluded": ["Utbedring av våtromsavvik", "Maling og grunning", "Elektro", "Sparkelmateriell",
                         "Nye gipstak og senking", "Riving og demontering", "Avretting og oppretting",
                         "Listverk, profiler og smyg", "Gesimser og gardinlomme", "Frakt og oppmøte", "Reserve"],
            "scope": {"floor": "Fiskeben klikkvinyl med integrert underlag. Hele pakker kjøpes i ett samlet innkjøp og materialmengden fordeles etter gulvareal.",
                      "walls": "6,5 mm rehabgips og sparkling av skjøter, skruer og hjørner, med sliping.",
                      "ceiling": "Sparkling av eksisterende tak, kun arbeid. Sparkelmateriell er ikke priset."}}


def json_value(value):
    if isinstance(value, Decimal):
        value = value.quantize(Decimal("0.000001"))
        return int(value) if value == value.to_integral_value() else float(value)
    if isinstance(value, dict):
        return {key: json_value(item) for key, item in value.items()}
    if isinstance(value, list):
        return [json_value(item) for item in value]
    return value


def sync(workbook, output, check, apply_survey):
    survey = read_survey()
    with TemporaryDirectory(dir=workbook.parent) if apply_survey else nullcontext() as scratch:
        source = workbook
        if apply_survey:
            source = Path(scratch) / workbook.name
            subprocess.run(
                ["node", str(DIRECTORY / "apply-survey.mjs"), str(workbook), str(source)],
                input=json.dumps(survey_cells(survey), default=float, allow_nan=False),
                text=True, check=True,
            )
        contents = json.dumps(json_value(export_workbook(source, survey)), ensure_ascii=False, indent=2, allow_nan=False) + "\n"
        if check:
            if not output.is_file() or output.read_text(encoding="utf-8") != contents:
                raise WorkbookError(f"{output} is missing or stale. Run python3 budget/sync-workbook.py from apartment-3d.")
            print("Budget JSON matches the workbook and src/survey.js.")
            return
        if apply_survey:
            source.replace(workbook)
        output.write_text(contents, encoding="utf-8")
        print(f"Exported {output}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Fail on measurement or budget drift without writing files")
    mode.add_argument("--apply-survey", action="store_true", help="Refresh the workbook from src/survey.js, recalculate and export")
    parser.add_argument("--workbook", type=Path, default=DIRECTORY / "Oppussingsbudsjett.xlsx", help="Source XLSX (default: sibling workbook)")
    parser.add_argument("--output", type=Path, default=DIRECTORY / "costs.json", help="Export path (default: sibling costs.json)")
    args = parser.parse_args()
    try:
        sync(args.workbook, args.output, args.check, args.apply_survey)
    except (WorkbookError, OSError, BadZipFile, ET.ParseError, KeyError, ValueError, subprocess.CalledProcessError) as error:
        print(f"Budget sync failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

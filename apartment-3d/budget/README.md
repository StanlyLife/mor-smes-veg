# Oppussingsbudsjett

Felles rommål, åpninger og takhøyder ligger i [survey.js](../src/survey.js). `Oppussingsbudsjett.xlsx` inneholder priser, mengdeberegninger og tilvalg for bad, nytt kjøkken og spiletak. Nettappen bruker `costs.json`.

[Priskontroll 30.10.2026](priskontroll.md) beskriver bekreftede referansepriser, korrigeringer og usikkerhet. Beløpene er budsjettanslag, ikke tilbud på oppdraget.

## Oppdatering

Kjør kommandoene fra `apartment-3d`. Ved nye mål endrer du `src/survey.js` og kjører

```sh
python3 budget/sync-workbook.py --apply-survey
python3 budget/sync-workbook.py --check
```

Oppdateringen fyller inn gulvareal, fysiske vegglengder, åpninger, høyder og mål for bad og gang i `Grunnlag`. Den beregner en midlertidig kopi og avstemmer summer og arealer før den erstatter regnearket og eksporterer JSON. Lukk regnearket først. Eventuelle måloverstyringer i Excel erstattes med felles mål. Prisene beholdes.

Bare `--apply-survey` krever `@oai/artifact-tool`. Skriptet bruker Codex-miljøet i `~/.cache/codex-runtimes/codex-primary-runtime/dependencies/node` eller en mappe angitt med `ARTIFACT_TOOL_RUNTIME` som inneholder `node_modules/@oai/artifact-tool`.

Ved nye priser endrer du satsene i `Grunnlag`, beregner og lagrer i Excel og kjører

```sh
python3 budget/sync-workbook.py
python3 budget/sync-workbook.py --check
```

Vanlig eksport og `--check` bruker Python 3 med standardbiblioteket og Node.js. Begge leser lagrede formelverdier fra XLSX, validerer oppsettet og avstemmer rom, kategorier, satser og summer mot felles mål. Manglende formelverdier og avvikende mål gir feil. Posisjonene i de tre arkene er en eksplisitt eksportkontrakt. Endres oppsettet, må cellekoblingene i skriptet oppdateres. Etter oppdatering av `costs.json` [bygges nettsidene på nytt](../README.md#build-dist--verify).

## Arealer og priser

Beløpene er anslag i NOK inkludert mva., før reserve. Materialpriser er faste anslag, arbeid har min–maks. Romtabellens taksum gjelder kun sparkling av eksisterende tak. Sparkelmateriell er utelatt, og `ceiling.materials: 0` betyr ingen priset materialpost. Spiletak ligger som et separat tilvalg med eksplisitt fratrekk for sparkling som erstattes. Den valgfrie reserven på 15 % inngår ikke i summer.

Arealene er avstemt mot den tilnærmede 3D-modellen, med antatt takhøyde 2,40 m. Gulvareal under fast innredning er ikke trukket fra; det er en konservativ budsjettmengde, ikke en leggeanvisning. Gerflor-referansen krever fri bevegelse rundt fast kjøkkeninnredning. Gulvmateriellet er avrundet til én samlet bestilling: 48 pakker à 1,5 m² ved 599 kr/m², inkludert 15 % kapp. Materialkostnaden på 43 128 kr fordeles etter rommenes andel av gulvarealet. Dette forutsetter deling av reserve mellom rommene. Arbeidet forutsetter ett samlet oppdrag og klargjort undergulv; riving og oppretting er ikke priset. JSON-tall avrundes til seks desimaler for å fjerne støy fra lagrede flyttall.

Gerflor er en prisreferanse. Før bestilling av BerryAlloc Palermo må pris og faktisk pakkestørrelse bekreftes og oppdateres i `Grunnlag!B58` og `Grunnlag!B211`.

For hvert tørt rom oppgir `dimensions` innvendige mål i meter som par av bredde og lengde. Entré og gang består av to rektangler. `wallPerimeter` utelater den åpne passasjen mot stua på begge sider. `openingArea` omfatter dører, vinduer og åpninger i fysisk vegg. Netto veggflate beregnes som fysisk vegglengde ganger takhøyde minus åpningene.

Eierens mål på stuevinduet gir 295 cm bredde etter at innrykkene er trukket fra karmen. Bildene av buen og kjøkkenåpningen gir foreløpige lysmål på ca. 193,5 og 89,5 cm. Hver åpning reduserer veggarealet i begge tilstøtende rom. Kontrollmål høyder og bredder på stedet.

## Bad som separat tilvalg

De eksisterende `rooms` og `totals` gjelder fortsatt overflatene i de seks øvrige rommene, også kjøkkenets gulv, vegger og tak. `bathroom.scenarios` inneholder to selvstendige alternativer: `withoutDocumentation` og `withDocumentation`. De skal aldri summeres med hverandre. Hver `projectTotal` er overflatebudsjettet pluss ett badalternativ, før reserve. Ny kjøkkeninnredning er ikke med i disse badsummene.

Flis på flis beregnes bare for badets 3,708 m² gulv og 15,584 m² vegger. Badkortene på nettsiden viser bare kostnaden for dette arbeidet. Hele boligens summer vises separat under «Total for hele boligen». Prosjektøkningen ved å velge flis på flis er nøyaktig ett badanslag, 42 953,57–56 011,97 kr; øvrige rom får fortsatt klikkvinyl og rehabvegger med sparkling.

Begge badalternativer gjelder samme fakturerte fagarbeid og samme faste materialanslag, inkludert mva. «Uten dokumentasjon» betyr uten en egen dokumentasjonspakke. Dokumentasjonstillegget er satt til 0 kr etter priskontrollen: det er ikke kildegrunnlag for en generell prisbesparelse ved å velge bort dokumentasjon. Begge alternativer viser derfor 42 953,57–56 011,97 kr. Posten er fortsatt redigerbar dersom et konkret tilbud skiller ut en merpris. `total.labourMin`/`labourMax` inkluderer et eventuelt tillegg, mens `floor` og `walls` gjelder selve flisarbeidet.

Badarealet er foreløpig beregnet som 2,06 × 1,80 m = 3,708 m² gulv og 15,584 m² vegg ved 2,20 m flishøyde, med fratrekk for dør på 0,70 × 2,00 m. Ingen fratrekk for sjakter eller fast innredning er gjort. Mengdene må kontrollmåles. Materialreferansene er 5×5-mosaikk til gulv, 899 kr/m² i 0,99 m²-pakker, og 60×60-veggflis til 399 kr/m² i 1,44 m²-pakker. Etter 10 % kapp brukes fem gulvpakker og tolv veggpakker. I tillegg kommer et eget anslag for forbruksmateriell på 160 kr/m² netto. Arbeidsreferansene inkluderer lim/fug; vår fordeling trekker de samme 160 kr/m² fra arbeidsdelen, slik at posten ikke telles dobbelt. Materialsum er 14 431,49 kr, arbeid 28 522,08–41 580,48 kr. Fordelingen og arbeidssatsene er anslag, ikke spesifiserte delpriser fra leverandøren.

Eksisterende opplysninger om TG3 ved sluk/avrenning og TG2 bomfliser må vurderes før flis på flis. Flisalternativene priser ikke utbedring av våtromsavvik, ny membran, sluk, fall, rør/elektro, demontering eller badtak. Badtaket er priset separat under spiletak. Overflatedokumentasjon bekrefter ikke tilstanden til skjult, eksisterende membran eller nullstiller badets alder.

## Nytt kjøkken som separat tilvalg

`kitchen` gjelder IKEA METOD med spesialfronter og seks nye hvitevarer. Materialanslaget er 136 025 kr, arbeid og tjenester 46 100–69 500 kr, samlet 182 125–205 525 kr inkludert mva. Hver av de 13 postene i `kitchen.items` har antall, enhet, fast materialkostnad og arbeidsintervall. Materialpostene har ikke monteringsarbeid lagt på hver linje. Arbeidet står i egne poster og summeres én gang. Priskontrollen økte elektriske deler fra 2 500 til 5 000 kr og rørdeler/lekkasjestopper fra 3 500 til 4 500 kr; systemvalg må avklares av fagfolk.

`kitchen.appliances` viser prisgrunnlaget for den ene hvitevareposten: FORSNÄS kjøleskap og fryseskap, RÅGLANDA oppvaskmaskin, FRILLESBO IKEA 500 dampovn, MATMÄSSIG induksjonstopp og UNDERVERK 60 cm ventilator. Summen på 39 025 kr er koblet med formel til kjøkkenbudsjettet. Prislisten er et grunnlag for den samlede posten og skal ikke legges til en gang til.

Omfanget er foreløpig anslått til cirka 15 skapmoduler og 6–7 m benkeplate i eksisterende U-form. Det er ikke en kontrollert IKEA-deleliste. Frontanslaget på 50 000 kr bruker malt profilert MDF og en Noremax U-kjøkkenreferanse, uten at dette er et tilbud på leilighetens kjøkken. Tre SÄLJAN-plater à 246 cm er råvaregrunnlaget for laminatbenken. Kutt, skjøter, frontmål og produktvalg må avklares før bestilling. IKEAs publiserte monteringstariff bekrefter ikke tilpassing av andre leverandørers fronter; arbeidsposten inkluderer vår avsetning til dette og krever særskilt avtalt pris.

`kitchen.projectTotal` er overflatebudsjettet pluss nytt kjøkken. `kitchen.projectWithBathroom` legger til ett av de to badalternativene. Disse er selvstendige prosjektvalg før reserve og uten spiletak. De tidligere `bathroom.projectTotal`-summene er bevart som overflater pluss bad, uten kjøkkeninnredning og spiletak.

Kjøkkentilvalget inkluderer budsjetter til vanlig rørlegger- og elektrikertilkopling ved eksisterende punkter/kurser, riving og avfall samt frakt og kontrollmåling. Den generelle `excluded`-listen gjelder romtabellens overflater, angitt i `excludedScope`. Kjøkkentilvalget inkluderer ikke større rør-/kursutskifting, ny ventilasjonskanal, endret planløsning, steinplate, mikroovn eller vaskemaskin. Grunnlag, mengder og satser er redigerbare i `Grunnlag`, og kildene står samlet der.

## Spiletak på bad og i gang

`ceilingPanels` gjelder fuktbestandig Deco HDPS-panel i lys eik, 1,2 × 12,1 × 270 cm. Produktreferansen angir takmontering og bruk i våtrom. Materialvalg er derfor konkret HDPS, ikke et generelt MDF- eller filtprodukt. Panelpris er 331 kr/stk inkludert mva. Antall hele paneler beregnes som rombredden delt på 0,121 m, rundet opp. Panellengden må dekke romlengden i valgt leggeretning. Det legges ikke på en ekstra svinnprosent, og avkapp deles ikke mellom rommene.

Badet er 2,06 × 1,80 m, totalt 3,708 m², med 15 paneler. Gangen til badet er bare 1,94 × 1,39 m, totalt 2,6966 m², med 12 paneler. Hele entréarealet på 5,1818 m² får ikke spiletak. Lim er beregnet separat: fem og fire patroner à 329 kr, med konservativ dekning 2,3 hele 2,7 m-paneler per patron skalert til montert lengde. I tillegg står 500 kr per rom til øvrige festemidler og avslutninger. Materialprisene er henholdsvis 7 110 og 5 788 kr. Arbeid er egne anslag per m². Badet har også en separat elektrikerpost på 1 500–3 000 kr for tilpassing av eksisterende downlights, uten nye armaturer. Produktreferansen er søkeindeksert, men direkte sidehenting ga 404 ved kontroll; pris/levering og limforbruk må bekreftes før bestilling.

`ceilingPanels.total` er bruttokostnaden på 17 971,10–21 763,28 kr. `replacementCredit` trekker fra taksparkling som allerede ligger i overflatebudsjettet for akkurat gangdelen: 943,81 kr i lav beregning og 1 348,30 kr i høy beregning. Entrédelen på 2,4852 m² står fortsatt med sparkling. Romtabellen gjelder hele taket med sparkling; fullstendige prosjektvalg erstatter bare gangdelen med spiletak.

`netAddition.lowCase` og `netAddition.highCase` er signerte differanser til hver tilsvarende prosjektberegning, ikke et selvstendig min–maks-intervall. De er henholdsvis brutto lav minus lavt fratrekk og brutto høy minus høyt fratrekk. Eksporten tillater negative differanser uten å omordne dem, slik at et reelt nullanslag på paneler/arbeid fortsatt beholder fratrekket. `ceilingPanels.projectTotals` er de nye fullstendige prosjektvalgene: overflater, nytt kjøkken, spiletak og eventuelt ett flisalternativ på bad. Spiletak og fratrekk tas med én gang.

Montør må vurdere underlag, innfesting, ventilasjon og eksisterende downlights. Nye gipstak, ny membran, større ombygging av himling eller utbedring av eksisterende våtromsavvik er ikke inkludert. Badets oppgitte TG3 og TG2 endres ikke av det kosmetiske taktiltaket. Produktvalg, mål, priser og arbeidssatser er redigerbare i `Grunnlag` fra rad 173.

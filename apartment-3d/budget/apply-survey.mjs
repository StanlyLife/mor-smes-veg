// Invoked only by sync-workbook.py --apply-survey. The regular build/check
// reads the saved workbook, so it needs no spreadsheet engine installed.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const runtime = process.env.ARTIFACT_TOOL_RUNTIME ||
  join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node');
const resolve = createRequire(join(runtime, 'runtime.cjs')).resolve;
const { FileBlob, SpreadsheetFile } = await import(pathToFileURL(resolve('@oai/artifact-tool')));
const [, , input, output] = process.argv;
const cells = JSON.parse(readFileSync(0, 'utf8'));
const book = await SpreadsheetFile.importXlsx(await FileBlob.load(input));
const sheet = book.worksheets.getItem('Grunnlag');
for (const [cell, value] of Object.entries(cells)) {
  const range = sheet.getRange(cell);
  if (!Number.isFinite(value) || value < 0 || range.formulas[0][0])
    throw new Error(`Uventet mål eller formel i Grunnlag!${cell}`);
  range.values = [[value]];
}

book.recalculate();
for (const name of ['Oversikt', 'Budsjett', 'Grunnlag']) {
  const values = book.worksheets.getItem(name).getUsedRange().values;
  if (values.some(row => row.some(v => typeof v === 'string' && /^#(REF!|DIV\/0!|VALUE!|NAME\?|N\/A|NUM!|NULL!|SPILL!|CALC!)/.test(v))))
    throw new Error(`Formelfeil i ${name}`);
}
const file = await SpreadsheetFile.exportXlsx(book);
await file.save(output);

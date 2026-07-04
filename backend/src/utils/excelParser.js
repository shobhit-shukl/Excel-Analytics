const XLSX = require('xlsx');

// Cap stored rows so a single Mongo document stays well under the 16MB limit.
const MAX_ROWS = 20000;

/**
 * Parse an uploaded spreadsheet buffer into rows + column metadata.
 *
 * @param {Buffer} buffer - raw file bytes (xlsx/xls/csv)
 * @returns {{ sheetName: string, rows: object[], columns: object[], totalRows: number, truncated: boolean }}
 */
function parseSpreadsheet(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw Object.assign(new Error('The file contains no sheets'), { statusCode: 422 });

  const sheet = workbook.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: true });
  if (!raw.length) throw Object.assign(new Error('The sheet is empty'), { statusCode: 422 });

  const truncated = raw.length > MAX_ROWS;
  const rows = (truncated ? raw.slice(0, MAX_ROWS) : raw).map(normalizeRow);
  const columns = inferColumns(rows);

  return { sheetName, rows, columns, totalRows: raw.length, truncated };
}

/** Convert Date cells to ISO strings and trim string keys/values. */
function normalizeRow(row) {
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    const cleanKey = String(key).trim();
    if (value instanceof Date) {
      out[cleanKey] = value.toISOString();
    } else if (typeof value === 'string') {
      const trimmed = value.trim();
      out[cleanKey] = trimmed === '' ? null : trimmed;
    } else {
      out[cleanKey] = value;
    }
  }
  return out;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}([T ]|$)|^\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}$/;

/**
 * Infer the dominant type of each column plus missing/unique counts.
 * A column is "numeric" / "date" / etc. if >=80% of non-missing cells match.
 */
function inferColumns(rows) {
  const names = new Set();
  rows.forEach((r) => Object.keys(r).forEach((k) => names.add(k)));

  return [...names].map((name) => {
    let missing = 0;
    const typeCounts = { numeric: 0, string: 0, date: 0, boolean: 0 };
    const uniques = new Set();

    for (const row of rows) {
      const v = row[name];
      if (v === null || v === undefined || v === '') {
        missing++;
        continue;
      }
      uniques.add(typeof v === 'object' ? JSON.stringify(v) : v);
      if (typeof v === 'boolean') typeCounts.boolean++;
      else if (typeof v === 'number' && Number.isFinite(v)) typeCounts.numeric++;
      else if (typeof v === 'string' && DATE_RE.test(v) && !Number.isNaN(Date.parse(v))) typeCounts.date++;
      else if (typeof v === 'string' && v !== '' && !Number.isNaN(Number(v))) typeCounts.numeric++;
      else typeCounts.string++;
    }

    const present = rows.length - missing;
    let type = 'mixed';
    if (present > 0) {
      const [bestType, bestCount] = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0];
      type = bestCount / present >= 0.8 ? bestType : 'mixed';
    }

    return { name, type, missingCount: missing, uniqueCount: uniques.size };
  });
}

/** Extract a numeric array for a column, coercing numeric strings. */
function numericValues(rows, columnName) {
  return rows
    .map((r) => {
      const v = r[columnName];
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string' && v !== '' && !Number.isNaN(Number(v))) return Number(v);
      return null;
    })
    .filter((v) => v !== null);
}

module.exports = { parseSpreadsheet, numericValues, MAX_ROWS };

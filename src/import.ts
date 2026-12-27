import { units, type DocumentInput, type Kind, type Line, type Unit } from './protocol';

const baseFields = ['id', 'description', 'quantity', 'unit', 'sku', 'orderLine'];
const priceFields = ['currency', 'unitPrice'];
const importsLimit = 9000;
const encoder = new TextEncoder();

function expect(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function object(value: unknown): Record<string, unknown> {
  expect(value && typeof value === 'object' && !Array.isArray(value), 'Expected an object.');
  return value as Record<string, unknown>;
}
function fields(value: Record<string, unknown>, expected: string[], label: string) {
  expect(Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key)),
    label + ' requires ' + expected.join(', ') + '.');
}
export function identifier(value: unknown, label: string): string {
  expect(typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,39}$/.test(value), label + ' must be 1–40 identifier characters.');
  return value.toUpperCase();
}
function integer(value: unknown, min: number, max: number, label: string): number {
  expect(typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max, label + ' must be an integer from ' + min + ' to ' + max + '.');
  return value;
}
function strictJson(source: string): unknown {
  const value: unknown = JSON.parse(source);
  const tokens = source.match(/"(?:[^"\\]|\\.)*"|[{}\[\]:]/gs) ?? [];
  const levels: (Set<string> | null)[] = [];
  tokens.forEach((token, i) => {
    if (token === '{') levels.push(new Set());
    else if (token === '[') levels.push(null);
    else if (token === '}' || token === ']') levels.pop();
    else if (token.startsWith('"') && tokens[i + 1] === ':') {
      const key = JSON.parse(token) as string;
      const level = levels.at(-1)!;
      expect(!level.has(key), 'Duplicate JSON field ' + key + '.');
      level.add(key);
    }
  });
  return value;
}
function csvRows(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let closed = false;
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (quoted) {
      if (ch === '"' && content[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') { quoted = false; closed = true; }
      else cell += ch;
    } else if (ch === ',' || ch === '\n' || ch === '\r') {
      row.push(cell);
      cell = '';
      closed = false;
      if (ch !== ',') {
        rows.push(row);
        row = [];
        if (ch === '\r' && content[i + 1] === '\n') i++;
      }
    } else if (ch === '"' && !closed && !cell) quoted = true;
    else {
      expect(ch !== '"' && !closed, 'Malformed CSV quotation.');
      cell += ch;
    }
  }
  expect(!quoted, 'Unclosed CSV quotation.');
  if (row.length || cell || closed) rows.push([...row, cell]);
  return rows;
}
function csvDocument(source: string, kind: Kind): unknown {
  const [header, ...rows] = csvRows(source.replace(/^\uFEFF/, ''));
  const expected = ['documentId', 'orderId', 'revision', ...baseFields, ...(kind === 'receipt' ? [] : priceFields)];
  expect(header && header.length === expected.length && expected.every((key, index) => header[index] === key), 'CSV header must be ' + expected.join(',') + '.');
  expect(rows.length >= 1 && rows.length <= 8, 'CSV requires 1 to 8 document lines.');
  const [id, orderId, revision] = rows[0];
  const lines = rows.map(row => {
    expect(row.length === header.length && row[0] === id && row[1] === orderId && row[2] === revision, 'CSV rows must share document ID, order ID, and revision.');
    return Object.fromEntries(header.slice(3).map((key, i) => {
      const field = row[i + 3];
      return [key, key === 'quantity' || key === 'unitPrice' ? csvNumber(field) : field];
    }));
  });
  return { id, orderId, revision: csvNumber(revision), lines };
}
function csvNumber(value: string) {
  expect(/^[0-9]+$/.test(value), 'CSV quantities, revisions and minor-unit prices must be whole numbers.');
  return Number(value);
}
export function parseDocument(source: string, kind: Kind, format: 'json' | 'csv'): DocumentInput {
  expect(encoder.encode(source).length <= importsLimit, 'Document exceeds 9,000 UTF-8 bytes.');
  const doc = object(format === 'json' ? strictJson(source) : csvDocument(source, kind));
  fields(doc, ['id', 'orderId', 'revision', 'lines'], 'Document');
  const id = identifier(doc.id, 'Document ID');
  const orderId = identifier(doc.orderId, 'Order ID');
  expect(kind !== 'order' || id === orderId, 'A purchase order must reference its own ID.');
  expect(Array.isArray(doc.lines) && doc.lines.length >= 1 && doc.lines.length <= 8, 'Document requires 1 to 8 lines.');
  const lines: Line[] = doc.lines.map(candidate => {
    const input = object(candidate);
    fields(input, [...baseFields, ...(kind === 'receipt' ? [] : priceFields)], 'Line');
    expect(typeof input.description === 'string' && [...input.description].length <= 240, 'Description must be at most 240 characters.');
    expect(!/\p{C}/u.test(input.description.replace(/[\n\r\t]/g, '')), 'Description contains unsupported control characters.');
    const description = input.description.normalize('NFC').trim().replace(/\s+/g, ' ');
    expect(description, 'Line description is required.');
    expect(typeof input.unit === 'string' && Object.hasOwn(units, input.unit), 'Unsupported unit code.');
    const line: Line = {
      id: identifier(input.id, 'Line ID'), description, quantity: integer(input.quantity, 1, 1_000_000, 'Quantity'),
      unit: input.unit as Unit, sku: input.sku === '' ? '' : identifier(input.sku, 'SKU'),
      orderLine: input.orderLine === '' ? '' : identifier(input.orderLine, 'Order line reference'),
    };
    expect(kind !== 'order' || !line.orderLine, 'An order line cannot reference another line.');
    if (kind !== 'receipt') {
      expect(typeof input.currency === 'string' && ['USD', 'EUR', 'GBP'].includes(input.currency), 'Use USD, EUR, or GBP.');
      line.currency = input.currency;
      line.unitPrice = integer(input.unitPrice, 1, 1_000_000, 'Unit price in minor units');
    }
    return line;
  });
  expect(new Set(lines.map(line => line.id)).size === lines.length, 'Duplicate document line ID.');
  lines.sort((left, right) => left.id < right.id ? -1 : Number(left.id !== right.id));
  const result = { id, orderId, revision: integer(doc.revision, 1, 32, 'Revision'), lines };
  expect(encoder.encode(JSON.stringify(result)).length <= importsLimit, 'Normalized document exceeds 9,000 bytes.');
  return result;
}

export function exampleDocument(kind: Kind) {
  const line: Line = { id: '01', description: { order: 'Subtitle synchronization services',
    receipt: 'Caption timing and alignment', invoice: 'Timed subtitle adjustment' }[kind],
    quantity: { order: 10, receipt: 6, invoice: 8 }[kind], unit: 'HUR', sku: '', orderLine: '' };
  if (kind !== 'receipt') { line.currency = 'USD'; line.unitPrice = 12500; }
  return { id: { order: 'PO-1042', receipt: 'GRN-204', invoice: 'INV-803' }[kind], orderId: 'PO-1042', revision: 1, lines: [line] };
}

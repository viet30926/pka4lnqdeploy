import type { StudentInput } from '../../shared/schemas';
import { XLSX_MIME, downloadBlob } from './utils';
import { toStudents, type ParsedRow } from '../../shared/studentList';

export type { ParsedRow };

function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  // Look past title lines, which often hold no separator at all.
  const head = clean.split(/\r?\n/, 10);
  const delim = [';', '\t', ','].map((d) => [d, Math.max(...head.map((l) => l.split(d).length))] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]!;
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

async function parseXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const rows: string[][] = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const values: string[] = [];
    for (let c = 1; c <= Math.max(row.cellCount, 3); c++) {
      const v = row.getCell(c).value;
      if (v == null) values.push('');
      else if (typeof v === 'object' && 'richText' in v) values.push(v.richText.map((t) => t.text).join(''));
      else if (typeof v === 'object' && 'result' in v) values.push(String(v.result ?? ''));
      else if (typeof v === 'object' && 'text' in v) values.push(String(v.text));
      else values.push(String(v));
    }
    rows.push(values);
  });
  return rows;
}

// file.text() would silently turn ANSI Vietnamese into "�" and create accounts with broken names.
async function readUtf8(file: File): Promise<string> {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw new Error('Tệp CSV không dùng mã UTF-8 nên sẽ lỗi dấu tiếng Việt. Khi lưu trong Excel hãy chọn “CSV UTF-8”, hoặc nhập tệp .xlsx.');
  }
}

/** Reads CSV/XLSX. Detects a header row (Họ và tên / Lớp; an SBD column is ignored); otherwise assumes that column order. */
export async function parseStudentFile(file: File): Promise<ParsedRow[]> {
  if (file.size > 2 * 1024 * 1024) throw new Error('Tệp quá lớn (tối đa 2 MB).');
  const isXlsx = /\.xlsx$/i.test(file.name);
  if (!isXlsx && !/\.(csv|txt)$/i.test(file.name)) throw new Error('Chỉ hỗ trợ tệp .csv hoặc .xlsx.');
  const rows = (isXlsx ? await parseXlsx(await file.arrayBuffer()) : parseCsv(await readUtf8(file)))
    .map((r) => r.map((c) => c.trim()))
    .filter((r) => r.some(Boolean));
  return toStudents(rows);
}

export interface Credential { fullName: string; className: string; username: string; password: string }

/** One-time credential sheet; generated in the browser, never stored on the server. */
export async function downloadCredentials(list: Credential[]) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Tài khoản');
  ws.columns = [
    { header: 'Họ và tên', key: 'fullName', width: 32 },
    { header: 'Lớp', key: 'className', width: 10 },
    { header: 'Tên đăng nhập', key: 'username', width: 22 },
    { header: 'Mật khẩu ban đầu', key: 'password', width: 22 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1F4B' } };
  for (const c of list) ws.addRow(c);
  const buf = await wb.xlsx.writeBuffer();
  downloadBlob(buf, `TAI_KHOAN_HOC_SINH_${new Date().toISOString().slice(0, 10)}.xlsx`, XLSX_MIME);
}

export type { StudentInput };

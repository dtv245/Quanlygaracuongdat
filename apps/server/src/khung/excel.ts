import { CAU_EXCEL, type OExcel } from '@garapro/core';
import Excel from 'exceljs';
import { LoiNghiepVu } from './loi.ts';

export type CotExcel = { ten: string; rong?: number; /** Định dạng số của Excel, ví dụ #,##0 cho tiền. */ kieu?: string };
export type TrangExcel = { ten: string; cot: CotExcel[]; dong: (string | number | Date | null)[][] };
export const KIEU_EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Chữ bắt đầu bằng = + - @ có thể bị Excel hiểu là công thức khi người dùng sửa ô, nên luôn ghi thành chữ. */
export async function taoExcel(ten: string, trang: TrangExcel[]): Promise<{ ten: string; kieu: string; nd: Buffer }> {
  const so = new Excel.Workbook();
  for (const t of trang) {
    const s = so.addWorksheet(t.ten.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] });
    s.columns = t.cot.map((c) => ({ header: c.ten, width: c.rong ?? 16, style: c.kieu ? { numFmt: c.kieu } : {} }));
    s.getRow(1).font = { bold: true };
    s.addRows(t.dong);
  }
  return { ten, kieu: KIEU_EXCEL, nd: Buffer.from(await so.xlsx.writeBuffer()) };
}

const loiFile = (cau: string) => new LoiNghiepVu('TEP_SAI', cau, {}, 422);
const SO_DONG = 5000;
const SO_COT = 40;

/** Giá trị người dùng nhìn thấy trong ô: công thức thì lấy kết quả, chữ nhiều màu thì ghép lại. */
function giaTriO(v: Excel.CellValue): OExcel {
  if (v === null || v === undefined || typeof v === 'boolean') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') return v.trim() || null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if ('richText' in v) return v.richText.map((x) => x.text).join('').trim() || null;
  if ('result' in v) return giaTriO(v.result as Excel.CellValue);
  if ('text' in v) return String(v.text).trim() || null;
  return null;
}

/** Đọc trang đầu tiên có dữ liệu của một file .xlsx. Chỉ lấy chữ và số trong ô, không lưu file lại. */
export async function docExcel(nd: unknown): Promise<{ trang: string; bang: OExcel[][] }> {
  if (!Buffer.isBuffer(nd)) throw loiFile(CAU_EXCEL.saiLoai);
  if (nd.subarray(0, 4).toString('hex') === 'd0cf11e0') throw loiFile(CAU_EXCEL.xlsCu);
  if (nd.subarray(0, 2).toString('latin1') !== 'PK') throw loiFile(CAU_EXCEL.saiLoai);
  const so = new Excel.Workbook();
  try {
    await so.xlsx.load(nd as unknown as Parameters<typeof so.xlsx.load>[0]);
  } catch {
    throw loiFile(CAU_EXCEL.hong);
  }
  for (const t of so.worksheets) {
    const bang: OExcel[][] = [];
    t.eachRow({ includeEmpty: false }, (dong) => {
      const o = Array.from({ length: Math.min(dong.cellCount, SO_COT) }, (_, i) => giaTriO(dong.getCell(i + 1).value));
      if (o.some((x) => x !== null)) bang.push(o);
    });
    if (bang.length > SO_DONG) throw loiFile(CAU_EXCEL.nhieuDong);
    if (bang.length) return { trang: t.name, bang };
  }
  throw loiFile(CAU_EXCEL.trong);
}

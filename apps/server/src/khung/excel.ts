import Excel from 'exceljs';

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

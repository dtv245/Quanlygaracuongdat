import { CAU, cong, COT_TON_DAU, dinhDangNgay, dinhDangTien, giaBanGoiY, QtHuy, QtNoDau, taoQtTonDau, thanhTien } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { khach, khoanNo, matHang, nhaCungCap, xe } from '../db/bang.ts';
import { khongCo } from '../khung/loi.ts';
import { taoExcel } from '../khung/excel.ts';
import { KHONG_CO_DL, taiVe, viec } from '../khung/viec.ts';
import { dsDonVi, quyTac } from './caiDat.ts';
import { dangDung } from './chung.ts';
import { ghiSo, huySo, moKhoan } from './ghiSo.ts';
import { kiemPin, xetPin } from './matKhau6So.ts';
import { kiemNgay } from './ngaySo.ts';
import { xoaNhap } from './nhap.ts';

/** Tồn kho lúc bắt đầu dùng phần mềm. Không tính là mua hàng, nên quỹ, công nợ và lãi không đổi. */
viec({
  duong: '/kho/ton-dau',
  ten: 'Ghi tồn kho ban đầu',
  quyen: 'ca_hai',
  schema: (nc) => taoQtTonDau(dsDonVi(nc.db)),
  // Nhập thẳng vào kho không qua phiếu mua nào, nên phải có mật khẩu 6 số.
  truoc: kiemPin,
  lam: (nc, { nhapId, dong, ngay: ngayTon }) => {
    const { db } = nc;
    const ngay = ngayTon ?? nc.homNay;
    xetPin(nc);
    kiemNgay(nc, ngay);
    const coSan = new Map(db.select().from(matHang).all().map((m) => [m.ma, m]));
    dong.forEach((d, i) => {
      const cu = coSan.get(d.ma);
      if (cu && dangDung(db, 'mat_hang', cu.id, ['ten_hang_ncc', 'goi_mau_dong', 'don_vi_quy_doi'])) nc.loi(`dong.${i}.ma`, CAU.trungMa(cu));
      if (d.giaVon === 0) nc.canhBao({ ma: `VON_0_${d.ma}`, tieuDe: 'Giá vốn bằng 0', noiDung: `${d.ma}, ${d.ten} có giá vốn 0 đ. Khi bán món này, lãi sẽ bị tính cao hơn thực tế.`, ngan: 'Bằng 0 thì lãi sẽ bị tính cao', o: `dong.${i}.giaVon`, nutTiep: 'Vẫn ghi', nutLui: 'Sửa giá vốn' });
    });
    nc.dungNeuLoi();
    const heSo = quyTac(db).heSoGiaBan;
    const hang = dong.map((d) => {
      const cu = coSan.get(d.ma);
      const cot = { ten: d.ten, kho: d.kho, dvt: d.dvt, giaVon: d.giaVon, giaVonDau: d.giaVon };
      const m = cu ? db.update(matHang).set(cot).where(eq(matHang.id, cu.id)).returning().get() : db.insert(matHang).values({ ...cot, ma: d.ma, giaBan: giaBanGoiY(d.giaVon, heSo), taoLuc: nc.luc }).returning().get();
      return { m, soLuong: d.soLuong };
    });
    // Mỗi mặt hàng là một chứng từ riêng, nên nhập thêm món quên lần đầu cũng được.
    for (const { m, soLuong } of hang) {
      if (soLuong > 0) ghiSo(nc, { ct: { loai: 'ton_dau', id: m.id, so: 'Tồn đầu' }, ngay, oNgay: 'ngay', dienGiai: 'Tồn kho ban đầu', kho: [{ matHangId: m.id, kho: m.kho, soLuong, giaVon: m.giaVon, loai: 'dau_ky' }] });
    }
    const giaTri = cong(hang, (h) => thanhTien(h.soLuong, h.m.giaVon));
    if (nhapId) xoaNhap(nc, nhapId);
    nc.ghi('Nhập tồn kho ban đầu', { truocSau: `${hang.length} mặt hàng, ${dinhDangTien(giaTri)}${ngay === nc.homNay ? '' : `, tính từ ngày ${dinhDangNgay(ngay)}`}` });
    return { soMatHang: hang.length, giaTri };
  },
});

taiVe({
  duong: '/kho/mau-ton-dau',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: () =>
    taoExcel('Mau ton kho ban dau.xlsx', [
      {
        ten: 'Tồn kho ban đầu',
        cot: COT_TON_DAU.map((ten, i) => ({ ten, rong: [12, 36, 16, 10, 12, 14][i] ?? 14 })),
        dong: [['PT-02', 'Bugi Denso Iridium', 'Phụ tùng', 'Cái', 10, 150000], ['SN-04', 'Dầu bóng 2K', 'Sơn gò', 'Lít', 2, 340000]],
      },
    ]),
});

/** Nợ có từ trước khi dùng phần mềm. Không tính vào doanh thu hay chi phí. */
viec({
  duong: '/cong-no/no-dau',
  ten: 'Nhập nợ ban đầu',
  quyen: 'ca_hai',
  schema: QtNoDau,
  lam: (nc, dl) => {
    const { db } = nc;
    const laKhach = dl.ben === 'khach';
    const ai = laKhach ? db.select().from(khach).where(eq(khach.id, dl.khachId as number)).get() : db.select().from(nhaCungCap).where(eq(nhaCungCap.id, dl.nccId as number)).get();
    if (!ai) nc.loi(laKhach ? 'khachId' : 'nccId', laKhach ? 'Chọn khách, hoặc thêm khách mới' : 'Chọn nhà cung cấp, hoặc thêm mới');
    kiemNgay(nc, dl.ngay);
    nc.dungNeuLoi();
    const x = laKhach && dl.xeId ? db.select().from(xe).where(eq(xe.id, dl.xeId)).get() : undefined;
    const khoanId = moKhoan(nc, {
      so: laKhach ? 'phai_thu' : 'phai_tra', khachId: laKhach ? dl.khachId : null, nccId: laKhach ? null : dl.nccId, gocLoai: 'no_dau', gocId: 0, gocSo: 'Nợ cũ', ngay: dl.ngay, hanTra: dl.hanTra, xeId: x?.id ?? null, dienGiai: dl.ghiChu ?? '',
    });
    db.update(khoanNo).set({ gocId: khoanId }).where(eq(khoanNo.id, khoanId)).run();
    ghiSo(nc, { ct: { loai: 'no_dau', id: khoanId, so: 'Nợ cũ' }, ngay: dl.ngay, dienGiai: dl.ghiChu ?? 'Nợ cũ khi bắt đầu dùng phần mềm', xeId: x?.id, no: [{ khoanId, soTien: dl.soTien, loai: 'dau_ky' }] });
    nc.ghi('Nhập nợ ban đầu', { loai: 'khoan_no', id: khoanId, truocSau: `${laKhach ? `${ai?.ten} nợ gara` : `Gara nợ ${ai?.ten}`} ${dinhDangTien(dl.soTien)} từ ${dinhDangNgay(dl.ngay)}` });
    return { id: khoanId };
  },
});

viec({
  duong: '/cong-no/huy-no-dau',
  ten: 'Hủy khoản nợ ban đầu',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const k = nc.db.select().from(khoanNo).where(eq(khoanNo.id, id)).get();
    if (k?.gocLoai !== 'no_dau') throw khongCo('khoản nợ cũ này');
    const ai = k.khachId ? nc.db.select().from(khach).where(eq(khach.id, k.khachId)).get()?.ten : nc.db.select().from(nhaCungCap).where(eq(nhaCungCap.id, k.nccId ?? 0)).get()?.ten;
    huySo(nc, { loai: 'no_dau', id: k.gocId, so: 'Nợ cũ' }, { lyDo, o: 'id' });
    nc.canDuyet(`Hủy khoản nợ cũ của ${ai}. Lý do: ${lyDo}.`);
    nc.ghi('Hủy khoản nợ ban đầu', { loai: 'khoan_no', id, truocSau: `${ai}, nợ từ ${dinhDangNgay(k.ngay)}`, lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
  },
});

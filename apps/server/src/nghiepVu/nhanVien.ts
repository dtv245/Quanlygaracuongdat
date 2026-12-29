import { CAU_LUONG, congThang, dinhDangNgay, dinhDangTien, NHAN_LUONG_QUA, QtId, QtNghiViec, QtNhanVien, thangCua } from '@garapro/core';
import { asc, eq } from 'drizzle-orm';
import { khoanLuongNguoi, luongSuaTay, mucLuong, nhanVien } from '../db/bang.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { coNgayCong } from './chamCong.ts';
import { dangDung, doiThanh } from './chung.ts';
import { luuPhuCap, phuCapCua } from './khoanLuong.ts';
import { bangLuong, thangChuaTra } from './luongTinh.ts';
import { datLuongTu, luongThang } from './mucLuong.ts';

viec({
  duong: '/nhan-vien/luu',
  ten: 'Lưu nhân viên',
  quyen: 'ca_hai',
  schema: QtNhanVien,
  lam: (nc, { id, luongThang: luong, phuCap, ...dl }) => {
    const { db } = nc;
    const cu = id ? db.select().from(nhanVien).where(eq(nhanVien.id, id)).get() : undefined;
    if (id && !cu) throw khongCo('nhân viên này');
    // Tháng này trả lương rồi thì mức mới tính từ tháng sau.
    const thang = cu ? thangChuaTra(db, cu.id, thangCua(nc.homNay)) : thangCua(nc.homNay);
    const luongCu = cu ? luongThang(db, cu.id, thang) : null;
    if (luong > 0 && luong < 100_000) nc.canhBao({ ma: 'LUONG_THAP', o: 'luongThang', tieuDe: 'Lương tháng thấp bất thường', ngan: `Có phải ${dinhDangTien(luong * 1000)}?`, noiDung: `Lương tháng của ${dl.ten} là ${dinhDangTien(luong)}. Có phải ${dinhDangTien(luong * 1000)}?`, nutTiep: 'Đúng, lưu tiếp', nutLui: 'Sửa lại' });
    const nv = cu ? db.update(nhanVien).set(dl).where(eq(nhanVien.id, cu.id)).returning().get() : db.insert(nhanVien).values({ ...dl, taoLuc: nc.luc }).returning().get();
    // Người mới thì mức lương và phụ cấp tính từ tháng vào làm, để tháng cũ nhập sau vẫn có lương.
    const tuThang = !cu && dl.ngayVao && thangCua(dl.ngayVao) < thang ? thangCua(dl.ngayVao) : thang;
    if (luong !== luongCu) datLuongTu(db, nv.id, tuThang, luong);
    const doiPhuCap = phuCap ? luuPhuCap(nc, nv.id, phuCap, tuThang) : '';
    nc.dungNeuLoi();
    const doi = cu
      ? [doiThanh(cu, dl, { ten: 'tên', dienThoai: 'điện thoại', viTri: 'vị trí', ngayVao: 'ngày vào làm', nhanQua: ['nhận lương qua', (v: keyof typeof NHAN_LUONG_QUA) => NHAN_LUONG_QUA[v]] }), luong !== luongCu ? `lương tháng ${dinhDangTien(luongCu ?? 0)} thành ${dinhDangTien(luong)}` : '', doiPhuCap].filter(Boolean).join(', ') || 'không đổi gì'
      : [`lương tháng ${dinhDangTien(luong)}`, doiPhuCap].filter(Boolean).join(', ');
    nc.ghi(cu ? 'Sửa nhân viên' : 'Thêm nhân viên', { loai: 'nhan_vien', id: nv.id, truocSau: `${cu?.ten ?? nv.ten}: ${doi}` });
    return { id: nv.id, tuThang };
  },
});

viec({
  duong: '/nhan-vien/nghi-viec',
  ten: 'Cho nghỉ việc',
  quyen: 'ca_hai',
  schema: QtNghiViec,
  lam: (nc, { id }) => {
    const n = nc.db.select().from(nhanVien).where(eq(nhanVien.id, id)).get();
    if (!n) throw khongCo('nhân viên này');
    const di = n.hoatDong;
    nc.db.update(nhanVien).set(di ? { hoatDong: false, ngayNghi: nc.homNay } : { hoatDong: true, ngayNghi: null }).where(eq(nhanVien.id, id)).run();
    nc.ghi(di ? 'Cho nghỉ việc' : 'Cho đi làm lại', { loai: 'nhan_vien', id, truocSau: `${n.ten}, từ ngày ${dinhDangNgay(nc.homNay)}` });
    return { hoatDong: !di };
  },
});

/** Bảng chỉ chứa mức lương của người này, xóa theo được. Còn lại là chứng từ, có thì không xóa. */
const BANG_RIENG = ['muc_luong', 'khoan_luong_nguoi', 'luong_sua_tay'];
viec({
  duong: '/nhan-vien/xoa',
  ten: 'Xóa nhân viên',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const { db } = nc;
    const n = db.select().from(nhanVien).where(eq(nhanVien.id, id)).get();
    if (!n) throw khongCo('nhân viên này');
    if (dangDung(db, 'nhan_vien', id, BANG_RIENG)) throw new LoiNghiepVu('CHUA_XOA_DUOC', coNgayCong(db, [id]).has(id) ? CAU_LUONG.coCong : CAU_LUONG.coPhieu, { tieuDe: `Chưa xóa được ${n.ten}` });
    db.delete(mucLuong).where(eq(mucLuong.nhanVienId, id)).run();
    db.delete(khoanLuongNguoi).where(eq(khoanLuongNguoi.nhanVienId, id)).run();
    db.delete(luongSuaTay).where(eq(luongSuaTay.nhanVienId, id)).run();
    db.delete(nhanVien).where(eq(nhanVien.id, id)).run();
    nc.ghi('Xóa nhân viên', { loai: 'nhan_vien', id, truocSau: n.ten });
  },
});

xem({
  duong: '/nhan-vien',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db, homNay }) => {
    const thang = thangCua(homNay);
    const [nay, truoc] = [bangLuong(db, thang), bangLuong(db, congThang(thang, -1))];
    const ds = db.select().from(nhanVien).orderBy(asc(nhanVien.id)).all();
    const cong = coNgayCong(db, ds.map((n) => n.id));
    return ds.map((n) => {
      const l = nay.dong.find((d) => d.id === n.id);
      const tuThang = thangChuaTra(db, n.id, thang);
      const khoa = cong.has(n.id) ? CAU_LUONG.coCong : dangDung(db, 'nhan_vien', n.id, BANG_RIENG) ? CAU_LUONG.coPhieu : null;
      return {
        ...n, luongThang: luongThang(db, n.id, tuThang), tuThang, phuCap: phuCapCua(db, n.id), khoaXoa: khoa,
        soCong: l?.soCong ?? 0, daUng: l?.daUng ?? 0, conNhan: l?.conNhan ?? 0, daTra: Boolean(l?.tra),
        /** Những tháng còn lương chưa trả, để nhắc khi cho nghỉ việc. */
        chuaTra: [truoc, nay].flatMap((b) => b.dong.filter((d) => d.id === n.id && !d.tra && d.conNhan > 0).map((d) => ({ thang: b.thang, soTien: d.conNhan }))),
      };
    });
  },
});

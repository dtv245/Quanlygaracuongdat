import { CAU, CAU_LUONG, cong, dinhDangNgay, dinhDangTien as tien, dinhDangThang, QtHuy, QtTraLuong, tenGoi, thang, thangCua, vietThang } from '@garapro/core';
import { eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { nhanVien, quy, traLuong } from '../db/bang.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { viec, xem } from '../khung/viec.ts';
import { ghiSo, huySo, soDuQuy } from './ghiSo.ts';
import { bangLuong } from './luongTinh.ts';

xem({ duong: '/bang-luong', quyen: 'ca_hai', hoi: z.object({ thang: thang() }), lam: ({ db }, h) => bangLuong(db, h.thang) });

viec({
  duong: '/bang-luong/tra',
  ten: 'Trả lương',
  quyen: 'ca_hai',
  schema: QtTraLuong,
  lam: (nc, dl) => {
    const { db } = nc;
    if (dl.thang > thangCua(nc.homNay)) nc.loi('thang', CAU.chuaToi);
    const bang = new Map(bangLuong(db, dl.thang).dong.map((d) => [d.id, d]));
    const daDung = new Map<number, number>();
    const daGap = new Set<number>();
    dl.dong.forEach((x, i) => {
      const d = bang.get(x.nhanVienId);
      if (!d) throw khongCo('nhân viên này trong bảng lương');
      if (d.tra || daGap.has(d.id)) return nc.loi(`dong.${i}.nhanVienId`, CAU_LUONG.nguoiNayDaNhan(dl.thang));
      daGap.add(d.id);
      // Tiền ứng trừ vừa hết lương thì vẫn chốt được tháng này, chỉ là không có phiếu chi.
      if (d.conNhan < 0 || (d.conNhan === 0 && d.ungTru === 0)) return nc.loi(`dong.${i}.nhanVienId`, CAU_LUONG.hetTien);
      if (d.conNhan !== x.conNhan) throw new LoiNghiepVu('BANG_LUONG_DA_DOI', CAU_LUONG.bangDaDoi);
      if (!x.quyId || !d.conNhan) return;
      const q = db.select().from(quy).where(eq(quy.id, x.quyId)).get();
      if (!q) throw khongCo('quỹ này');
      const con = soDuQuy(db, q.id) - (daDung.get(q.id) ?? 0);
      if (con < d.conNhan) nc.loi(`dong.${i}.quyId`, `${q.ten} còn ${tien(con)}. Chọn quỹ khác.`);
      else daDung.set(q.id, (daDung.get(q.id) ?? 0) + d.conNhan);
    });
    nc.dungNeuLoi();

    const ids: number[] = [];
    const phieu = dl.dong.flatMap((x, i) => {
      const { id, ten, viTri: _v, nhanQua: _n, hoatDong: _h, tra: _t, ...l } = bang.get(x.nhanVienId) as NonNullable<ReturnType<typeof bang.get>>;
      const quyId = l.conNhan > 0 ? x.quyId : null;
      const t = db.insert(traLuong).values({ nhanVienId: id, thang: dl.thang, ngay: nc.homNay, quyId, conNhan: l.conNhan, bang: l, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
      ids.push(t.id);
      let conTru = l.ungTru;
      const no = l.ung.flatMap((u) => {
        const lay = Math.min(u.soTien, conTru);
        conTru -= lay;
        return lay ? [{ khoanId: u.khoanId, soTien: -lay, loai: 'tru_luong' as const, dienGiai: `Trừ ${u.so} vào lương ${vietThang(dl.thang)}` }] : [];
      });
      const kq = ghiSo(nc, {
        ct: { loai: 'tra_luong', id: t.id, so: `Lương ${dl.thang.slice(5)}/${dl.thang.slice(0, 4)}` },
        ngay: nc.homNay, oNgay: `dong.${i}.quyId`,
        dienGiai: `Trả lương ${dinhDangThang(dl.thang).toLowerCase()}, ${ten}`,
        quy: quyId ? [{ quyId, soTien: -l.conNhan, nhom: 'luong', doiTuong: ten, o: `dong.${i}.quyId`, loiThieu: (con, _t2, q) => `${q} còn ${tien(con)}. Chọn quỹ khác.` }] : [],
        no,
      });
      nc.ghi('Trả lương', { loai: 'bang_luong', id, truocSau: `${ten}, ${vietThang(dl.thang)}, ${tien(l.conNhan)}${l.ungTru ? `, đã trừ ứng ${tien(l.ungTru)}` : ''}${kq.phieu[0] ? `, ${kq.phieu[0].so}` : ''}` });
      return kq.phieu;
    });
    return { ids, soNguoi: dl.dong.length, tong: cong(dl.dong, (x) => x.conNhan), phieu };
  },
});

viec({
  duong: '/bang-luong/huy-tra',
  ten: 'Hủy trả lương',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const { db } = nc;
    const t = db.select().from(traLuong).where(eq(traLuong.id, id)).get();
    if (!t) throw khongCo('lần trả lương này');
    const ten = db.select().from(nhanVien).where(eq(nhanVien.id, t.nhanVienId)).get()?.ten ?? '';
    const so = `Lương ${vietThang(t.thang)} của ${tenGoi(ten)}`;
    if (t.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', `${so} đã hủy trả rồi`);
    huySo(nc, { loai: 'tra_luong', id, so }, { lyDo, o: 'id' });
    db.update(traLuong).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(traLuong.id, id)).run();
    nc.canDuyet(`Hủy trả lương ${vietThang(t.thang)} của ${ten}, ${tien(t.conNhan)}. Lý do: ${lyDo}.`);
    nc.ghi('Hủy trả lương', { loai: 'bang_luong', id: t.nhanVienId, truocSau: `${ten}, ${vietThang(t.thang)}, ${tien(t.conNhan)} về lại quỹ`, lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { ten };
  },
});

/** Phiếu lương để in, chỉ có sau khi đã trả lương. Nhận nhiều mã để in một lượt. */
xem({
  duong: '/in/phieu-luong',
  quyen: 'ca_hai',
  hoi: z.object({ ids: z.string().regex(/^\d+(,\d+)*$/) }),
  lam: ({ db }, { ids }) => {
    const ds = db.select({ t: traLuong, ten: nhanVien.ten, viTri: nhanVien.viTri }).from(traLuong).innerJoin(nhanVien, eq(nhanVien.id, traLuong.nhanVienId)).where(inArray(traLuong.id, ids.split(',').map(Number))).orderBy(nhanVien.id).all();
    if (!ds.length) throw khongCo('lần trả lương này');
    return ds.map(({ t, ten, viTri }) => {
      if (t.trangThai === 'da_huy') throw new LoiNghiepVu('CHUA_TRA', CAU_LUONG.chuaTra);
      return { ...t.bang, id: t.id, ten, viTri, thang: t.thang, ngayTra: dinhDangNgay(t.ngay) };
    });
  },
});

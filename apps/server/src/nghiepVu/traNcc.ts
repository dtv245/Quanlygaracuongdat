import { CAU_MUA, cong, congNgay, dinhDangTien, ngay, QtTraNcc } from '@garapro/core';
import { and, asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { congNo, khoanNo, nhaCungCap, quy } from '../db/bang.ts';
import { khongCo } from '../khung/loi.ts';
import { viec, xem } from '../khung/viec.ts';
import { conNo, ghiSo, soDuQuy } from './ghiSo.ts';
import { kiemMaGiaoDich, noCuaNcc } from './muaHang.ts';
import { kiemNgay } from './ngaySo.ts';
import { ganTep } from './tep.ts';

const tien = dinhDangTien;

/** Một lần trả là một phiếu chi, chia vào nhiều phiếu mua. Phiếu chi đứng riêng nên hủy riêng được. */
viec({
  duong: '/ncc/tra-tien',
  ten: 'Trả tiền nhà cung cấp',
  quyen: 'ca_hai',
  schema: QtTraNcc,
  lam: (nc, dl) => {
    const { db } = nc;
    const n = db.select().from(nhaCungCap).where(eq(nhaCungCap.id, dl.nccId)).get();
    if (!n) throw khongCo('nhà cung cấp này');
    const dangNo = noCuaNcc(db, n.id);
    if (dl.soTien > dangNo) nc.loi('soTien', CAU_MUA.nhieuHonNo(dangNo));
    kiemNgay(nc, dl.ngay);
    const q = db.select().from(quy).where(eq(quy.id, dl.quyId)).get();
    if (!q?.hoatDong) nc.loi('quyId', 'Chọn quỹ trả tiền');
    else {
      const con = soDuQuy(db, q.id);
      if (dl.soTien > con) nc.loi('quyId', CAU_MUA.traNccThieu(q.ten, con));
      if (q.loai === 'ngan_hang' && !dl.maGiaoDich) nc.loi('maGiaoDich', CAU_MUA.thieuMaGd);
    }
    kiemMaGiaoDich(nc, dl.maGiaoDich, 'maGiaoDich');
    const cac = dl.chia.flatMap((c, i) => {
      const k = db.select().from(khoanNo).where(and(eq(khoanNo.id, c.khoanId), eq(khoanNo.nccId, n.id), eq(khoanNo.so, 'phai_tra'))).get();
      if (!k) throw khongCo('phiếu còn nợ này');
      const con = conNo(db, k.id);
      if (c.soTien > con) nc.loi(`chia.${i}.soTien`, CAU_MUA.hetNo(con));
      return c.soTien > 0 ? [{ k, soTien: c.soTien, con, i }] : [];
    });
    if (new Set(cac.map((c) => c.k.id)).size !== cac.length) nc.loi('chia', 'Mỗi phiếu chỉ ghi một dòng');
    const tong = cong(cac, (c) => c.soTien);
    if (tong !== dl.soTien) nc.loi('chia', tong > dl.soTien ? CAU_MUA.chiaThua(tong - dl.soTien) : CAU_MUA.chuaChia(dl.soTien - tong));
    nc.dungNeuLoi();
    const phieuMua = cac.map((c) => c.k.gocSo).join(', ');
    const { phieu, ct } = ghiSo(nc, {
      ngay: dl.ngay,
      dienGiai: `Trả ${n.ten}, phiếu ${phieuMua}`,
      quy: [{ quyId: dl.quyId, soTien: -dl.soTien, nhom: 'tra_ncc', doiTuong: n.ten, maGiaoDich: dl.maGiaoDich, o: 'quyId', loiThieu: (con, _thieu, ten) => CAU_MUA.traNccThieu(ten, con) }],
      no: cac.map((c) => ({ khoanId: c.k.id, soTien: -c.soTien, loai: 'tra', o: `chia.${c.i}.soTien` })),
    });
    ganTep(nc, dl.tepIds, 'phieu', ct.id, 'uy_nhiem_chi');
    nc.ghi('Trả tiền nhà cung cấp', { loai: 'nha_cung_cap', id: n.id, truocSau: `${phieu[0]?.so}, ${n.ten} ${tien(dl.soTien)} từ ${q?.ten}: ${cac.map((c) => `${c.k.gocSo} ${tien(c.soTien)}`).join(', ')}. Còn nợ ${tien(dangNo - dl.soTien)}` });
    return { so: phieu[0]?.so, phieuId: ct.id, conNo: dangNo - dl.soTien, conQuy: q ? soDuQuy(db, q.id) : 0 };
  },
});

/** Đối chiếu công nợ một nhà cung cấp trong một khoảng ngày: dư đầu, từng lần mua, từng lần trả, dư cuối. */
xem({
  duong: '/ncc/doi-chieu',
  quyen: 'ca_hai',
  hoi: z.object({ id: z.coerce.number().int().positive(), tu: ngay(), den: ngay() }),
  lam: ({ db }, { id, tu, den }) => {
    const n = db.select().from(nhaCungCap).where(eq(nhaCungCap.id, id)).get();
    if (!n) throw khongCo('nhà cung cấp này');
    const cua = and(eq(khoanNo.nccId, id), eq(khoanNo.so, 'phai_tra'));
    const dauKy = db.select({ s: sql<number>`coalesce(sum(${congNo.soTien}), 0)` }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).where(and(cua, sql`${congNo.ngay} < ${tu}`)).get()?.s ?? 0;
    // Phiếu đã hủy có dòng ngược cùng ngày nên tổng đã về 0, không in ra cho rối.
    const dong = db
      .select({ ngay: congNo.ngay, so: congNo.ctSo, goc: khoanNo.gocSo, dienGiai: sql<string>`min(${congNo.dienGiai})`, tang: sql<number>`sum(CASE WHEN ${congNo.soTien} > 0 THEN ${congNo.soTien} ELSE 0 END)`, giam: sql<number>`-sum(CASE WHEN ${congNo.soTien} < 0 THEN ${congNo.soTien} ELSE 0 END)` })
      .from(congNo)
      .innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId))
      .where(and(cua, sql`${congNo.ngay} BETWEEN ${tu} AND ${den}`, sql`${congNo.daoCua} IS NULL`, sql`NOT EXISTS (SELECT 1 FROM cong_no d WHERE d.dao_cua = ${congNo.id})`))
      .groupBy(congNo.ctLoai, congNo.ctId, sql`${congNo.soTien} > 0`)
      .orderBy(asc(congNo.ngay), sql`min(${congNo.id})`)
      .all();
    const cuoiKy = db.select({ s: sql<number>`coalesce(sum(${congNo.soTien}), 0)` }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).where(and(cua, sql`${congNo.ngay} < ${congNgay(den, 1)}`)).get()?.s ?? 0;
    return { ncc: n, tu, den, dauKy, cuoiKy, dong };
  },
});

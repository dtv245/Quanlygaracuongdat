import { cachNgay, chiaTuoiNo, cong, dinhDangNgay, dinhDangTien, lyDoChamTra, ngay, QtIdHoi, thuongDau } from '@garapro/core';
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { congNo, doiHan, donBan, giamNo, khach, khoanNo, nhacNo, viecNho, xe } from '../db/bang.ts';
import { xem } from '../khung/viec.ts';
import { docCaiDat } from './caiDat.ts';
import { cocCuaKhach } from './coc.ts';
import { khoanCuaDon } from './donBanChung.ts';
import { conNo } from './ghiSo.ts';
import { hoSoCuaKhoan, lanNhacCuoi, layKhach } from './thuNo.ts';

const tien = dinhDangTien;
const cuaKhach = (khachId: number) => and(eq(khoanNo.so, 'phai_thu'), eq(khoanNo.khachId, khachId));

/** Mọi thứ về nợ của một khách trên một màn: nợ theo tuổi, từng đơn, hồ sơ bảo hiểm, lịch sử, việc cần làm. */
xem({
  duong: '/cong-no/khach',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db, homNay }, { id }) => {
    const k = layKhach(db, id);
    const moi = db.select({ k: khoanNo, bienSo: xe.bienSo }).from(khoanNo).leftJoin(xe, eq(xe.id, khoanNo.xeId)).where(cuaKhach(id)).orderBy(asc(khoanNo.ngay), asc(khoanNo.id)).all().map((x) => ({ ...x.k, bienSo: x.bienSo, con: conNo(db, x.k.id) }));
    const lanHan = db.select().from(doiHan).where(inArray(doiHan.khoanId, moi.map((x) => x.id))).orderBy(asc(doiHan.id)).all();
    const giam = db.select().from(giamNo).where(inArray(giamNo.khoanId, moi.map((x) => x.id))).orderBy(asc(giamNo.id)).all();
    const khoan = moi.filter((x) => x.con > 0).map((x) => {
      const don = x.gocLoai === 'don_ban' ? db.select().from(donBan).where(eq(donBan.id, x.gocId)).get() : undefined;
      return {
        id: x.id, so: x.gocSo, gocLoai: x.gocLoai, donId: don?.id ?? null, ngay: x.ngay, bienSo: x.bienSo, con: x.con, hanTra: x.hanTra, quaHan: x.hanTra ? cachNgay(x.hanTra, homNay) : null, dienGiai: x.dienGiai,
        hoSo: hoSoCuaKhoan(db, x), soLanDoiHan: lanHan.filter((h) => h.khoanId === x.id).length, nhacCuoi: lanNhacCuoi(db, id, x.id)?.luc ?? null,
        // Phần bảo hiểm trừ chỉ chuyển được sang chủ xe khi người đang nợ không phải chủ xe.
        chuXe: don && don.khachId !== id ? (db.select().from(khach).where(eq(khach.id, don.khachId)).get()?.ten ?? null) : null,
      };
    });

    const so = new Map(moi.map((x) => [x.id, x.gocSo]));
    const CAU_LOAI: Partial<Record<string, (s: number, don: string) => string>> = {
      dau_ky: (s, d) => `Ghi nợ cũ ${tien(s)}, ${d}`, ban: (s, d) => `Ghi nợ ${tien(s)}, đơn ${d}`, thu: (s, d) => `Trả ${tien(-s)}, đơn ${d}`, tru_coc: (s, d) => `Trừ tiền cọc ${tien(-s)}, đơn ${d}`,
      khach_tra_hang: (s, d) => `Trả hàng ${tien(-s)}, đơn ${d}`, hoan_tien: (s, d) => `Hoàn lại ${tien(s)}, đơn ${d}`,
      giam_no: (s, d) => `Giảm nợ ${tien(-s)}, đơn ${d}, gara chịu`, chuyen_no: (s, d) => (s < 0 ? `Chuyển ${tien(-s)} sang nợ của chủ xe, đơn ${d}` : `Nhận nợ ${tien(s)} bảo hiểm không trả, đơn ${d}`),
    };
    const dongNo = db.select().from(congNo).where(and(inArray(congNo.khoanId, moi.map((x) => x.id)), isNull(congNo.daoCua), sql`NOT EXISTS (SELECT 1 FROM cong_no d WHERE d.dao_cua = ${congNo.id})`)).all();
    const lichSu = [
      ...dongNo.map((d) => ({ luc: d.luc, ngay: d.ngay, cau: (CAU_LOAI[d.loai]?.(d.soTien, so.get(d.khoanId) ?? '') ?? d.dienGiai) + (d.ctLoai === 'phieu' ? `, phiếu ${d.ctSo}` : '') })),
      ...db.select().from(nhacNo).where(eq(nhacNo.khachId, id)).all().map((n) => ({ luc: n.luc, ngay: null, cau: `Gửi tin nhắc đơn ${n.khoanIds.map((x) => so.get(x)).filter(Boolean).join(', ')} qua Zalo cho ${n.nguoiNhan}` })),
      ...lanHan.map((h) => ({ luc: h.luc, ngay: null, cau: `Đổi hạn đơn ${so.get(h.khoanId)} từ ${h.hanCu ? dinhDangNgay(h.hanCu) : 'chưa hẹn'} thành ${dinhDangNgay(h.hanMoi)}, ${thuongDau(h.lyDo)}` })),
    ].toSorted((a, b) => b.luc - a.luc);

    const { tatCa, chuaDenHan, duoi30, tren30 } = chiaTuoiNo(khoan, homNay);
    const rut = (n: typeof tatCa) => ({ tong: n.tong, don: n.ds.map((x) => x.so) });
    return {
      khach: { id: k.id, ten: k.ten, loai: k.loai, dienThoai: k.dienThoai, giayTo: k.giayTo },
      tuoi: { tatCa: rut(tatCa), chuaDenHan: rut(chuaDenHan), duoi30: rut(duoi30), tren30: rut(tren30) },
      khoan,
      daTra: moi.filter((x) => x.con <= 0).slice(-20).toReversed().map((x) => ({ id: x.id, so: x.gocSo, donId: x.gocLoai === 'don_ban' ? x.gocId : null, ngay: x.ngay, bienSo: x.bienSo })),
      giamNo: giam.map((g) => ({ id: g.id, khoanId: g.khoanId, so: so.get(g.khoanId) ?? '', soTien: g.soTien, aiChiu: g.aiChiu, lyDo: g.lyDo, trangThai: g.trangThai, luc: g.luc })),
      coc: cocCuaKhach(db, [id]).filter((c) => c.baoGiaId === null),
      lichSu,
      viec: db.select().from(viecNho).where(and(eq(viecNho.khachId, id), isNull(viecNho.xongLuc))).orderBy(asc(viecNho.ngay)).all(),
      cham: lyDoChamTra(khoan.map((x) => ({ so: x.so, hanTra: x.hanTra, con: x.con, thieu: x.hoSo?.thieu ?? null })), k.ten, homNay),
      tenGara: docCaiDat(db, 'gara')?.ten ?? 'gara',
      nguoiLienHe: db.select().from(nhacNo).where(eq(nhacNo.khachId, id)).orderBy(desc(nhacNo.id)).limit(1).get() ?? null,
    };
  },
});

/** Biên bản đối chiếu công nợ: số liệu tính đến hết ngày cuối kỳ, không lấy số của những ngày sau đó. */
xem({
  duong: '/in/doi-chieu-khach',
  quyen: 'ca_hai',
  hoi: z.object({ id: z.coerce.number().int().positive(), tu: ngay(), den: ngay() }),
  lam: ({ db }, { id, tu, den }) => {
    const k = layKhach(db, id);
    const tinh = (khoanIds: number[]) => {
      const ds = khoanIds.length ? db.select({ loai: congNo.loai, soTien: sql<number>`sum(${congNo.soTien})` }).from(congNo).where(and(inArray(congNo.khoanId, khoanIds), sql`${congNo.ngay} <= ${den}`)).groupBy(congNo.loai).all() : [];
      return { con: cong(ds, (d) => d.soTien), phai: cong(ds.filter((d) => !['thu', 'tru_coc', 'hoan_tien'].includes(d.loai)), (d) => d.soTien) };
    };
    const ds = db.select({ k: khoanNo, bienSo: xe.bienSo }).from(khoanNo).leftJoin(xe, eq(xe.id, khoanNo.xeId)).where(and(cuaKhach(id), sql`${khoanNo.ngay} <= ${den}`)).orderBy(asc(khoanNo.ngay), asc(khoanNo.id)).all();
    const dong = ds.flatMap(({ k: x, bienSo }) => {
      const cuaMinh = tinh([x.id]);
      // Đơn có bảo hiểm thì tổng đơn gồm cả phần chủ xe trả, nên tính trên mọi người trả của đơn.
      const nguoi = x.gocLoai === 'don_ban' ? khoanCuaDon(db, x.gocId).map((y) => y.id) : [x.id];
      const ca = tinh(nguoi);
      if (cuaMinh.phai === 0 || (cuaMinh.con === 0 && x.ngay < tu)) return [];
      return [{ ngay: x.ngay, so: x.gocLoai === 'don_ban' ? x.gocSo : 'Nợ cũ', bienSo, tong: ca.phai, daThu: ca.phai - ca.con, con: cuaMinh.con, nguoiKhacNo: ca.con - cuaMinh.con }];
    });
    return { khach: { ten: k.ten, dienThoai: k.dienThoai, diaChi: k.diaChi }, tu, den, dong, tongCon: cong(dong, (d) => d.con) };
  },
});

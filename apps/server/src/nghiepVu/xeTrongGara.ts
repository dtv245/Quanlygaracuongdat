import { boDau, cong, congNgay, demXe, gioCua, LY_DO_KIEM_XE, lucCua, lucTu, ngay } from '@garapro/core';
import { and, desc, eq, gte, inArray, lt, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoGia, donBan, giaoXe, khach, tiepNhan, xe, xeRaTam } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { KHONG_CO_DL, xem } from '../khung/viec.ts';
import { donChuaGiao, type TiepNhan, vuongKhiRa } from './choXeRa.ts';
import { khoanCuaDon } from './donBanChung.ts';
import { khoanPhaiThu } from './khachXe.ts';
import { layTiepNhan } from './tiepNhan.ts';
import { xeTrongGara } from './xeChung.ts';

/** Phiếu đã đóng mà dữ liệu cũ không có giờ thì coi như ra ngay lúc vào, để không đếm nhầm là còn trong gara. */
const raLuc = (t: Pick<TiepNhan, 'trangThai' | 'dongLuc' | 'luc'>) => (t.trangThai === 'dang_o_xuong' ? null : (t.dongLuc ?? t.luc));

/** Số xe đầu ngày, vào, ra và còn lại của một ngày. */
export function demNgay(db: Db, ng: string) {
  const [tu, den] = [lucCua(ng), lucCua(congNgay(ng, 1))];
  const ds = db.select({ trangThai: tiepNhan.trangThai, luc: tiepNhan.luc, dongLuc: tiepNhan.dongLuc }).from(tiepNhan).where(lt(tiepNhan.luc, den)).all();
  return { ...demXe(ds.map((t) => ({ vaoLuc: t.luc, raLuc: raLuc(t) })), tu, den), vaoLuc: ds.filter((t) => t.luc >= tu).map((t) => gioCua(t.luc)).toSorted() };
}

// ---------- Đã ra, chưa trả tiền
/**
 * Khách còn nợ tiền của xe nào, khi xe đã ra khỏi gara. Mỗi người nợ của một đơn là một dòng.
 * Đơn đã ghi nợ mà xe chưa giao thì để riêng, vì xe còn ở gara thì chưa phải là xe đã ra.
 */
export function xeChuaTra(db: Db, homNay: string) {
  const trong = new Map(db.select().from(tiepNhan).where(eq(tiepNhan.trangThai, 'dang_o_xuong')).all().map((t) => [t.xeId, t]));
  const chuaGiaoCua = new Map([...trong].map(([xeId, t]) => [xeId, new Set(donChuaGiao(db, t).map((d) => d.id))]));
  const moi = khoanPhaiThu(db);
  const cuaXe = moi.filter((k) => k.xeId !== null);
  const chuaGiao = cuaXe.filter((k) => k.gocLoai === 'don_ban' && chuaGiaoCua.get(k.xeId as number)?.has(k.gocId));
  const ds = cuaXe
    .filter((k) => !chuaGiao.includes(k))
    .map((k) => {
      const x = db.select().from(xe).where(eq(xe.id, k.xeId as number)).get();
      const chu = x && db.select().from(khach).where(eq(khach.id, x.khachId)).get();
      const no = k.khachId ? db.select().from(khach).where(eq(khach.id, k.khachId)).get() : undefined;
      const don = k.gocLoai === 'don_ban' ? db.select().from(donBan).where(eq(donBan.id, k.gocId)).get() : undefined;
      const khoan = don ? khoanCuaDon(db, don.id) : [];
      const giao = don && db.select().from(giaoXe).where(eq(giaoXe.donBanId, don.id)).get();
      const tn = don?.baoGiaId ? db.select({ t: tiepNhan }).from(baoGia).innerJoin(tiepNhan, eq(tiepNhan.id, baoGia.tiepNhanId)).where(eq(baoGia.id, don.baoGiaId)).get()?.t : undefined;
      const tong = don ? cong(khoan, (y) => y.phaiTra) : k.con;
      return {
        khoanId: k.khoanId, donId: don?.id ?? null, so: k.gocSo, ngay: k.ngay, raLuc: giao?.giaoLuc ?? (tn && raLuc(tn)) ?? null,
        xeId: k.xeId as number, bienSo: x?.bienSo ?? '', dongXe: x?.dongXe ?? '', chuXe: chu?.ten ?? '', khachId: k.khachId, aiNo: no?.ten ?? '', dienThoai: no?.dienThoai ?? null,
        baoHiem: no?.loai === 'cong_ty_bh', tong, daTra: don ? tong - cong(khoan, (y) => y.con) : 0, con: k.con, hanTra: k.hanTra, quaHan: k.hanTra !== null && k.hanTra < homNay, dangOGara: trong.has(k.xeId as number),
      };
    })
    .toSorted((a, b) => (b.raLuc ?? lucCua(b.ngay)) - (a.raLuc ?? lucCua(a.ngay)));
  return { ds, tong: cong(ds, (k) => k.con), chuaGiao: cong(chuaGiao, (k) => k.con), khongXe: cong(moi.filter((k) => k.xeId === null), (k) => k.con), phaiThu: cong(moi, (k) => k.con) };
}
const rutChuaTra = (c: ReturnType<typeof xeChuaTra>) => ({ tien: c.tong, soDong: c.ds.length, don: new Set(c.ds.map((k) => k.so)).size, xe: new Set(c.ds.map((k) => k.xeId)).size });

/** Bốn ô số đầu màn, dùng chung cho Tổng quan. */
export function soXe(db: Db, homNay: string) {
  const { con, vao, ra, vaoLuc } = demNgay(db, homNay);
  const raTam = db.select({ n: sql<number>`count(*)` }).from(xeRaTam).where(sql`${xeRaTam.veLuc} IS NULL`).get()?.n ?? 0;
  return { con, raTam, ngoaiBai: con - raTam, vao, vaoLuc, ra, chuaTra: rutChuaTra(xeChuaTra(db, homNay)) };
}
xem({ duong: '/xe-trong-gara/so', quyen: 'ca_hai', hoi: KHONG_CO_DL, lam: ({ db, homNay }) => soXe(db, homNay) });
xem({ duong: '/xe-trong-gara/chua-tra', quyen: 'ca_hai', hoi: KHONG_CO_DL, lam: ({ db, homNay }) => xeChuaTra(db, homNay) });

xem({
  duong: '/xe-trong-gara',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db, homNay, luc }) => {
    const no = Map.groupBy(xeChuaTra(db, homNay).ds, (k) => k.xeId);
    return xeTrongGara(db).map((x) => ({ ...x, vuong: x.raTam ? null : vuongKhiRa(db, layTiepNhan(db, x.tiepNhanId)), raTam: x.raTam && { nguoiLai: x.raTam.nguoiLai, raLuc: x.raTam.raLuc, henVe: x.raTam.henVe, tre: lucTu(x.raTam.henVe) <= luc }, noCu: cong(no.get(x.xeId) ?? [], (k) => k.con) }));
  },
});

// ---------- Xe vào, xe ra
type DongRa = { khoa: string; luc: number; bienSo: string; khach: string; dongXe: string; tiepNhanId: number; lyDo: 'Giao xe' | 'Ra tạm' | 'Khách không sửa nữa' | typeof LY_DO_KIEM_XE; nguoiLay: string; don: { id: number; so: string } | null; daTra: number; conNo: number; /** Ra tạm mà đã về. */ veLuc: number | null; dangRaTam: boolean };
function vaoRa(db: Db, noi: ReturnType<typeof and>, noiRaTam: ReturnType<typeof and>, loc: (luc: number) => boolean) {
  const cot = { t: tiepNhan, bienSo: xe.bienSo, dongXe: xe.dongXe, khach: khach.ten };
  const phieu = db.select(cot).from(tiepNhan).innerJoin(xe, eq(xe.id, tiepNhan.xeId)).innerJoin(khach, eq(khach.id, tiepNhan.khachId)).where(noi).orderBy(desc(tiepNhan.luc)).limit(500).all();
  const raTam = db.select({ ...cot, r: xeRaTam }).from(xeRaTam).innerJoin(tiepNhan, eq(tiepNhan.id, xeRaTam.tiepNhanId)).innerJoin(xe, eq(xe.id, tiepNhan.xeId)).innerJoin(khach, eq(khach.id, tiepNhan.khachId)).where(noiRaTam).limit(500).all();
  const dangNgoai = new Set(db.select({ id: xeRaTam.tiepNhanId }).from(xeRaTam).where(sql`${xeRaTam.veLuc} IS NULL`).all().map((x) => x.id));
  /** Đơn được giao đúng lần xe ra đó. */
  const donCua = (t: TiepNhan) => {
    const ds = db.select({ d: donBan, luc: giaoXe.giaoLuc, nguoi: giaoXe.nguoiNhan, tn: baoGia.tiepNhanId }).from(donBan).leftJoin(giaoXe, eq(giaoXe.donBanId, donBan.id)).leftJoin(baoGia, eq(baoGia.id, donBan.baoGiaId)).where(and(eq(donBan.xeId, t.xeId), eq(donBan.trangThai, 'da_ghi'))).orderBy(desc(donBan.id)).all();
    return ds.find((x) => x.luc === t.dongLuc) ?? ds.find((x) => x.tn === t.id && (x.luc !== null || t.lyDoTra === LY_DO_KIEM_XE));
  };
  const xeRa: DongRa[] = [
    ...phieu.filter(({ t }) => { const r = raLuc(t); return r !== null && loc(r); }).map(({ t, ...x }): DongRa => {
      const d = t.trangThai === 'da_giao' ? donCua(t) : undefined;
      const khoan = d ? khoanCuaDon(db, d.d.id) : [];
      const conNo = cong(khoan, (k) => k.con);
      return { khoa: `p${t.id}`, luc: raLuc(t) as number, ...x, tiepNhanId: t.id, lyDo: t.lyDoTra === LY_DO_KIEM_XE ? LY_DO_KIEM_XE : t.trangThai === 'da_giao' ? 'Giao xe' : 'Khách không sửa nữa', nguoiLay: d?.nguoi ?? t.nguoiLay ?? x.khach, don: d ? { id: d.d.id, so: d.d.so } : null, daTra: cong(khoan, (k) => k.phaiTra) - conNo, conNo, veLuc: null, dangRaTam: false };
    }),
    ...raTam.map(({ t, r, ...x }): DongRa => ({ khoa: `r${r.id}`, luc: r.raLuc, ...x, tiepNhanId: t.id, lyDo: 'Ra tạm', nguoiLay: r.nguoiLai, don: null, daTra: 0, conNo: 0, veLuc: r.veLuc, dangRaTam: r.veLuc === null })),
  ].toSorted((a, b) => b.luc - a.luc);
  const xeVao = phieu.filter(({ t }) => loc(t.luc)).map(({ t, ...x }) => ({ id: t.id, so: t.so, luc: t.luc, raLuc: raLuc(t), dangRaTam: dangNgoai.has(t.id), ...x }));
  return { xeRa, xeVao };
}
xem({
  duong: '/xe-trong-gara/ngay',
  quyen: 'ca_hai',
  hoi: z.object({ ngay: ngay() }),
  lam: ({ db }, h) => {
    const [tu, den] = [lucCua(h.ngay), lucCua(congNgay(h.ngay, 1))];
    const { vaoLuc: _bo, ...dem } = demNgay(db, h.ngay);
    // Phiếu cũ đã đóng mà không có giờ ra vẫn lọc được theo giờ vào.
    const noi = or(and(gte(tiepNhan.luc, tu), lt(tiepNhan.luc, den)), and(gte(tiepNhan.dongLuc, tu), lt(tiepNhan.dongLuc, den)));
    return { ngay: h.ngay, ...dem, ...vaoRa(db, noi, and(gte(xeRaTam.raLuc, tu), lt(xeRaTam.raLuc, den)), (l) => l >= tu && l < den) };
  },
});
/** Mọi lần vào ra của các xe khớp chữ đang tìm. */
xem({
  duong: '/xe-trong-gara/tim',
  quyen: 'ca_hai',
  hoi: z.object({ tim: z.string().trim().min(2).max(60) }),
  lam: ({ db }, { tim }) => {
    const gon = (s: string) => boDau(s).replace(/[^a-z0-9]/g, '');
    const ids = db.select({ id: xe.id, bienSo: xe.bienSo, khach: khach.ten }).from(xe).innerJoin(khach, eq(khach.id, xe.khachId)).all().filter((x) => gon(`${x.bienSo} ${x.khach}`).includes(gon(tim))).map((x) => x.id).slice(0, 50);
    return ids.length ? vaoRa(db, inArray(tiepNhan.xeId, ids), inArray(tiepNhan.xeId, ids), () => true) : { xeRa: [], xeVao: [] };
  },
});

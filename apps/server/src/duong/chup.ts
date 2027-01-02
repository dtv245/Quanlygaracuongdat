import { createHash, randomBytes } from 'node:crypto';
import { bienGanGiong, CAU, chuanBienSo, loiTheoO, ngayCua, QtKiemXe, QtMoLaiPhieu, QtTiepNhan, THIEU_HOA_DON } from '@garapro/core';
import { and, asc, eq, inArray, isNull, lt } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { HeThong } from '../app.ts';
import { dongXe, hoaDonVao, khach, maChup, nguoiDung, tepDinhKem, xe } from '../db/bang.ts';
import { tinhTrangAi } from '../khung/ai.ts';
import { khongCo, LoiNghiepVu, LoiO } from '../khung/loi.ts';
import { diaChiMang, trongMang } from '../khung/mang.ts';
import { type Nguoi, NguCanh } from '../khung/nguCanh.ts';
import { docCaiDat } from '../nghiepVu/caiDat.ts';
import { vuongKhiRa } from '../nghiepVu/choXeRa.ts';
import { docBienSo } from '../nghiepVu/docBienSo.ts';
import { docHangCho } from '../nghiepVu/docHoaDon.ts';
import { nhanTep } from '../nghiepVu/hoaDonVao.ts';
import { doiChieuBien, luuKiemXe, moLaiPhieu } from '../nghiepVu/kiemXe.ts';
import { nguoiTuYeuCau } from '../nghiepVu/phien.ts';
import { ganTep, luuTep } from '../nghiepVu/tep.ts';
import { layTiepNhan, phieuDangMo, taoTiepNhan } from '../nghiepVu/tiepNhan.ts';
import { xeTrongGara } from '../nghiepVu/xeChung.ts';
import { tenMay } from './congKhai.ts';

const TEN_COOKIE = 'garapro_chup';
/** Mã QR sống 10 phút. Nối rồi thì điện thoại chụp được đến hết 12 giờ, không phải quét lại từng tờ. */
const HAN_MA = 10 * 60_000;
const HAN_NOI = 12 * 3_600_000;
const bam = (ma: string) => createHash('sha256').update(ma).digest('hex');

const HET_NOI = 'Điện thoại chưa nối với phần mềm. Quét lại mã QR trên máy tính.';
const VIEC_CHUP = ['hoa_don', 'kiem_xe'] as const;
type ViecChup = (typeof VIEC_CHUP)[number];
const TaoMa = z.object({ viec: z.enum(VIEC_CHUP).default('hoa_don') });
const TaoTu = z.object({ id: z.number().int().positive().nullish(), tepIds: z.array(z.number().int().positive()).min(1).max(10) });

export function duongChup(app: FastifyInstance, ht: HeThong): void {
  const { db, sqlite } = ht.duLieu;
  const layNguoi = (id: number): Nguoi | null => {
    const n = db.select().from(nguoiDung).where(and(eq(nguoiDung.id, id), eq(nguoiDung.hoatDong, true))).get();
    return n ? { id: n.id, ten: n.ten, vaiTro: n.vaiTro } : null;
  };
  /**
   * Điện thoại đã nối, chỉ làm được đúng việc của mã nó đã quét. Mã chụp hóa đơn thì gửi ảnh và xem kết quả đọc của chính tờ nó gửi.
   * Mã kiểm xe thì xem danh sách xe trong gara và lưu lần kiểm. Không vào được phần khác.
   */
  const dienThoai = (req: FastifyRequest, viec?: ViecChup) => {
    const ma = req.cookies[TEN_COOKIE];
    const m = ma ? db.select().from(maChup).where(eq(maChup.phienBam, bam(ma))).get() : undefined;
    const nguoi = m && layNguoi(m.nguoiId);
    if (!m || !nguoi || (m.noiLuc ?? 0) < ht.dongHo() - HAN_NOI || !trongMang(req.ip) || (viec && m.viec !== viec)) throw new LoiNghiepVu('CHUA_NOI', HET_NOI, {}, 401);
    return { m, nguoi };
  };
  const cuaMay = (maChupId: number, id: number) => {
    const h = db.select().from(hoaDonVao).where(and(eq(hoaDonVao.id, id), eq(hoaDonVao.maChupId, maChupId))).get();
    if (!h) throw khongCo('hóa đơn này');
    return h;
  };

  // ---------- Máy tính
  app.post('/api/chup/tao-ma', async (req) => {
    const { nguoi } = nguoiTuYeuCau(ht, req);
    const { viec } = TaoMa.parse(req.body ?? {});
    const luc = ht.dongHo();
    const ma = randomBytes(24).toString('base64url');
    db.delete(maChup).where(and(isNull(maChup.noiLuc), lt(maChup.hetHan, luc))).run();
    const m = db.insert(maChup).values({ bam: bam(ma), nguoiId: nguoi.id, viec, taoLuc: luc, hetHan: luc + HAN_MA }).returning().get();
    ht.https?.xemDiaChi();
    const dc = app.server.address();
    const cong = typeof dc === 'object' && dc ? dc.port : ht.cauHinh.cong;
    // Đang mở phần mềm bằng địa chỉ mạng thì dùng luôn địa chỉ đó, chắc chắn đúng card mạng.
    const dangDung = trongMang(req.hostname) && !req.hostname.startsWith('127.') ? [req.hostname] : [];
    const chiMayNay = /^(127\.|localhost$|::1$)/.test(ht.cauHinh.diaChi);
    const diaChi = [...new Set([...dangDung, ...diaChiMang(), ...(chiMayNay ? ['127.0.0.1'] : [])])].map((ip) => `http://${ip}:${cong}/chup/${ma}`);
    return { id: m.id, hetHan: m.hetHan, diaChi, chiMayNay };
  });
  app.get<{ Params: { id: string } }>('/api/chup/ma/:id', async (req) => {
    nguoiTuYeuCau(ht, req);
    const m = db.select().from(maChup).where(eq(maChup.id, Number(req.params.id))).get();
    const nguoi = m?.noiLuc ? layNguoi(m.nguoiId) : null;
    return { hetHan: m?.hetHan ?? 0, noi: nguoi ? nguoi.ten : null, may: m?.may ?? null };
  });

  // ---------- Điện thoại
  /** Cổng HTTPS để trang trên điện thoại thử chuyển sang. Chưa đăng nhập cũng xem được, vì phải biết trước khi dùng mã QR. */
  app.get('/api/chup/https', async () => ({ cong: ht.https?.cong ?? null, tenChungChi: ht.https?.goc.ten ?? null }));
  /** Chứng chỉ gốc của gara, chỉ có phần công khai. */
  app.get('/chung-chi/garapro.crt', async (_req, tra) => {
    if (!ht.https) throw khongCo('chứng chỉ của gara');
    return tra.type('application/x-x509-ca-cert').header('Cache-Control', 'no-store').send(ht.https.goc.der);
  });
  app.get('/chung-chi/thu', async (_req, tra) => tra.code(204).header('Cache-Control', 'no-store').send());

  app.post<{ Body: { ma?: string } }>('/api/chup/noi', async (req, tra) => {
    if (!trongMang(req.ip)) throw new LoiNghiepVu('NGOAI_MANG', 'Điện thoại đang dùng 4G hoặc Wi-Fi khác. Chuyển về Wi-Fi của gara rồi quét lại.', {}, 403);
    const luc = ht.dongHo();
    const m = db.select().from(maChup).where(eq(maChup.bam, bam(String(req.body?.ma ?? '')))).get();
    // Tải lại trang trên đúng điện thoại đã nối thì vẫn dùng tiếp được.
    const cu = req.cookies[TEN_COOKIE];
    if (m?.phienBam && cu && m.phienBam === bam(cu)) return { nguoi: dienThoai(req).nguoi.ten };
    if (!m || !layNguoi(m.nguoiId)) throw new LoiNghiepVu('SAI_MA', 'Mã này không đúng. Quét lại mã QR trên máy tính.', {}, 403);
    if (m.noiLuc) throw new LoiNghiepVu('DA_DUNG', 'Mã này đã dùng rồi. Bấm Hiện mã QR trên máy tính để lấy mã mới.', {}, 403);
    if (m.hetHan < luc) throw new LoiNghiepVu('HET_HAN', 'Mã đã quá 10 phút. Bấm Hiện mã QR trên máy tính để lấy mã mới.', {}, 403);
    const ma = randomBytes(32).toString('base64url');
    const doi = db.update(maChup).set({ noiLuc: luc, phienBam: bam(ma), may: tenMay(req).slice(0, 200) }).where(and(eq(maChup.id, m.id), isNull(maChup.noiLuc))).run();
    if (!doi.changes) throw new LoiNghiepVu('DA_DUNG', 'Mã này đã dùng rồi. Bấm Hiện mã QR trên máy tính để lấy mã mới.', {}, 403);
    tra.setCookie(TEN_COOKIE, ma, { path: '/api/chup', httpOnly: true, sameSite: 'strict', maxAge: HAN_NOI / 1000 });
    return { nguoi: layNguoi(m.nguoiId)?.ten };
  });
  app.get('/api/chup/toi', async (req) => {
    const { m, nguoi } = dienThoai(req);
    const daGui = db.select({ luc: hoaDonVao.luc }).from(hoaDonVao).where(eq(hoaDonVao.maChupId, m.id)).all().filter((h) => ngayCua(h.luc) === ngayCua(ht.dongHo())).length;
    return { viec: m.viec, nguoi: nguoi.ten, gara: docCaiDat(db, 'gara')?.ten ?? null, daGui, luc: ht.dongHo(), docBien: tinhTrangAi(db) === 'san_sang' };
  });
  app.post('/api/chup/tep', async (req) => {
    const { nguoi } = dienThoai(req, 'hoa_don');
    const t = luuTep(ht, nguoi, decodeURIComponent(String(req.headers['x-ten-tep'] ?? 'hoa-don.jpg')), req.body as Buffer);
    return { id: t.id };
  });
  /** Gửi một tờ hóa đơn gồm một hay nhiều trang. Có id là chụp lại hoặc chụp thêm trang cho tờ vừa gửi. */
  app.post('/api/chup/hoa-don', async (req) => {
    const { m, nguoi } = dienThoai(req, 'hoa_don');
    const { id, tepIds } = TaoTu.parse(req.body);
    const nc = new NguCanh({ ht, nguoi });
    const kq = sqlite.transaction(() => {
      if (!id) {
        const moi = nhanTep(nc, 'dien_thoai', [tepIds], m.id)[0] as number;
        nc.ghi('Chụp hóa đơn bằng điện thoại', { loai: 'hoa_don_vao', id: moi, truocSau: `${tepIds.length} trang` });
        return moi;
      }
      const h = cuaMay(m.id, id);
      if (h.trangThai === 'da_luu' || h.trangThai === 'da_bo') throw new LoiNghiepVu('DA_XU_LY', 'Máy tính đã xử lý hóa đơn này rồi. Bấm Chụp hóa đơn khác.');
      const cu = db.select({ id: tepDinhKem.id }).from(tepDinhKem).where(and(eq(tepDinhKem.loai, 'hoa_don_vao'), eq(tepDinhKem.doiTuongId, id))).all().map((x) => x.id);
      const bo = cu.filter((x) => !tepIds.includes(x));
      if (bo.length) db.update(tepDinhKem).set({ loai: null, doiTuongId: null, nhom: null }).where(inArray(tepDinhKem.id, bo)).run();
      ganTep(nc, tepIds.filter((x) => !cu.includes(x)), 'hoa_don_vao', id, 'hoa_don');
      db.update(hoaDonVao).set({ trangThai: 'cho_doc', doc: null, form: null, loi: null }).where(eq(hoaDonVao.id, id)).run();
      return id;
    })();
    docHangCho(ht);
    return { id: kq };
  });
  app.get<{ Params: { id: string } }>('/api/chup/hoa-don/:id', async (req) => {
    const { m } = dienThoai(req, 'hoa_don');
    const h = cuaMay(m.id, Number(req.params.id));
    const d = h.doc;
    const oDau = d ? ([['Tên nhà cung cấp', d.nhaCungCap], ['Mã số thuế', d.maSoThue], ['Ký hiệu', d.kyHieu], ['Số hóa đơn', d.soHoaDon], ['Ngày hóa đơn', d.ngayHoaDon], ['Tổng thanh toán', d.tongThanhToan]] as const) : [];
    const chuaChac: string[] = [...oDau.filter(([, o]) => !o.chac).map(([ten]) => ten), ...(d?.dong ?? []).filter((x) => !x.chac).map((x) => `Dòng ${x.ten}`)];
    return {
      trangThai: h.trangThai, loi: h.loi, luc: h.luc,
      doc: d && { ncc: d.nhaCungCap.giaTri, soHoaDon: d.soHoaDon.giaTri, ngay: d.ngayHoaDon.giaTri, soDong: d.dong.length, tong: d.tongThanhToan.giaTri, chuaChac, thieu: d.thieu.map((t) => THIEU_HOA_DON[t]) },
    };
  });

  // ---------- Kiểm xe
  app.get('/api/chup/kiem-xe', async (req) => {
    dienThoai(req, 'kiem_xe');
    return xeTrongGara(db).map((x) => ({ tiepNhanId: x.tiepNhanId, bienSo: x.bienSo, khach: x.khach, dongXe: x.dongXe, raTam: x.raTam !== null, luc: x.luc, vuong: x.raTam ? null : vuongKhiRa(db, layTiepNhan(db, x.tiepNhanId)) }));
  });
  app.post('/api/chup/kiem-xe', async (req) => {
    const { nguoi } = dienThoai(req, 'kiem_xe');
    const kq = QtKiemXe.safeParse(req.body);
    if (!kq.success) throw new LoiO(loiTheoO(kq.error));
    return sqlite.transaction(() => luuKiemXe(new NguCanh({ ht, nguoi }), kq.data, 'dien_thoai')).immediate();
  });
  app.get<{ Querystring: { bien?: string } }>('/api/chup/doi-bien', async (req) => {
    dienThoai(req, 'kiem_xe');
    const bien = chuanBienSo(String(req.query.bien ?? ''));
    if (!bien) throw new LoiNghiepVu('SAI_BIEN', CAU.bienSo, {}, 422);
    return doiChieuBien(db, bien);
  });
  /** Tra nhanh thông tin xe cũ và danh sách loại xe để tiếp nhận xe ngay khi đang kiểm xe trên điện thoại. */
  app.get<{ Querystring: { bien?: string } }>('/api/chup/tra-bien', async (req) => {
    dienThoai(req, 'kiem_xe');
    const bien = chuanBienSo(String(req.query.bien ?? ''));
    if (!bien) throw new LoiNghiepVu('SAI_BIEN', CAU.bienSo, {}, 422);
    const x = db.select().from(xe).where(eq(xe.bienSo, bien)).get();
    const k = x ? db.select().from(khach).where(eq(khach.id, x.khachId)).get() : undefined;
    const mo = x ? phieuDangMo(db, x.id) : undefined;
    const dongXeDs = db.select().from(dongXe).orderBy(asc(dongXe.ten)).all().map((d) => d.ten);
    return {
      bienSo: bien,
      dangOXuong: mo?.so ?? null,
      xe: x ? { dongXe: x.dongXe, soKm: x.soKm, soKhung: x.soKhung } : null,
      khach: k ? { ten: k.ten, dienThoai: k.dienThoai } : null,
      dongXeDs,
    };
  });
  /** Tiếp nhận xe chưa có trong sổ ngay lúc kiểm xe trên điện thoại. */
  app.post('/api/chup/tiep-nhan', async (req) => {
    const { nguoi } = dienThoai(req, 'kiem_xe');
    const kq = QtTiepNhan.safeParse(req.body);
    if (!kq.success) throw new LoiO(loiTheoO(kq.error));
    return sqlite.transaction(() => {
      const nc = new NguCanh({ ht, nguoi });
      // Điện thoại không có ô mật khẩu 6 số nên xe luôn vào lúc bấm nút.
      const ra = taoTiepNhan(nc, { ...kq.data, luc: null });
      nc.dungNeuLoi();
      return ra;
    }).immediate();
  });
  /** Lần kiểm trước ghi nhầm là đã ra, nay thấy xe vẫn ở bãi. */
  app.post('/api/chup/mo-lai', async (req) => {
    const { nguoi } = dienThoai(req, 'kiem_xe');
    const kq = QtMoLaiPhieu.safeParse(req.body);
    if (!kq.success) throw new LoiO(loiTheoO(kq.error));
    return sqlite.transaction(() => moLaiPhieu(new NguCanh({ ht, nguoi }), kq.data.dongId)).immediate();
  });
  /**
   * Ảnh biển số gửi lên để đọc rồi bỏ, không lưu thành file. Đọc xong thì so luôn với sổ.
   * Biển không có trong gara mà chỉ khác một ký tự với xe đang ở gara thì trả xe đó ở `gan`, để hỏi lại. Đọc nhầm một số là vừa sinh xe vào giả, vừa mất một xe.
   */
  app.post('/api/chup/bien-so', async (req) => {
    const { nguoi } = dienThoai(req, 'kiem_xe');
    const doc = await docBienSo(new NguCanh({ ht, nguoi }), req.body);
    const so = doiChieuBien(db, doc.bienSo);
    return { ...doc, ...so, gan: so.trongSo ? null : (bienGanGiong(doc.bienSo, xeTrongGara(db).map((x) => ({ bienSo: x.bienSo, khach: x.khach }))) ?? doc.gan) };
  });
}

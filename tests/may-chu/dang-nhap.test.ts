import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { dsViec, dsXem } from '../../apps/server/src/khung/viec.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

let m: MayThu;
beforeEach(async () => void (m = await taoThu()));
afterEach(() => m.dong());

const maTrongThu = () => /\b(\d{6})\b/.exec(m.thu.at(-1)?.noiDung ?? '')?.[1] as string;
const dangNhap = (tenDangNhap: string, matKhau: string) => m.tho('POST', '/dang-nhap', { tenDangNhap, matKhau });

describe('đăng nhập', () => {
  it('sai 5 lần thì khóa 5 phút, đúng mật khẩu cũng chưa vào được', async () => {
    for (const con of [4, 3, 2, 1]) {
      const r = await dangNhap('hoakt', 'sai-mat-khau');
      expect(r.ma).toBe(422);
      expect(r.nd.loi).toEqual({ matKhau: `Sai tên hoặc mật khẩu. Còn ${con} lần thử.` });
    }
    await dangNhap('hoakt', 'sai-mat-khau');
    expect((await dangNhap('hoakt', MAT_KHAU.ke_toan)).ma).toBe(429);
    m.troi(4 * 60_000 + 59_000);
    expect((await dangNhap('hoakt', MAT_KHAU.ke_toan)).ma).toBe(429);
    m.troi(1000);
    expect((await dangNhap('hoakt', MAT_KHAU.ke_toan)).ma).toBe(200);
    expect(m.nhatKy().map((d) => d.viec)).toContain('Đăng nhập sai 5 lần');
  });

  it('đăng nhập đúng thì đếm lại từ đầu, tên không có thật cũng báo như sai mật khẩu', async () => {
    await dangNhap('hoakt', 'sai');
    await dangNhap('hoakt', MAT_KHAU.ke_toan);
    expect((await dangNhap('hoakt', 'sai')).nd.loi.matKhau).toContain('Còn 4 lần');
    expect((await dangNhap('khongco', 'sai')).nd.loi.matKhau).toBe('Sai tên hoặc mật khẩu. Còn 4 lần thử.');
    expect((await dangNhap('hoa ke toan', 'x')).nd.loi.tenDangNhap).toBe('Tên không có khoảng trắng. Ví dụ: hoakt');
  });

  it('chưa đăng nhập thì mọi đường đều bị từ chối', async () => {
    for (const v of dsViec()) expect((await m.tho('POST', v.duong, { dl: {} })).ma, v.duong).toBe(401);
    for (const x of dsXem()) expect((await m.tho('GET', x.duong)).ma, x.duong).toBe(401);
    expect((await m.tho('POST', '/tep', {})).ma).toBe(401);
    expect((await m.tho('GET', '/tep/1')).ma).toBe(401);
  });

  it('để 7 ngày không dùng thì phải đăng nhập lại', async () => {
    m.troi(6 * 86_400_000);
    await m.xem('ke_toan', '/cai-dat');
    m.troi(8 * 86_400_000);
    expect((await m.tho('GET', '/cai-dat', undefined, m.cookie.ke_toan)).ma).toBe(401);
  });

  it('không lưu mật khẩu gốc và mã phiên gốc trong cơ sở dữ liệu', () => {
    const moi = JSON.stringify([m.sqlite.prepare('SELECT * FROM nguoi_dung').all(), m.sqlite.prepare('SELECT * FROM phien').all()]);
    expect(moi).not.toContain(MAT_KHAU.chu_gara);
    expect(moi).not.toContain((m.cookie.chu_gara as string).split('=')[1]);
    expect(moi).toContain('scrypt$');
  });
});

describe('tạo tài khoản', () => {
  it('đã có chủ gara thì không tạo lại bằng màn cài đặt lần đầu được', async () => {
    const r = await m.tho('POST', '/cai-dat-lan-dau', { ten: 'Kẻ lạ', tenDangNhap: 'kela', gmail: 'x@example.com', matKhau: '12345678', nhapLai: '12345678' });
    expect(r.ma).toBe(409);
  });

  it('máy khác trong mạng không tạo được tài khoản chủ gara đầu tiên', async () => {
    const r = await m.app.inject({ method: 'POST', url: '/api/cai-dat-lan-dau', remoteAddress: '192.168.1.20', payload: {} });
    expect(r.statusCode).toBe(403);
  });

  it('nhập sai thì báo đúng câu ở từng ô', async () => {
    const r = await m.goi('chu_gara', '/nguoi-dung/tao', { ten: '', vaiTro: null, tenDangNhap: 'Kế Toán', gmail: 'hoa.gmail.com', matKhau: '1234', nhapLai: '12345' });
    expect(r.nd.loi).toEqual({
      ten: 'Chọn người dùng',
      vaiTro: 'Chọn vai trò',
      tenDangNhap: 'Không dùng dấu và khoảng trắng',
      gmail: 'Thiếu dấu @. Ví dụ: ten@gmail.com',
      matKhau: 'Cần ít nhất 8 ký tự',
      nhapLai: 'Chưa giống mật khẩu ở trên',
    });
  });

  it('chỉ có một chủ gara và một kế toán cùng dùng', async () => {
    const them = { ten: 'Người mới', vaiTro: 'ke_toan', tenDangNhap: 'moi', gmail: 'moi@example.com', matKhau: '12345678', nhapLai: '12345678' };
    expect((await m.goi('chu_gara', '/nguoi-dung/tao', them)).nd.loi.vaiTro).toContain('Đã có tài khoản kế toán của Nguyễn Thị Hoa');
    const hoa = (await m.xem('chu_gara', '/nguoi-dung')).find((n: { tenDangNhap: string }) => n.tenDangNhap === 'hoakt');
    await m.lam('chu_gara', '/nguoi-dung/sua', { ...hoa, hoatDong: false });
    expect((await m.tho('GET', '/cai-dat', undefined, m.cookie.ke_toan)).ma).toBe(401);
    await m.lam('chu_gara', '/nguoi-dung/tao', them);
  });
});

describe('đổi mật khẩu', () => {
  it('các máy khác phải đăng nhập lại, máy đang dùng thì không', async () => {
    const mayKhac = (await dangNhap('hoakt', MAT_KHAU.ke_toan)).cookie;
    await m.lam('ke_toan', '/doi-mat-khau', { hienTai: MAT_KHAU.ke_toan, matKhau: 'mat-khau-moi', nhapLai: 'mat-khau-moi' });
    expect((await m.tho('GET', '/cai-dat', undefined, mayKhac)).ma).toBe(401);
    expect((await m.tho('GET', '/cai-dat', undefined, m.cookie.ke_toan)).ma).toBe(200);
    expect((await dangNhap('hoakt', 'mat-khau-moi')).ma).toBe(200);
  });

  it('báo đúng câu khi nhập sai', async () => {
    expect((await m.goi('ke_toan', '/doi-mat-khau', { hienTai: 'khong-dung', matKhau: '1234', nhapLai: '12345' })).nd.loi).toEqual({ matKhau: 'Cần ít nhất 8 ký tự', nhapLai: 'Chưa giống ô bên cạnh' });
    expect((await m.goi('ke_toan', '/doi-mat-khau', { hienTai: 'khong-dung', matKhau: 'mat-khau-moi', nhapLai: 'mat-khau-moi' })).nd.loi).toEqual({ hienTai: 'Mật khẩu hiện tại không đúng' });
    expect((await m.goi('ke_toan', '/doi-mat-khau', { hienTai: 'x', matKhau: 'mat-khau-moi', nhapLai: 'khac' })).nd.loi).toEqual({ nhapLai: 'Chưa giống ô bên cạnh' });
  });
});

describe('quên mật khẩu', () => {
  const datLai = (ma: string, matKhau = 'mat-khau-moi') => m.tho('POST', '/quen-mat-khau/dat-lai', { tenDangNhap: 'hoakt', ma, matKhau, nhapLai: matKhau });
  const guiMa = () => m.tho('POST', '/quen-mat-khau/gui-ma', { tenDangNhap: 'hoakt' });

  it('gửi mã 6 số về Gmail đã đăng ký, đúng mã thì đổi được mật khẩu', async () => {
    const r = await guiMa();
    expect(r.nd).toEqual({ gmail: 'hoa•••@example.com', gio: '17:15' });
    expect(m.thu.at(-1)?.den).toBe('hoa.ke.toan@example.com');
    expect((await datLai(maTrongThu())).ma).toBe(200);
    expect((await dangNhap('hoakt', 'mat-khau-moi')).ma).toBe(200);
    expect((await m.tho('GET', '/cai-dat', undefined, m.cookie.ke_toan)).ma).toBe(401);
  });

  it('mã Gmail dùng lần hai thì báo sai', async () => {
    await guiMa();
    const ma = maTrongThu();
    await datLai(ma);
    const r = await datLai(ma, 'mat-khau-khac');
    expect(r.ma).toBe(422);
    expect(r.nd.loi.ma).toBe('Mã không đúng hoặc đã hết hạn. Bấm Gửi lại mã.');
    expect((await dangNhap('hoakt', 'mat-khau-khac')).ma).toBe(422);
  });

  it('mã quá 10 phút thì báo sai', async () => {
    await guiMa();
    m.troi(10 * 60_000);
    expect((await datLai(maTrongThu())).ma).toBe(422);
  });

  it('nhập sai 5 lần thì mã đúng cũng hết dùng được, phải gửi lại mã', async () => {
    await guiMa();
    const ma = maTrongThu();
    const sai = ma === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) expect((await datLai(sai)).ma).toBe(422);
    expect((await datLai(ma)).ma).toBe(422);
    await guiMa();
    expect((await datLai(maTrongThu())).ma).toBe(200);
  });

  it('mã mới làm mã cũ hết dùng được, bấm gửi liên tục thì không gửi thêm thư', async () => {
    await guiMa();
    const maCu = maTrongThu();
    await guiMa();
    expect(m.thu).toHaveLength(1);
    m.troi(61_000);
    await guiMa();
    expect(m.thu).toHaveLength(2);
    if (maCu !== maTrongThu()) expect((await datLai(maCu)).ma).toBe(422);
    expect((await datLai(maTrongThu())).ma).toBe(200);
  });

  it('mã không nằm trong cơ sở dữ liệu ở dạng đọc được, thư không được thì báo rõ', async () => {
    await guiMa();
    expect(JSON.stringify(m.sqlite.prepare('SELECT * FROM ma_xac_nhan').all())).not.toContain(maTrongThu());
    m.sqlite.prepare(`UPDATE nguoi_dung SET gmail = NULL WHERE ten_dang_nhap = 'hoakt'`).run();
    m.troi(61_000);
    expect((await guiMa()).nd.loi.gmail).toBe('Tài khoản chưa đăng ký Gmail. Thêm ở Cài đặt, mục Người dùng.');
  });
});

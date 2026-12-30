import { CAU_SO_DU } from '@garapro/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baoCaoLaiLo, baoCaoThuChi } from '../../apps/server/src/nghiepVu/baoCao.ts';
import { soDuQuy } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

let m: MayThu;
let quyId: number;
beforeAll(async () => {
  m = await taoThu();
  quyId = (await m.lam('chu_gara', '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 10_000_000, tuNgay: '2026-12-01' })).id;
});
afterAll(() => m.dong());

describe('sửa số dư quỹ bằng mật khẩu 6 số', () => {
  it('chưa đặt mật khẩu 6 số thì không sửa được; kế toán không đặt được mật khẩu 6 số', async () => {
    expect(await m.xem('chu_gara', '/quy/mat-khau-so-du')).toEqual({ daDat: false, luc: null });

    const chuaDat = await m.goi('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 12_000_000, lyDo: 'Khớp tiền mặt thực tế', matKhau: '123456' });
    expect(chuaDat.ma).toBe(422);
    expect(chuaDat.nd.loi.matKhau).toBe(CAU_SO_DU.chuaDat);
    expect(soDuQuy(m.db, quyId)).toBe(10_000_000);

    // Kế toán gọi thẳng API đặt mật khẩu 6 số bị từ chối.
    expect((await m.goi('ke_toan', '/cai-dat/mat-khau-so-du', { matKhauMoi: '246810', nhapLai: '246810' })).ma).toBe(403);

    // Mật khẩu không đúng 6 chữ số bị chặn.
    for (const sai of ['12345', '1234567', '12a456', '']) {
      const r = await m.goi('chu_gara', '/cai-dat/mat-khau-so-du', { matKhauMoi: sai, nhapLai: sai });
      expect(r.ma, sai).toBe(422);
      expect(r.nd.loi.matKhauMoi, sai).toBe(CAU_SO_DU.dinhDang);
    }
  });

  it('đặt mật khẩu 6 số, sửa số dư tăng giảm đúng sổ, không đổi lãi lỗ, không lộ mật khẩu trong nhật ký hay API', async () => {
    await m.lam('chu_gara', '/cai-dat/mat-khau-so-du', { matKhauMoi: '246810', nhapLai: '246810' });
    const tt = await m.xem('ke_toan', '/quy/mat-khau-so-du');
    expect(tt.daDat).toBe(true);
    expect(JSON.stringify(tt)).not.toContain('246810');

    // Sai mật khẩu 6 số thì chặn và số dư không đổi.
    const sai = await m.goi('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 12_500_000, lyDo: 'Kiểm két bổ sung', matKhau: '999999' });
    expect(sai.ma).toBe(422);
    expect(sai.nd.loi.matKhau).toBe(CAU_SO_DU.saiMatKhau);
    expect(soDuQuy(m.db, quyId)).toBe(10_000_000);

    // Số dư mới bằng số cũ thì báo lỗi.
    const bang = await m.goi('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 10_000_000, lyDo: 'Thử không đổi số dư', matKhau: '246810' });
    expect(bang.ma).toBe(422);
    expect(bang.nd.loi.soDuMoi).toBe(CAU_SO_DU.khongDoi);

    // Số dư âm bị chặn.
    const am = await m.goi('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: -500_000, lyDo: 'Thử số âm', matKhau: '246810' });
    expect(am.ma).toBe(422);

    // Sửa tăng: 10.000.000 -> 12.500.000, báo cáo lãi lỗ không đổi, báo cáo thu chi vẫn khớp.
    const laiTruoc = baoCaoLaiLo(m.db, '2026-12');
    const tang = await m.lam('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 12_500_000, lyDo: 'Điều chỉnh khớp két sáng nay', matKhau: '246810' });
    expect(tang).toMatchObject({ id: quyId, soDuCu: 10_000_000, soDuMoi: 12_500_000, chenh: 2_500_000 });
    expect(soDuQuy(m.db, quyId)).toBe(12_500_000);
    expect(baoCaoLaiLo(m.db, '2026-12').laiRong).toBe(laiTruoc.laiRong);
    expect(baoCaoThuChi(m.db, '2026-12', quyId)).toMatchObject({ cuoiKy: 12_500_000, khop: true });

    // Sửa giảm bằng tài khoản kế toán có đúng mật khẩu 6 số: 12.500.000 -> 9.000.000.
    const giam = await m.lam('ke_toan', '/quy/sua-so-du', { id: quyId, soDuMoi: 9_000_000, lyDo: 'Khớp tiền thực tế cuối ca', matKhau: '246810' });
    expect(giam).toMatchObject({ soDuCu: 12_500_000, soDuMoi: 9_000_000, chenh: -3_500_000 });
    expect(soDuQuy(m.db, quyId)).toBe(9_000_000);
    expect(baoCaoThuChi(m.db, '2026-12', quyId)).toMatchObject({ cuoiKy: 9_000_000, khop: true });

    // Không bao giờ ghi mật khẩu 6 số vào nhật ký.
    const nk = JSON.stringify(m.nhatKy());
    expect(nk).toContain('Sửa số dư quỹ');
    expect(nk).not.toContain('246810');
  });

  it('đổi mật khẩu 6 số bằng mật khẩu cũ hoặc bằng mật khẩu đăng nhập chủ gara, và nhập sai 5 lần bị khóa 5 phút', async () => {
    // Đổi bằng mật khẩu cũ sai bị chặn.
    expect((await m.goi('chu_gara', '/cai-dat/mat-khau-so-du', { matKhauCu: '111111', matKhauMoi: '654321', nhapLai: '654321' })).nd.loi.matKhauCu).toBe(CAU_SO_DU.saiMatKhauCu);

    // Đổi bằng mật khẩu đăng nhập chủ gara (khi quên PIN 6 số).
    await m.lam('chu_gara', '/cai-dat/mat-khau-so-du', { matKhauDangNhap: MAT_KHAU.chu_gara, matKhauMoi: '654321', nhapLai: '654321' });
    expect((await m.goi('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 9_500_000, lyDo: 'Thử PIN cũ sau khi đổi', matKhau: '246810' })).nd.loi.matKhau).toBe(CAU_SO_DU.saiMatKhau);
    await m.lam('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 9_500_000, lyDo: 'Thử PIN mới sau khi đổi', matKhau: '654321' });
    expect(soDuQuy(m.db, quyId)).toBe(9_500_000);

    // Đổi tiếp bằng mật khẩu 6 số cũ.
    await m.lam('chu_gara', '/cai-dat/mat-khau-so-du', { matKhauCu: '654321', matKhauMoi: '135790', nhapLai: '135790' });
    await m.lam('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 9_600_000, lyDo: 'Dùng PIN mới lần hai', matKhau: '135790' });
    expect(soDuQuy(m.db, quyId)).toBe(9_600_000);

    // Nhập sai 5 lần liên tiếp thì bị khóa 5 phút.
    for (let i = 0; i < 5; i++) {
      const r = await m.goi('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 8_000_000, lyDo: 'Thử sai mật khẩu', matKhau: '000000' });
      expect(r.nd.loi.matKhau).toBe(CAU_SO_DU.saiMatKhau);
    }
    // Lần kế tiếp dù nhập đúng mật khẩu cũng vẫn bị khóa 5 phút.
    const biKhoa = await m.goi('chu_gara', '/quy/sua-so-du', { id: quyId, soDuMoi: 8_000_000, lyDo: 'Thử đúng lúc đang khóa', matKhau: '135790' });
    expect(biKhoa.nd.loi.matKhau).toContain('5 phút');
    expect(soDuQuy(m.db, quyId)).toBe(9_600_000);
  });
});

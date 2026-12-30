import { choSoLe, DON_VI_MAC_DINH } from '@garapro/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type MayThu, taoThu } from './thu.ts';

let m: MayThu;
beforeAll(async () => void (m = await taoThu()));
afterAll(() => m.dong());

describe('cài đặt đơn vị tính', () => {
  it('mặc định đủ danh sách đơn vị, thêm mới, sửa, xóa và chặn trùng tên', async () => {
    const dau = await m.xem('chu_gara', '/cai-dat/don-vi');
    expect(dau).toHaveLength(DON_VI_MAC_DINH.length);
    expect((await m.xem('chu_gara', '/danh-muc')).donVi).toHaveLength(DON_VI_MAC_DINH.length);

    await m.lam('chu_gara', '/cai-dat/don-vi/luu', { ten: 'Tuýp', choSoLe: false, dungCho: 'hang' });
    const sau = await m.xem('chu_gara', '/cai-dat/don-vi');
    expect(sau.find((d: { ten: string }) => d.ten === 'Tuýp')).toMatchObject({ ten: 'Tuýp', choSoLe: false, dungCho: 'hang', soLanDung: 0 });

    // Trùng tên không phân biệt hoa thường hay dấu thì bị chặn.
    const trung = await m.goi('chu_gara', '/cai-dat/don-vi/luu', { ten: 'tuyp', choSoLe: true, dungCho: 'ca_hai' });
    expect(trung.ma).toBe(422);
    expect(trung.nd.loi.ten).toContain('Tuýp');

    // Sửa đổi tên và quy tắc số lẻ khi chưa có mặt hàng nào dùng.
    await m.lam('chu_gara', '/cai-dat/don-vi/luu', { tenCu: 'Tuýp', ten: 'Tuýp lớn', choSoLe: true, dungCho: 'ca_hai' });
    expect((await m.xem('chu_gara', '/cai-dat/don-vi')).find((d: { ten: string }) => d.ten === 'Tuýp lớn')).toMatchObject({ choSoLe: true, dungCho: 'ca_hai' });

    // Xóa đơn vị chưa dùng được.
    await m.lam('chu_gara', '/cai-dat/don-vi/xoa', { ten: 'Tuýp lớn' });
    expect((await m.xem('chu_gara', '/cai-dat/don-vi')).some((d: { ten: string }) => d.ten === 'Tuýp lớn')).toBe(false);
  });

  it('đơn vị đã có mặt hàng dùng thì không xóa và không đổi tên, nhưng vẫn sửa được cho nhập số lẻ', async () => {
    await m.lam('chu_gara', '/cai-dat/don-vi/luu', { ten: 'Bình', choSoLe: false, dungCho: 'hang' });
    const hang = await m.lam('ke_toan', '/mat-hang/luu', { ma: 'PT-88', ten: 'Bình xịt chống gỉ', kho: 'phu_tung', dvt: 'Bình', giaVon: 90_000, giaBan: 140_000 });
    expect(hang.id).toBeGreaterThan(0);

    // Tồn đầu với số lẻ cho đơn vị mới "Bình" (số tròn) bị chặn ngay ở máy chủ.
    const le = await m.goi('ke_toan', '/kho/ton-dau', { dong: [{ ma: 'PT-89', ten: 'Bình xịt tẩy keo', kho: 'phu_tung', dvt: 'Bình', soLuong: 1500, giaVon: 50_000 }] });
    expect(le.ma).toBe(422);
    expect(le.nd.loi['dong.0.soLuong']).toBe('Cái, bộ, hộp là số tròn');

    // Đã dùng thì không xóa và không đổi tên.
    const xoa = await m.goi('chu_gara', '/cai-dat/don-vi/xoa', { ten: 'Bình' });
    expect(xoa.ma).toBe(409);
    expect(xoa.nd.ma).toBe('DANG_DUNG');
    const doiTen = await m.goi('chu_gara', '/cai-dat/don-vi/luu', { tenCu: 'Bình', ten: 'Bình xịt', choSoLe: false, dungCho: 'hang' });
    expect(doiTen.ma).toBe(422);
    expect(doiTen.nd.loi.ten).toContain('không đổi tên được');

    // Sửa sang cho nhập số lẻ thì nhập 1,5 bình được ngay.
    await m.lam('chu_gara', '/cai-dat/don-vi/luu', { tenCu: 'Bình', ten: 'Bình', choSoLe: true, dungCho: 'hang' });
    const ds = (await m.xem('chu_gara', '/danh-muc')).donVi;
    expect(choSoLe('Bình', ds)).toBe(true);
    await m.lam('ke_toan', '/kho/ton-dau', { dong: [{ ma: 'PT-89', ten: 'Bình xịt tẩy keo', kho: 'phu_tung', dvt: 'Bình', soLuong: 1500, giaVon: 50_000 }] });
  });
});

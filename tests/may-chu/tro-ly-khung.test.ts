import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NguCanh } from '../../apps/server/src/khung/nguCanh.ts';
import { CONG_CU } from '../../apps/server/src/nghiepVu/troLy.ts';
import { HAM_CO_KHUNG, khungSoLieu } from '../../apps/web/src/man/troLy/khungSoLieu.ts';
import { gonDeLuu, nguCanhCuaDuong, tenTuCau, type Tin, tinGui } from '../../apps/web/src/man/troLy/kieu.ts';
import { type Ban, taoBan } from './ban.ts';

let m: Ban;
beforeAll(async () => void (m = await taoBan('2026-12-31T17:15:00+07:00')));
afterAll(() => m.t.dong());

describe('khung số liệu của trợ lý khớp với mọi công cụ ở máy chủ', () => {
  it('mọi hàm tra sổ của máy chủ đều có khung vẽ riêng, không thừa không thiếu', () => {
    expect([...HAM_CO_KHUNG].toSorted()).toEqual(CONG_CU.map((c) => c.ten).toSorted());
  });

  it('chạy thử kết quả thật của từng hàm qua khungSoLieu, không lỗi và ra đúng dạng', () => {
    const nc = new NguCanh({ ht: m.t.ht, nguoi: { id: 1, ten: 'Chủ gara', vaiTro: 'chu_gara' } });
    const thamSo: Record<string, Record<string, unknown>> = {
      doanh_thu: { tu: '2026-12-01', den: '2026-12-31' },
      don_ban: { tu: '2026-12-01', den: '2026-12-31' },
      thu_chi: { tu: '2026-12-01', den: '2026-12-31' },
      cham_cong: { thang: '2026-12' },
      bang_luong: { thang: '2026-12' },
      lai_lo: { thang: '2026-12' },
      bao_cao_thu_chi: { thang: '2026-12' },
      bao_gia: { thang: '2026-12' },
      tim_xe_khach: { tim: '89C' },
      lich_su_kho: { tim: 'PT' },
    };
    for (const c of CONG_CU) {
      const kq = c.lam(nc, c.dang.parse(thamSo[c.ten] ?? {}));
      const ds = khungSoLieu({ ten: c.ten, kq });
      expect(ds.length, c.ten).toBeGreaterThan(0);
      for (const k of ds) {
        expect(k.ten.length, c.ten).toBeGreaterThan(0);
        expect(Array.isArray(k.so), c.ten).toBe(true);
        expect(Array.isArray(k.bang), c.ten).toBe(true);
      }
    }
    expect(khungSoLieu({ ten: 'ham_la', kq: {} })).toEqual([]);
    expect(khungSoLieu({ ten: 'so_quy', kq: null })).toEqual([]);
  });
});

describe('hàm xử lý hội thoại trợ lý', () => {
  it('tinGui bỏ câu lỗi, câu chưa có trả lời, câu bị đánh dấu chưa đúng và chỉ giữ tối đa 20 tin', () => {
    const tin: Tin[] = [
      { vai: 'nguoi', chu: 'Câu 1', luc: 1, cheDo: 'tong_hop' },
      { vai: 'tro_ly', chu: 'Lỗi mạng', luc: 2, cheDo: 'tong_hop', loi: true },
      { vai: 'nguoi', chu: 'Câu 2', luc: 3, cheDo: 'tong_hop' },
      { vai: 'tro_ly', chu: 'Đáp án sai', luc: 4, cheDo: 'tong_hop', danhGia: 'sai' },
      { vai: 'nguoi', chu: 'Câu 3', luc: 5, cheDo: 'tong_hop', tep: [{ id: 7, ten: 'a.jpg', kieu: 'image/jpeg' }] },
      { vai: 'tro_ly', chu: 'Đáp án đúng', luc: 6, cheDo: 'tong_hop', danhGia: 'dung' },
      { vai: 'nguoi', chu: 'Câu bỏ dở', luc: 7, cheDo: 'tong_hop' },
      { vai: 'nguoi', chu: 'Câu cuối', luc: 8, cheDo: 'tong_hop' },
    ];
    expect(tinGui(tin)).toEqual([
      { vai: 'nguoi', chu: 'Câu 3', tepIds: [7] },
      { vai: 'tro_ly', chu: 'Đáp án đúng' },
      { vai: 'nguoi', chu: 'Câu cuối' },
    ]);
    expect(tinGui(tin.slice(0, 6))).toEqual([]);
    const dai: Tin[] = Array.from({ length: 15 }, (_, i) => [
      { vai: 'nguoi' as const, chu: `Hỏi ${i}`, luc: i * 2 + 1, cheDo: 'tong_hop' as const },
      { vai: 'tro_ly' as const, chu: `Đáp ${i}`, luc: i * 2 + 2, cheDo: 'tong_hop' as const },
    ]).flat();
    dai.push({ vai: 'nguoi', chu: 'Cuối', luc: 99, cheDo: 'tong_hop' });
    const gui = tinGui(dai);
    expect(gui).toHaveLength(19);
    expect(gui[0]?.chu).toBe('Hỏi 6');
    expect(gui.at(-1)?.chu).toBe('Cuối');
  });

  it('tenTuCau gom khoảng trắng và cắt gọn ở ranh giới từ', () => {
    expect(tenTuCau('   ')).toBe('Cuộc trò chuyện mới');
    expect(tenTuCau('  Ai   còn nợ?  ')).toBe('Ai còn nợ?');
    const dai = tenTuCau('Cho tôi xem danh sách tất cả khách hàng và bảo hiểm còn nợ quá hạn trong quý bốn năm nay');
    expect(dai.length).toBeLessThanOrEqual(61);
    expect(dai.endsWith('…')).toBe(true);
  });

  it('gonDeLuu bỏ bớt bảng số liệu từ câu cũ nhất khi cuộc quá lớn nhưng giữ nguyên chữ', () => {
    const bangLon = [{ ten: 'ton_kho', nguon: { ten: 'Kho', duong: '/kho' }, kq: { dong: 'x'.repeat(400) } }];
    const tin: Tin[] = [
      { vai: 'nguoi', chu: 'Cũ', luc: 1, cheDo: 'kho' },
      { vai: 'tro_ly', chu: 'Chữ cũ vẫn còn', luc: 2, cheDo: 'kho', duLieu: bangLon },
      { vai: 'nguoi', chu: 'Mới', luc: 3, cheDo: 'kho' },
      { vai: 'tro_ly', chu: 'Chữ mới vẫn còn', luc: 4, cheDo: 'kho', duLieu: bangLon },
    ];
    const gon = gonDeLuu(tin, JSON.stringify(tin).length - 100);
    expect((gon[1] as Extract<Tin, { vai: 'tro_ly' }>).duLieu).toEqual([]);
    expect((gon[1] as Extract<Tin, { vai: 'tro_ly' }>).chu).toBe('Chữ cũ vẫn còn');
    expect((gon[3] as Extract<Tin, { vai: 'tro_ly' }>).duLieu).toEqual(bangLon);
  });

  it('nguCanhCuaDuong chỉ nhận đúng các màn chi tiết khách, xe, báo giá, đơn bán', () => {
    expect(nguCanhCuaDuong('/khach-xe/xe/12')).toEqual({ loai: 'xe', id: 12 });
    expect(nguCanhCuaDuong('/cong-no/khach/5')).toEqual({ loai: 'khach', id: 5 });
    expect(nguCanhCuaDuong('/bao-gia/88')).toEqual({ loai: 'bao_gia', id: 88 });
    expect(nguCanhCuaDuong('/ban-hang/41')).toEqual({ loai: 'don_ban', id: 41 });
    expect(nguCanhCuaDuong('/bao-gia/lap')).toBeNull();
    expect(nguCanhCuaDuong('/tro-ly')).toBeNull();
  });
});

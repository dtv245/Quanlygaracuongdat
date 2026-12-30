import { expect, it } from 'vitest';
import { type DoanChu, QtHoiTroLy, tachVanBan } from './troLy.ts';

const chu = (d: DoanChu[]) => d.map((x) => (x.kieu ? `<${x.kieu}>${x.chu}</>` : x.chu)).join('');

it('tách tiêu đề, gạch đầu dòng, đánh số, chữ đậm, chữ mã', () => {
  const [a, b, c, d] = tachVanBan('## Có thể do\nMá phanh **mòn** hoặc `ABS`\n- Đo má\n- Xem **đĩa**\n\n1. Kích xe\n2) Tháo bánh');
  expect(a).toEqual({ loai: 'tieu_de', chu: [{ chu: 'Có thể do' }] });
  expect(b?.loai === 'doan' && chu(b.chu)).toBe('Má phanh <dam>mòn</> hoặc <ma>ABS</>');
  expect(c?.loai === 'ds' && [c.so, c.muc.map(chu)]).toEqual([false, ['Đo má', 'Xem <dam>đĩa</>']]);
  expect(d?.loai === 'ds' && [d.so, d.muc.map(chu)]).toEqual([true, ['Kích xe', 'Tháo bánh']]);
});

it('bảng thiếu ô thì để trống, dấu gạch đứng trong câu thường không thành bảng', () => {
  const [b] = tachVanBan('| Món | Còn |\n|---|---:|\n| Cản | 3 |\n| Đèn |');
  expect(b?.loai === 'bang' && [b.dau.map(chu), b.dong.map((d) => d.map(chu))]).toEqual([['Món', 'Còn'], [['Cản', '3'], ['Đèn', '']]]);
  expect(tachVanBan('Vios | Morning')).toEqual([{ loai: 'doan', chu: [{ chu: 'Vios | Morning' }] }]);
});

it('mã HTML và đường dẫn AI viết ra chỉ là chữ, không thành thẻ hay liên kết', () => {
  expect(tachVanBan('<img src=x onerror=alert(1)> [bấm đây](http://xau.example)')).toEqual([{ loai: 'doan', chu: [{ chu: '<img src=x onerror=alert(1)> bấm đây' }] }]);
  expect(tachVanBan('![](http://xau.example/a.png)')).toEqual([{ loai: 'doan', chu: [{ chu: 'http://xau.example/a.png' }] }]);
});

it('khối mã không đóng, dấu sao lẻ, chữ rỗng đều không hỏng', () => {
  expect(tachVanBan('```\na | b\n**c**')).toEqual([{ loai: 'ma', chu: 'a | b\n**c**' }]);
  expect(tachVanBan('2 ** 3')).toEqual([{ loai: 'doan', chu: [{ chu: '2 ** 3' }] }]);
  expect(tachVanBan(' \n\n')).toEqual([]);
});

it('yêu cầu kiểu cũ vẫn dùng được, giá trị thêm vào phải đúng khuôn', () => {
  expect(QtHoiTroLy.parse({ tin: [{ vai: 'nguoi', chu: 'Xin chào' }], man: '/kho' })).toEqual({ tin: [{ vai: 'nguoi', chu: 'Xin chào' }], cheDo: 'tong_hop', lamLai: false });
  for (const sai of [{ ma: '../../x' }, { nguCanh: { loai: 'nhan_vien', id: 1 } }, { nguCanh: { loai: 'xe', id: 0 } }, { cheDo: 'admin' }]) expect(QtHoiTroLy.safeParse({ tin: [{ vai: 'nguoi', chu: 'x' }], ...sai }).success).toBe(false);
});

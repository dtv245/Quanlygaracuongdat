import { dinhDangSoLuong, dinhDangTien } from '@garapro/core';
import { ToolOutlined } from '@ant-design/icons';
import { Button, Flex, Tag, Typography } from 'antd';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { Cau } from '../../chung/hienThi.tsx';
import { hoi } from '../../chung/api.ts';
import { giaTruoc, useGiaTruoc } from '../baoGia/chung.tsx';
import type { GoiYAi } from './kieu.ts';

/** Hạng mục AI chọn trong danh mục. Giá lấy theo lần báo gần nhất của gara, AI không đặt giá. Chưa lưu gì cho tới khi người dùng lưu ở màn báo giá. */
export function GoiYHangMuc({ g, bienSo, mo }: { g: GoiYAi; bienSo: string | null | undefined; mo: (duong: string, state: unknown) => void }) {
  const { data: dm } = useDanhMuc();
  const gia = useGiaTruoc();
  if (!dm) return null;
  const dong = g.hangMuc.flatMap((x) => {
    const c = x.loai === 'cong' ? dm.congTho.find((y) => y.id === x.id) : undefined;
    const m = x.loai === 'hang' ? dm.matHang.find((y) => y.id === x.id) : undefined;
    const ten = c?.ten ?? m?.ten;
    return ten ? [{ ...x, ten, dvt: m?.dvt ?? 'Lần', gia: giaTruoc(dm, gia, { congThoId: c?.id ?? null, matHangId: m?.id ?? null }) }] : [];
  });
  return (
    <section className="tl-the" aria-label="Gợi ý hạng mục báo giá">
      <Flex justify="space-between" align="center" gap={8} wrap>
        <Flex gap={8} align="center"><span className="tl-hinh"><ToolOutlined /></span><Typography.Text strong>Gợi ý hạng mục báo giá</Typography.Text></Flex>
        <Tag color="gold" style={{ margin: 0 }}>Chưa lưu báo giá</Tag>
      </Flex>
      {dong.length > 0 && (
        <div className="tl-cuon-ngang">
          <table>
            <thead><tr><th>Hạng mục</th><th>Vì sao</th><th className="phai">Số lượng</th><th className="phai">Đơn giá</th></tr></thead>
            <tbody>{dong.map((d) => <tr key={`${d.loai}${d.id}`}><td>{d.ten}</td><td style={{ whiteSpace: 'normal', minWidth: 140 }}>{d.viSao}</td><td className="phai">{dinhDangSoLuong(d.soLuong)} {d.dvt.toLowerCase()}</td><td className="phai dam">{d.gia ? dinhDangTien(d.gia) : 'Chưa có giá'}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      {g.canThem.length > 0 && <Typography.Text>Có thể cần thêm, chưa có trong danh mục: {g.canThem.join(', ')}.</Typography.Text>}
      {g.luuY && <Cau k="canhBao">{g.luuY}</Cau>}
      {dong.length > 0 && <Button type="primary" style={{ alignSelf: 'flex-start' }} onClick={() => mo(hoi('/bao-gia/lap', { bien: bienSo }), { hangMuc: g.hangMuc })}>Đưa vào báo giá mới</Button>}
    </section>
  );
}

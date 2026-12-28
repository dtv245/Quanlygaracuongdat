import { dinhDangNgay, dinhDangSoLuong, dinhDangTien, type Kho, TEN_KHO } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Button, Drawer, Flex, Typography } from 'antd';
import { Link, useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import type { MatHang } from '../../chung/danhMuc.ts';
import { Bang, Luoi, MAU } from '../../chung/hienThi.tsx';

export type DongThe = { ngay: string; ctLoai: string; ctId: number; gocId: number; so: string; loai: string; dienGiai: string; nhap: number; xuat: number; soLuong: number; ton: number };
export type TheKhoDl = {
  matHang: Pick<MatHang, 'id' | 'ma' | 'ten' | 'kho' | 'dvt' | 'giaVon' | 'giaBan' | 'tonToiThieu' | 'viTri' | 'hoatDong'>; ton: number; tonKho: Record<Kho, number>; giu: number; giaSapDoi: { gia: number; tuNgay: string } | null; dong: DongThe[];
};
export const useTheKho = (id: number | string | null) => useQuery({ queryKey: ['the-kho', String(id)], queryFn: () => lay<TheKhoDl>(`/kho/the?id=${id}`), enabled: id !== null });

/** Mã chứng từ mở được phiếu gốc thì là đường dẫn. */
export function duongPhieu(loai: string, id: number): string | null {
  if (loai === 'phieu_mua' || loai === 'tra_ncc') return `/mua-hang/${id}`;
  if (loai === 'xuat_kho' || loai === 'tra_xuong') return `/kho/phieu-xuat?phieu=${id}`;
  if (loai === 'kiem_ke') return `/kho/kiem-ke/${id}`;
  return null;
}

const O = ({ ten, so, phu }: { ten: string; so: string; phu?: string | undefined }) => (
  <div style={{ background: '#fafafa', borderRadius: 8, padding: '10px 14px' }}>
    <Typography.Text type="secondary">{ten}</Typography.Text>
    <div style={{ fontWeight: 600, fontSize: 16 }}>{so}</div>
    {phu && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{phu}</Typography.Text>}
  </div>
);

export function HopTheKho({ id, dong }: { id: number; dong: () => void }) {
  const { data: t } = useTheKho(id);
  const di = useNavigate();
  const m = t?.matHang;
  const sl = (n: number) => `${dinhDangSoLuong(n)} ${m?.dvt.toLowerCase()}`;
  const haiKho = t && t.tonKho.phu_tung !== 0 && t.tonKho.son_go !== 0;
  return (
    <Drawer open size={800} title={m ? `Thẻ kho, ${m.ten} (${m.ma})` : 'Thẻ kho'} onClose={dong}
      footer={<Flex justify="flex-end" gap={8}><Button href={`/in/the-kho/${id}`} target="_blank">In thẻ kho</Button><Button type="primary" disabled={!m?.hoatDong} onClick={() => void di(`/mua-hang/tao?hang=${id}`)}>Mua thêm</Button></Flex>}>
      {t && m && (
        <Flex vertical gap={16}>
          <Luoi cot={3} style={{ gap: 12 }}>
            <O ten="Tồn hiện tại" so={sl(t.ton)} phu={[haiKho && `${TEN_KHO.phu_tung} ${dinhDangSoLuong(t.tonKho.phu_tung)}, ${TEN_KHO.son_go} ${dinhDangSoLuong(t.tonKho.son_go)}`, t.giu > 0 && `Đang giữ cho xe ${dinhDangSoLuong(t.giu)}`].filter(Boolean).join('. ') || undefined} />
            <O ten="Tồn tối thiểu" so={m.tonToiThieu === null ? 'Không đặt' : sl(m.tonToiThieu)} />
            <O ten="Vị trí" so={m.viTri ?? 'Chưa ghi'} />
            <O ten="Giá vốn" so={dinhDangTien(m.giaVon)} />
            <O ten="Giá bán" so={dinhDangTien(m.giaBan)} phu={t.giaSapDoi ? `Từ ${dinhDangNgay(t.giaSapDoi.tuNgay)} là ${dinhDangTien(t.giaSapDoi.gia)}` : undefined} />
            <O ten="Giá trị tồn" so={dinhDangTien(Math.round((t.ton * m.giaVon) / 1000))} />
          </Luoi>
          <Bang<DongThe> rowKey={(d) => `${d.ctLoai}-${d.ctId}-${d.loai}-${d.ngay}`} dataSource={t.dong} locale={{ emptyText: 'Chưa nhập, chưa xuất lần nào' }}
            columns={[
              { title: 'Ngày', render: (_, d) => dinhDangNgay(d.ngay) },
              { title: 'Chứng từ', render: (_, d) => { const duong = duongPhieu(d.ctLoai, d.gocId); return duong ? <Link to={duong} onClick={dong}>{d.so}</Link> : d.so; } },
              { title: 'Diễn giải', render: (_, d) => <div style={{ maxWidth: 300 }}>{d.dienGiai}</div> },
              { title: 'Nhập', align: 'right', render: (_, d) => d.nhap > 0 && <span style={{ color: MAU.xanh }}>+{dinhDangSoLuong(d.nhap)}</span> },
              { title: 'Xuất', align: 'right', render: (_, d) => d.xuat > 0 && <span style={{ color: MAU.do }}>-{dinhDangSoLuong(d.xuat)}</span> },
              { title: 'Tồn', align: 'right', render: (_, d) => <b>{dinhDangSoLuong(d.ton)}</b> },
            ]} />
        </Flex>
      )}
    </Drawer>
  );
}

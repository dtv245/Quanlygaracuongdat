import { boDau, cong, dinhDangSoLuong, dinhDangTien, thanhTien } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Button, Checkbox, Flex, Input, type InputRef, Modal, Typography } from 'antd';
import { useRef, useState } from 'react';
import { lay } from '../../chung/api.ts';
import { useChuSo } from '../../chung/bieuMau.tsx';
import { maGan } from '../../chung/chonHang.tsx';
import type { DanhMuc, MatHang } from '../../chung/danhMuc.ts';
import { Bang, Cau } from '../../chung/hienThi.tsx';

export type MonCan = { matHangId: number; ma: string; ten: string; dvt: string; con: number; toiThieu: number; dangCho: number; dangVe: number; muaThem: number; dvtMua: string; soLuongMua: number; nccId: number | null; donGia: number | null };

function OSl({ giaTri, doi, nhan }: { giaTri: number; doi: (v: number) => void; nhan: string }) {
  const so = useChuSo({ giaTri, doi: (v) => doi(v ?? 0), kieu: 'sl' });
  return <Input {...so} aria-label={nhan} style={{ width: 80 }} styles={{ input: { textAlign: 'right' } }} />;
}

/** Hàng dưới mức tối thiểu và hàng xe đang chờ. Món mua của nhà cung cấp khác thì phải lập phiếu riêng. */
export function HopCanMua({ dm, nccId, dong, chon }: { dm: DanhMuc; nccId: number | null; dong: () => void; chon: (ds: MonCan[]) => void }) {
  const { data } = useQuery({ queryKey: ['mua-hang', 'can-mua'], queryFn: () => lay<MonCan[]>('/mua-hang/can-mua') });
  const [tat, datTat] = useState<ReadonlySet<number>>(new Set());
  const [sua, datSua] = useState<Record<number, number>>({});
  const nccKhac = (m: MonCan) => (nccId && m.nccId && m.nccId !== nccId ? dm.ncc.find((n) => n.id === m.nccId)?.ten : undefined);
  const soMua = (m: MonCan) => sua[m.matHangId] ?? m.soLuongMua;
  const gia = (m: MonCan) => m.donGia ?? dm.matHang.find((x) => x.id === m.matHangId)?.giaVon ?? 0;
  const da = (data ?? []).filter((m) => !nccKhac(m) && !tat.has(m.matHangId) && soMua(m) > 0);
  return (
    <Modal open width={860} title="Hàng cần mua" onCancel={dong}
      footer={
        <Flex justify="space-between" align="center" gap={8} wrap>
          <Typography.Text>Đã chọn {da.length} món, tạm tính {dinhDangTien(cong(da, (m) => thanhTien(soMua(m), gia(m))))}</Typography.Text>
          <Flex gap={8}>
            <Button onClick={dong}>Hủy</Button>
            <Button type="primary" disabled={!da.length} onClick={() => { chon(da.map((m) => ({ ...m, soLuongMua: soMua(m), donGia: gia(m) }))); dong(); }}>Đưa {da.length} món vào phiếu</Button>
          </Flex>
        </Flex>
      }>
      <Flex vertical gap={12}>
        <Typography.Text>Danh sách gồm hàng dưới mức tối thiểu và hàng xe đang chờ.</Typography.Text>
        <Bang<MonCan> rowKey="matHangId" loading={!data} dataSource={data ?? []} locale={{ emptyText: 'Kho đang đủ hàng, chưa cần mua món nào' }}
          columns={[
            { title: '', width: 40, render: (_, m) => <Checkbox aria-label={`Chọn ${m.ma}`} disabled={Boolean(nccKhac(m))} checked={!nccKhac(m) && !tat.has(m.matHangId)} onChange={(e) => datTat((cu) => { const s = new Set(cu); if (e.target.checked) s.delete(m.matHangId); else s.add(m.matHangId); return s; })} /> },
            { title: 'Mã', dataIndex: 'ma' },
            { title: 'Tên hàng', render: (_, m) => <div>{m.ten}{nccKhac(m) && <Cau k="canhBao">Mua từ {nccKhac(m)}, cần lập phiếu riêng</Cau>}</div> },
            { title: 'Đang còn', align: 'right', render: (_, m) => <span>{dinhDangSoLuong(m.con)}{m.dangVe > 0 && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>đang về {dinhDangSoLuong(m.dangVe)}</Typography.Text>}</span> },
            { title: 'Tối thiểu', align: 'right', render: (_, m) => dinhDangSoLuong(m.toiThieu) },
            { title: 'Xe đang chờ', align: 'right', render: (_, m) => (m.dangCho ? dinhDangSoLuong(m.dangCho) : '') },
            { title: 'Mua thêm', render: (_, m) => <Flex gap={6} align="center"><OSl nhan={`Mua thêm ${m.ma}`} giaTri={soMua(m)} doi={(v) => datSua({ ...sua, [m.matHangId]: v })} />{m.dvtMua.toLowerCase()}</Flex> },
            { title: 'Giá lần trước', align: 'right', render: (_, m) => <span style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(gia(m))}</span> },
          ]} />
      </Flex>
    </Modal>
  );
}

/** Súng quét mã vạch gõ mã rồi tự nhấn Enter, nên chỉ cần một ô nhập luôn có con trỏ. */
export function HopQuetMa({ dm, dong, them }: { dm: DanhMuc; dong: () => void; them: (m: MatHang) => void }) {
  const [ma, datMa] = useState('');
  const [bao, datBao] = useState<{ tot: boolean; cau: string } | null>(null);
  const o = useRef<InputRef>(null);
  const nhan = () => {
    const g = boDau(ma).replace(/\s/g, '');
    if (!g) return;
    const m = dm.matHang.find((x) => x.hoatDong && boDau(x.ma) === g);
    const gan = m ? undefined : dm.matHang.find((x) => x.ma === maGan(dm.matHang, ma));
    if (m) them(m);
    datBao(m ? { tot: true, cau: `Đã thêm ${m.ma}, ${m.ten}` } : { tot: false, cau: `Không có mã ${ma.trim().toUpperCase()}.${gan ? ` Có phải ${gan.ma}, ${gan.ten}?` : ''}` });
    datMa('');
    o.current?.focus();
  };
  return (
    <Modal open width={480} title="Quét mã vạch" onCancel={dong} footer={<Button type="primary" onClick={dong}>Xong</Button>}>
      <Flex vertical gap={8}>
        <label htmlFor="quet-ma">Đưa máy quét vào mã hàng, hoặc gõ mã rồi nhấn Enter. Quét lại một mã thì cộng thêm 1.</label>
        <Input id="quet-ma" ref={o} autoFocus autoComplete="off" value={ma} onChange={(e) => datMa(e.target.value)} onPressEnter={nhan} />
        {bao && <Cau k={bao.tot ? 'tot' : 'loi'}>{bao.cau}</Cau>}
      </Flex>
    </Modal>
  );
}

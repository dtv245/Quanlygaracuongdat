import { dinhDangDienThoai, dinhDangLuc, dinhDangNgayGio, khopTim, lucTu, thuongDau } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Flex, Input, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { CacBanNhap } from '../../chung/banNhap.tsx';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, BienSo, MAU } from '../../chung/hienThi.tsx';
import { bayGio } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { ChoXeRa } from '../xeTrongGara/ChoXeRa.tsx';
import type { TiepNhanXem } from './chung.tsx';
import { FormNhanBaoHanh, NganTiepNhan } from './form.tsx';

const MOI_LAN = 30;
export function TiepNhan() {
  const { data } = useQuery({ queryKey: ['tiep-nhan'], queryFn: () => lay<TiepNhanXem[]>('/tiep-nhan') });
  const { data: dm } = useDanhMuc();
  const [q, datQ] = useSearchParams();
  const di = useNavigate();
  const [muc, datMuc] = useState('xuong');
  const [tim, datTim] = useState('');
  const [so, datSo] = useState(MOI_LAN);
  const [baoHanh, datBaoHanh] = useState(q.has('bao-hanh'));
  const [choRa, datChoRa] = useState<number | null>(null);
  const mo = Number(q.get('phieu')) || null;
  const xem = (id: number | null) => datQ(id ? { phieu: String(id) } : {}, { replace: true });
  const [oXuong, daXong] = [(data ?? []).filter((t) => t.trangThai === 'dang_o_xuong'), (data ?? []).filter((t) => t.trangThai !== 'dang_o_xuong')];
  const loc = (muc === 'xuong' ? oXuong : daXong).filter((t) => khopTim(`${t.so} ${t.bienSo} ${t.khach} ${t.dienThoai ?? ''}`, tim));
  return (
    <Trang ten="Tiếp nhận xe" nut={<><Button onClick={() => datBaoHanh(true)}>Nhận xe bảo hành</Button><Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => void di('/tiep-nhan/nhan')}>Nhận xe</Button></>}>
      <CacBanNhap loai="tiep_nhan" tieuDe="Phiếu nhận xe đang nhập dở" duong={(n) => `/tiep-nhan/nhan?nhap=${n.id}`} />
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs activeKey={muc} onChange={(k) => { datMuc(k); datSo(MOI_LAN); }} items={[{ key: 'xuong', label: `Đang ở xưởng (${oXuong.length})` }, { key: 'xong', label: `Đã giao, đã trả (${daXong.length})` }]} />
        <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm biển số, khách, mã phiếu" aria-label="Tìm phiếu tiếp nhận" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
        <Bang<TiepNhanXem> loading={!data} dataSource={loc.slice(0, so)} locale={{ emptyText: tim ? 'Không tìm thấy' : muc === 'xuong' ? 'Không có xe nào ở xưởng' : 'Chưa có phiếu nào' }}
          columns={[
            { title: 'Phiếu', render: (_, t) => <Flex vertical align="flex-start"><Button type="link" style={{ padding: 0, height: 'auto' }} onClick={() => xem(t.id)}>{t.so}</Button><Typography.Text type="secondary" style={{ fontSize: 13 }}>{dinhDangLuc(t.luc)}</Typography.Text></Flex> },
            { title: 'Biển số', render: (_, t) => <BienSo so={t.bienSo} /> },
            { title: 'Khách, xe', render: (_, t) => <Flex vertical><span>{t.khach}</span><Typography.Text type="secondary" style={{ fontSize: 13 }}>{[t.dongXe, dinhDangDienThoai(t.dienThoai)].filter(Boolean).join(', ')}</Typography.Text></Flex> },
            { title: 'Việc cần sửa', render: (_, t) => <div style={{ maxWidth: 320, whiteSpace: 'normal' }}>{t.baoHanh && <Tag color="purple">Bảo hành</Tag>}{t.viec.map((v, i) => (i ? thuongDau(v) : v)).join(', ')}</div> },
            muc === 'xuong'
              ? { title: 'Hẹn xong', render: (_, t) => t.henXong && <span style={{ color: lucTu(t.henXong) < bayGio() ? MAU.do : undefined }}>{dinhDangNgayGio(t.henXong)}{lucTu(t.henXong) < bayGio() ? ', đã trễ' : ''}</span> }
              : { title: 'Rời xưởng', render: (_, t) => <Flex vertical><span>{t.trangThai === 'da_giao' ? 'Đã giao xe' : 'Đã trả xe'}{t.dongLuc ? `, ${dinhDangLuc(t.dongLuc)}` : ''}</span>{t.lyDoTra && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{thuongDau(t.lyDoTra)}</Typography.Text>}</Flex> },
            { title: 'Báo giá', render: (_, t) => <Flex vertical>{t.baoGia.filter((b) => b.trangThai !== 'da_huy').map((b) => <Link key={b.id} to={`/bao-gia/${b.id}`}>{b.so}</Link>)}</Flex> },
            { title: '', align: 'right', render: (_, t) => t.trangThai === 'dang_o_xuong' && <Flex gap={8} justify="flex-end">{!t.baoGia.some((b) => b.trangThai !== 'da_huy') && (!t.baoHanh || t.baoHanh.aiChiu === 'khach') && <Button size="small" type="primary" onClick={() => void di(`/bao-gia/lap?bien=${t.bienSo}`)}>Lập báo giá</Button>}<Button size="small" onClick={() => datChoRa(t.id)}>Cho xe ra</Button></Flex> },
          ]} />
        {so < loc.length && <Flex justify="center" style={{ marginTop: 12 }}><Button type="link" onClick={() => datSo(so + MOI_LAN)}>Xem thêm</Button></Flex>}
      </Card>
      {baoHanh && dm && <FormNhanBaoHanh dm={dm} bien={q.get('bao-hanh') ?? undefined} dong={() => { datBaoHanh(false); datQ({}, { replace: true }); }} />}
      {mo && <NganTiepNhan id={mo} dong={() => xem(null)} choRa={(id) => { xem(null); datChoRa(id); }} />}
      {choRa && <ChoXeRa id={choRa} dong={() => datChoRa(null)} />}
    </Trang>
  );
}

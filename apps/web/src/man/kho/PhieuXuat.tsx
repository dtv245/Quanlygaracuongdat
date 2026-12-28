import { dinhDangNgay, dinhDangSoLuong, dinhDangTien, khopTim, LY_DO_HUY, thuongDau, TINH_TRANG_TRA } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Input, Tag, Tooltip, Typography } from 'antd';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, BienSo, cotTien } from '../../chung/hienThi.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { HopHuy } from '../quy/form.tsx';
import { FormTraLai, FormXuatKho, type PhieuXuat as Phieu, usePhieuXuat } from './formKho.tsx';

/** Phiếu xuất kho cho xưởng. Kho đã trừ nên không sửa, thừa thì trả lại kho. */
export function PhieuXuat() {
  const { data } = usePhieuXuat();
  const { data: dm } = useDanhMuc();
  const [q] = useSearchParams();
  const chon = Number(q.get('phieu')) || null;
  const [tim, datTim] = useState('');
  const [mo, datMo] = useState<'xuat' | null>(null);
  const [tra, datTra] = useState<Phieu | null>(null);
  const [huy, datHuy] = useState<Phieu | null>(null);
  const ds = (data ?? []).filter((p) => (!chon || p.id === chon) && khopTim(`${p.so} ${p.nguoiNhan} ${p.bienSo ?? ''} ${p.dong.map((d) => `${d.ma} ${d.ten}`).join(' ')}`, tim));
  return (
    <Trang duong={[<Link key="k" to="/kho">Kho</Link>]} ten="Phiếu xuất kho" phu="Vật tư xuất cho xưởng dùng" nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datMo('xuat')}>Xuất kho nội bộ</Button>}>
      <Card>
        <Flex gap={12} align="center" wrap style={{ marginBottom: 16 }}>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm mã phiếu, người nhận, biển số, hàng" aria-label="Tìm phiếu xuất" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 360 }} />
          {chon && <Link to="/kho/phieu-xuat">Xem mọi phiếu xuất</Link>}
        </Flex>
        <Bang<Phieu> loading={!data} dataSource={ds} rowClassName={(p) => (p.trangThai === 'da_huy' ? 'da-huy' : '')} locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa xuất kho lần nào' }}
          columns={[
            { title: 'Mã phiếu', dataIndex: 'so' },
            { title: 'Ngày', render: (_, p) => dinhDangNgay(p.ngay) },
            { title: 'Người nhận', dataIndex: 'nguoiNhan' },
            { title: 'Dùng cho', render: (_, p) => (p.bienSo ? <BienSo so={p.bienSo} /> : 'Dùng chung') },
            {
              title: 'Hàng xuất',
              render: (_, p) => (
                <div style={{ maxWidth: 360 }}>
                  {p.dong.map((d) => `${dinhDangSoLuong(d.soLuong)} ${d.dvt.toLowerCase()} ${thuongDau(d.ten)}`).join(', ')}
                  {p.traLai.map((t) => <Typography.Text key={t.id} type="secondary" style={{ display: 'block', fontSize: 13 }}>{t.so}: {t.nguoiTra} trả {dinhDangSoLuong(t.soLuong)} {t.dvt.toLowerCase()} {thuongDau(t.ten)}, {thuongDau(TINH_TRANG_TRA[t.tinhTrang])}</Typography.Text>)}
                  {p.ghiChu && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>{p.ghiChu}</Typography.Text>}
                </div>
              ),
            },
            cotTien('Giá vốn', (p) => p.giaVon),
            {
              title: '', align: 'right',
              render: (_, p) => p.trangThai === 'da_huy' ? <Tag>Đã hủy</Tag> : (
                <Flex gap={8} justify="flex-end">
                  <Button size="small" href={`/in/phieu-xuat/${p.id}`} target="_blank">In</Button>
                  <Button size="small" disabled={p.dong.every((d) => d.daTra >= d.soLuong)} onClick={() => datTra(p)}>Trả lại kho</Button>
                  <Tooltip title="Kho đã trừ. Thừa thì dùng Trả lại kho."><span><Button size="small" disabled>Sửa</Button></span></Tooltip>
                  <Button size="small" onClick={() => datHuy(p)}>Hủy</Button>
                </Flex>
              ),
            },
          ]} />
      </Card>
      {dm && mo && <FormXuatKho dm={dm} dong={() => datMo(null)} />}
      {dm && tra && <FormTraLai dm={dm} ds={data ?? []} phieu={tra} dong={() => datTra(null)} />}
      {huy && (
        <HopHuy duong="/kho/huy-xuat" id={huy.id} ten={`Hủy phiếu xuất kho ${huy.so}?`} nut="Hủy phiếu xuất" dsLyDo={LY_DO_HUY} dong={() => datHuy(null)}>
          Kho cộng lại {huy.dong.map((d) => `${dinhDangSoLuong(d.soLuong)} ${d.dvt.toLowerCase()} ${thuongDau(d.ten)}`).join(', ')}. {huy.bienSo ? `Giá vốn của xe ${huy.bienSo}` : 'Giá vốn xuất dùng'} giảm {dinhDangTien(huy.giaVon)}.
        </HopHuy>
      )}
    </Trang>
  );
}

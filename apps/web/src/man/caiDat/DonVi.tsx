import { boDau, DUNG_CHO_DON_VI, khopTim, type MucDonVi, QtDonVi } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Flex, Input, Switch, Tag, Typography } from 'antd';
import { useState } from 'react';
import { lay } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { tuBang } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, Luoi, Vung } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';

type MucDonViXem = MucDonVi & { soLanDung: number };

const useDonVi = () => useQuery({ queryKey: ['cai-dat', 'don-vi'], queryFn: () => lay<MucDonViXem[]>('/cai-dat/don-vi') });

export function CaiDatDonVi() {
  const { data } = useDonVi();
  const [tim, datTim] = useState('');
  const [sua, datSua] = useState<MucDonViXem | 'moi' | null>(null);
  const gui = useGui();
  const { modal, notification } = App.useApp();
  const xoa = (d: MucDonViXem) => {
    modal.confirm({
      title: `Xóa đơn vị "${d.ten}"?`,
      content: 'Đơn vị này chưa có mặt hàng hay phiếu nào dùng. Xóa xong vẫn thêm lại được.',
      okText: 'Xóa đơn vị',
      okButtonProps: { danger: true },
      cancelText: 'Không xóa',
      onOk: async () => {
        const kq = await gui('/cai-dat/don-vi/xoa', { ten: d.ten });
        if (kq) notification.success({ title: `Đã xóa đơn vị ${d.ten}` });
      },
    });
  };
  return (
    <Vung
      ten="Đơn vị tính, dùng trong kho, mua hàng và báo giá"
      phai={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm đơn vị</Button>}
    >
      <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm đơn vị" aria-label="Tìm đơn vị" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
      <Bang<MucDonViXem>
        loading={!data}
        rowKey="ten"
        dataSource={data?.filter((d) => khopTim(`${d.ten} ${DUNG_CHO_DON_VI[d.dungCho]}`, tim))}
        locale={{ emptyText: 'Không có đơn vị nào' }}
        columns={[
          { title: 'Đơn vị', render: (_, d) => <b>{d.ten}</b> },
          { title: 'Dùng cho', render: (_, d) => DUNG_CHO_DON_VI[d.dungCho] },
          { title: 'Cách nhập số lượng', render: (_, d) => (d.choSoLe ? <Tag color="blue" style={{ margin: 0 }}>Cho nhập số lẻ</Tag> : <Tag style={{ margin: 0 }}>Số tròn</Tag>) },
          { title: 'Đang dùng', render: (_, d) => (d.soLanDung > 0 ? `${d.soLanDung} mục` : <Typography.Text type="secondary">Chưa dùng</Typography.Text>) },
          {
            title: '', align: 'right',
            render: (_, d) => (
              <Flex gap={8} justify="flex-end">
                <Button size="small" aria-label={`Sửa đơn vị ${d.ten}`} onClick={() => datSua(d)}>Sửa</Button>
                <Button size="small" disabled={d.soLanDung > 0} aria-label={`Xóa đơn vị ${d.ten}`} onClick={() => xoa(d)}>Xóa</Button>
              </Flex>
            ),
          },
        ]}
      />
      {data && sua && <FormDonVi ds={data} cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
    </Vung>
  );
}

function FormDonVi({ ds, cu, dong }: { ds: MucDonViXem[]; cu?: MucDonViXem; dong: () => void }) {
  const { notification } = App.useApp();
  const daDung = (cu?.soLanDung ?? 0) > 0;
  const f = useBieuMau({
    schema: QtDonVi,
    dau: { tenCu: cu?.ten ?? null, ten: cu?.ten ?? '', choSoLe: cu?.choSoLe ?? false, dungCho: cu?.dungCho ?? 'ca_hai' },
    duong: '/cai-dat/don-vi/luu',
    kiemThem: (gt) => {
      const trung = ds.find((x) => x.ten !== cu?.ten && boDau(x.ten) === boDau(gt.ten.trim()));
      return { ten: trung && `Đã có đơn vị ${trung.ten}` };
    },
    xong: (_, dl) => {
      notification.success({ title: cu ? `Đã sửa đơn vị ${dl.ten}` : `Đã thêm đơn vị ${dl.ten}` });
      dong();
    },
  });
  return (
    <HopForm f={f} ten={cu ? `Sửa đơn vị ${cu.ten}` : 'Thêm đơn vị tính'} nut="Lưu đơn vị" dong={dong} rong={520}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên đơn vị" batBuoc khoa={daDung} cho="Ví dụ: Tuýp, Thanh, Tấm" goiY={daDung && 'Đã có mặt hàng hoặc phiếu dùng, không đổi tên được'} />
        <O f={f} o="dungCho" nhan="Dùng cho" batBuoc kieu="chon" luaChon={tuBang(DUNG_CHO_DON_VI)} />
        <O f={f} o="choSoLe" nhan="Cho nhập số lẻ" rong={2}
          con={({ id, value, onChange }) => <Switch id={id} checked={Boolean(value)} onChange={onChange} style={{ display: 'block', marginTop: 4 }} />}
          goiY="Bật cho đơn vị như lít, kg, mét, giờ. Tắt cho cái, bộ, hộp, lần." />
      </Luoi>
    </HopForm>
  );
}

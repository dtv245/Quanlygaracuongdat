import { QtNoiSaoLuu } from '@garapro/core';
import { App, Button, Flex, Typography } from 'antd';
import { useState } from 'react';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { HaiCot, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { CacNoi, HopKhoiPhuc, HopSaoLuu, type TrangThaiSaoLuu, useSaoLuu } from '../../khung/SaoLuu.tsx';

export function CaiDatSaoLuu() {
  const { data } = useSaoLuu();
  const { laChu } = usePhien();
  const [mo, datMo] = useState<'luu' | 'khoi-phuc' | null>(null);
  if (!data) return null;
  return (
    <>
      <HaiCot rong={460}
        trai={<FormNoi key={JSON.stringify(data.caiDat)} d={data} />}
        phai={
          <Vung ten="Bản gần nhất">
            <Flex vertical gap={16}>
              <CacNoi ds={data.noi} />
              <Flex gap={8} justify="flex-end" wrap>{laChu && <Button onClick={() => datMo('khoi-phuc')}>Khôi phục từ file</Button>}<Button type="primary" onClick={() => datMo('luu')}>Sao lưu ngay</Button></Flex>
            </Flex>
          </Vung>
        } />
      {mo === 'luu' && <HopSaoLuu dong={() => datMo(null)} />}
      {mo === 'khoi-phuc' && <HopKhoiPhuc dong={() => datMo(null)} />}
    </>
  );
}

function FormNoi({ d }: { d: TrangThaiSaoLuu }) {
  const { laChu } = usePhien();
  const { notification } = App.useApp();
  const f = useBieuMau({ schema: QtNoiSaoLuu, dau: { noi1: d.caiDat.noi1 ?? d.macDinh, noi2: d.caiDat.noi2 ?? '' }, duong: '/sao-luu/noi', hoiMayChu: true, xong: () => notification.success({ title: 'Đã lưu nơi sao lưu' }) });
  return (
    <Vung ten="Sao lưu tự động lúc 18:00 mỗi ngày">
      <Flex vertical gap={16}>
        <KhungLoi f={f} />
        <O f={f} o="noi1" nhan="Nơi lưu thứ nhất" batBuoc khoa={!laChu} goiY="Thư mục trên máy chính, nên khác ổ với Windows" />
        <O f={f} o="noi2" nhan="Nơi lưu thứ hai" khoa={!laChu} cho="E:\GaraPro" goiY="USB hoặc ổ cứng rời. Máy hỏng thì vẫn còn bản này." />
        <Typography.Text type="secondary">Giữ bản của 30 ngày gần nhất và bản đầu mỗi tháng trong 12 tháng. Máy tắt lúc 18:00 thì bật lên là sao lưu bù. Khôi phục không cần mật khẩu, nên ai có USB này là đọc được dữ liệu gara. Cất USB ở nơi an toàn.</Typography.Text>
        {laChu && <Flex justify="flex-end"><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu nơi sao lưu</Button></Flex>}
      </Flex>
    </Vung>
  );
}

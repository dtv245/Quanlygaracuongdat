import { ToolOutlined } from '@ant-design/icons';
import { QtDangNhap, QtDatLaiMatKhau, QtGuiMa, QtTaiKhoan, TEN_VAI_TRO } from '@garapro/core';
import { useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Flex, Steps, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { guiTho } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { Luoi } from '../../chung/hienThi.tsx';
import { HopKhoiPhuc } from '../../khung/SaoLuu.tsx';
import { FormGara } from '../caiDat/ThongTinGara.tsx';

const { Text, Title } = Typography;

function KhungGiua({ ten, rong = 420, phu, children }: { ten: string; rong?: number; phu?: ReactNode; children: ReactNode }) {
  return (
    <main className="giua-man">
      <Card style={{ width: '100%', maxWidth: rong }}>
        <Flex vertical gap={16}>
          <Flex gap={12} align="center">
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#1677ff', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 22, flex: 'none' }}><ToolOutlined /></div>
            <div>
              <Title level={3} style={{ margin: 0 }}>{ten}</Title>
              {phu && <Text type="secondary">{phu}</Text>}
            </div>
          </Flex>
          {children}
        </Flex>
      </Card>
    </main>
  );
}

/** Bấm Enter ở ô nào cũng gửi được. */
const Nop = ({ gui, children }: { gui: () => Promise<void>; children: ReactNode }) => (
  <form onSubmit={(e) => { e.preventDefault(); void gui(); }}>
    <Flex vertical gap={16}>{children}</Flex>
  </form>
);

export function DangNhap() {
  const [quen, datQuen] = useState(false);
  const kho = useQueryClient();
  const f = useBieuMau({
    schema: QtDangNhap,
    dau: { tenDangNhap: '', matKhau: '' },
    khiGui: (dl) => guiTho('/dang-nhap', dl),
    xong: () => void kho.resetQueries(),
  });
  if (quen) return <QuenMatKhau ten={f.gt.tenDangNhap} ve={() => datQuen(false)} />;
  return (
    <KhungGiua ten="Đăng nhập" phu="Gara Cường Đạt">
      <Nop gui={f.gui}>
        <KhungLoi f={f} lam="đăng nhập" />
        <O f={f} o="tenDangNhap" nhan="Tên đăng nhập" batBuoc tuDien="username" tuDong />
        <O f={f} o="matKhau" nhan="Mật khẩu" batBuoc kieu="matKhau" tuDien="current-password" />
        <Flex justify="space-between" align="center">
          <Button type="link" style={{ padding: 0 }} onClick={() => datQuen(true)}>Quên mật khẩu</Button>
          <Button type="primary" htmlType="submit" loading={f.dangGui}>Đăng nhập</Button>
        </Flex>
      </Nop>
    </KhungGiua>
  );
}

function QuenMatKhau({ ten, ve }: { ten: string; ve: () => void }) {
  const [da, datDa] = useState<{ tenDangNhap: string; gmail: string; gio: string } | null>(null);
  const { message } = App.useApp();
  const g = useBieuMau<typeof QtGuiMa, { gmail: string; gio: string }>({
    schema: QtGuiMa,
    dau: { tenDangNhap: ten },
    khiGui: (dl) => guiTho('/quen-mat-khau/gui-ma', dl),
    xong: (kq, dl) => datDa({ ...kq, tenDangNhap: dl.tenDangNhap }),
  });
  if (!da) {
    return (
      <KhungGiua ten="Quên mật khẩu" phu="Phần mềm gửi mã 6 số về Gmail đã đăng ký">
        <Nop gui={g.gui}>
          <KhungLoi f={g} lam="gửi mã" />
          <O f={g} o="tenDangNhap" nhan="Tên đăng nhập" batBuoc tuDong />
          <Flex justify="space-between"><Button onClick={ve}>Quay lại</Button><Button type="primary" htmlType="submit" loading={g.dangGui}>Gửi mã</Button></Flex>
        </Nop>
      </KhungGiua>
    );
  }
  return (
    <DatLai da={da} guiLai={async () => {
      const kq = await guiTho<{ gmail: string; gio: string }>('/quen-mat-khau/gui-ma', { tenDangNhap: da.tenDangNhap });
      datDa({ ...kq, tenDangNhap: da.tenDangNhap });
    }} xong={() => { void message.success('Đã đổi mật khẩu. Đăng nhập bằng mật khẩu mới.'); ve(); }} ve={ve} />
  );
}

function DatLai({ da, guiLai, xong, ve }: { da: { tenDangNhap: string; gmail: string; gio: string }; guiLai: () => Promise<void>; xong: () => void; ve: () => void }) {
  const f = useBieuMau({
    schema: QtDatLaiMatKhau,
    dau: { tenDangNhap: da.tenDangNhap, ma: '', matKhau: '', nhapLai: '' },
    khiGui: (dl) => guiTho('/quen-mat-khau/dat-lai', dl),
    xong,
  });
  return (
    <KhungGiua ten="Quên mật khẩu" phu={`Đã gửi mã về ${da.gmail}`}>
      <Nop gui={f.gui}>
        <KhungLoi f={f} lam="đổi mật khẩu" />
        <O f={f} o="ma" nhan="Mã trong thư" batBuoc goiY={`Đã gửi mã lúc ${da.gio}. Mã dùng một lần, hết hạn sau 10 phút.`} tuDien="one-time-code" tuDong />
        <O f={f} o="matKhau" nhan="Mật khẩu mới" batBuoc kieu="matKhau" />
        <O f={f} o="nhapLai" nhan="Nhập lại mật khẩu" batBuoc kieu="matKhau" />
        <Flex gap={8} justify="flex-end" wrap>
          <Button onClick={ve}>Quay lại</Button>
          <Button onClick={() => void guiLai()}>Gửi lại mã</Button>
          <Button type="primary" htmlType="submit" loading={f.dangGui}>Đổi mật khẩu</Button>
        </Flex>
      </Nop>
    </KhungGiua>
  );
}

const TRONG = { ten: '', tenDangNhap: '', gmail: '', matKhau: '', nhapLai: '' };

/** Lần mở đầu tiên: tài khoản chủ gara, tài khoản kế toán, thông tin gara. */
export function CaiDatLanDau({ buoc, datBuoc }: { buoc: number; datBuoc: (b: number) => void }) {
  const xong = () => datBuoc(buoc + 1);
  const [khoiPhuc, datKhoiPhuc] = useState(false);
  return (
    <KhungGiua ten="Bắt đầu dùng GaraPro" rong={680} phu="Làm một lần trên máy chính">
      <Steps size="small" current={buoc} items={[{ title: 'Chủ gara' }, { title: 'Kế toán' }, { title: 'Thông tin gara' }]} />
      {buoc === 0 && <FormTaiKhoanDau key="chu_gara" vaiTro="chu_gara" xong={xong} />}
      {buoc === 0 && <Text type="secondary">Đổi máy, đã có bản sao lưu? <Button type="link" style={{ padding: 0 }} onClick={() => datKhoiPhuc(true)}>Khôi phục dữ liệu</Button></Text>}
      {khoiPhuc && <HopKhoiPhuc mayMoi dong={() => datKhoiPhuc(false)} />}
      {buoc === 1 && <FormTaiKhoanDau key="ke_toan" vaiTro="ke_toan" xong={xong} deSau={xong} />}
      {buoc === 2 && <FormGara xong={xong} deSau={xong} />}
    </KhungGiua>
  );
}

function FormTaiKhoanDau({ vaiTro, xong, deSau }: { vaiTro: 'chu_gara' | 'ke_toan'; xong: () => void; deSau?: () => void }) {
  const f = useBieuMau({
    schema: QtTaiKhoan,
    dau: { ...TRONG, vaiTro },
    ...(vaiTro === 'chu_gara' ? { khiGui: (dl: object) => guiTho('/cai-dat-lan-dau', dl) } : { duong: '/nguoi-dung/tao' }),
    xong,
  });
  return (
    <Nop gui={f.gui}>
      <KhungLoi f={f} />
      <Text strong>Tài khoản {TEN_VAI_TRO[vaiTro].toLowerCase()}</Text>
      <Luoi>
        <O f={f} o="ten" nhan="Người dùng" batBuoc cho="Ví dụ: Nguyễn Thị Hoa" tuDong />
        <O f={f} o="tenDangNhap" nhan="Tên đăng nhập" batBuoc goiY="Chữ thường và số, không dấu. Ví dụ: hoakt" />
        <O f={f} o="gmail" nhan="Gmail" batBuoc rong={2} goiY="Dùng để nhận mã khi quên mật khẩu" />
        <O f={f} o="matKhau" nhan="Mật khẩu" batBuoc kieu="matKhau" goiY="Từ 8 ký tự" />
        <O f={f} o="nhapLai" nhan="Nhập lại mật khẩu" batBuoc kieu="matKhau" />
      </Luoi>
      <Flex gap={8} justify="flex-end">
        {deSau && <Button onClick={deSau}>Để sau</Button>}
        <Button type="primary" htmlType="submit" loading={f.dangGui}>Tạo tài khoản</Button>
      </Flex>
    </Nop>
  );
}

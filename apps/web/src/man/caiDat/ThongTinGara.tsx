import { DIEU_KHOAN_MAU, GIOI_THIEU_MAU, KHO_GIAY, QtThongTinGara, type ThongTinGara } from '@garapro/core';
import { App, Button, Flex } from 'antd';
import { useState } from 'react';
import type { Tep } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { Luoi } from '../../chung/hienThi.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';

/** Gara chưa sửa hai đoạn này lần nào thì lấy đúng chữ trên tờ báo giá mẫu. Đã xóa trắng thì để trắng. */
export const chuBaoGia = (g: Partial<ThongTinGara> | null | undefined) => ({ gioiThieu: g?.gioiThieu === undefined ? GIOI_THIEU_MAU : (g.gioiThieu ?? ''), dieuKhoan: g?.dieuKhoan === undefined ? DIEU_KHOAN_MAU : (g.dieuKhoan ?? '') });

/** Thông tin in trên mọi phiếu. */
export function FormGara({ cu, xong, deSau, khoa }: { cu?: ThongTinGara | null; xong?: () => void; deSau?: () => void; khoa?: boolean }) {
  const { notification } = App.useApp();
  const [logo, datLogo] = useState<Tep[]>(cu?.logoId ? [{ id: cu.logoId, ten: 'logo', kieu: 'image/png' }] : []);
  const f = useBieuMau({
    schema: QtThongTinGara,
    // oxlint-disable-next-line typescript/no-explicit-any -- ô chọn để trống lúc đầu
    dau: { ten: cu?.ten ?? '', diaChi: cu?.diaChi ?? '', dienThoai: cu?.dienThoai ?? '', maSoThue: cu?.maSoThue ?? '', logoId: cu?.logoId ?? null, khoGiay: cu?.khoGiay ?? (null as any), ...chuBaoGia(cu) },
    duong: '/cai-dat/gara',
    xong: () => {
      notification.success({ title: 'Đã lưu thông tin gara' });
      xong?.();
    },
  });
  return (
    <Flex vertical gap={16}>
      <KhungLoi f={f} />
      <Luoi>
        <O f={f} o="ten" nhan="Tên gara" batBuoc khoa={khoa} />
        <O f={f} o="dienThoai" nhan="Điện thoại" batBuoc khoa={khoa} />
        <O f={f} o="diaChi" nhan="Địa chỉ" batBuoc rong={2} khoa={khoa} />
        <O f={f} o="maSoThue" nhan="Mã số thuế" khoa={khoa} />
        <O f={f} o="khoGiay" nhan="Khổ giấy in" batBuoc kieu="chon" khoa={khoa} luaChon={Object.entries(KHO_GIAY).map(([value, label]) => ({ value, label }))} goiY="Báo giá in A4. Phiếu thu, phiếu chi in A5." />
        <O f={f} o="gioiThieu" nhan="Dòng giới thiệu" rong={2} khoa={khoa} goiY="In dưới tên gara." />
        <O f={f} o="dieuKhoan" nhan="Điều khoản in trên báo giá" rong={2} khoa={khoa} kieu="dai" hang={4} goiY="Sửa được. Để trống thì không in mục 3." />
        <O f={f} o="logoId" nhan="Ảnh logo" rong={2} goiY="PNG hoặc JPG, dưới 2 MB"
          con={({ id }) => <TaiTep id={id} ds={logo} nhieu={false} khoa={khoa} nhan="Chọn ảnh logo" nhanFile="image/png,image/jpeg" doi={(ds) => { datLogo(ds); f.dat({ logoId: ds[0]?.id ?? null }); }} />} />
      </Luoi>
      {!khoa && (
        <Flex gap={8} justify="flex-end">
          {deSau && <Button onClick={deSau}>Để sau</Button>}
          <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu thông tin</Button>
        </Flex>
      )}
    </Flex>
  );
}

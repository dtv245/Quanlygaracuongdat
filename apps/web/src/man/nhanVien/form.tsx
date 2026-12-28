import { dinhDangDienThoai, dinhDangTien, NHAN_LUONG_QUA, QtNhanVien, VI_TRI } from '@garapro/core';
import { App, AutoComplete } from 'antd';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { tuBang } from '../../chung/danhMuc.ts';
import { KhoiKq, Dong, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';

export type NhanVienDu = { id: number; ten: string; dienThoai: string | null; viTri: string | null; ngayVao: string | null; nhanQua: 'tien_mat' | 'chuyen_khoan'; hoatDong: boolean; luongThang: number };

export function FormNhanVien({ cu, dong, xong }: { cu?: NhanVienDu | undefined; dong: () => void; xong?: (kq: { id: number }) => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtNhanVien, { id: number }>({
    schema: QtNhanVien,
    dau: { id: cu?.id ?? null, ten: cu?.ten ?? '', dienThoai: dinhDangDienThoai(cu?.dienThoai), viTri: cu?.viTri ?? '', ngayVao: cu?.ngayVao ?? null, luongThang: cu?.luongThang ?? (null as never), nhanQua: cu?.nhanQua ?? 'tien_mat' },
    duong: '/nhan-vien/luu',
    canhBaoThem: (gt) => ({ luongThang: gt.luongThang > 0 && gt.luongThang < 100_000 && `Có phải ${dinhDangTien(gt.luongThang * 1000)}?` }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu ${dl.ten}` });
      xong?.(kq);
      dong();
    },
  });
  return (
    <HopForm f={f} ten={cu ? `Sửa ${cu.ten}` : 'Thêm nhân viên'} nut="Lưu nhân viên" dong={dong}>
      <Luoi>
        <O f={f} o="ten" nhan="Họ và tên" batBuoc />
        <O f={f} o="dienThoai" nhan="Số điện thoại" chuan={dinhDangDienThoai} />
        <O f={f} o="viTri" nhan="Vị trí" goiY="Chọn sẵn, hoặc gõ tên mới" con={(p) => <AutoComplete id={p.id} style={{ width: '100%' }} value={p.value ?? ''} options={VI_TRI.map((value) => ({ value }))} onChange={p.onChange} onBlur={p.onBlur} />} />
        <O f={f} o="ngayVao" nhan="Ngày vào làm" kieu="ngay" />
        <O f={f} o="luongThang" nhan="Lương tháng" batBuoc kieu="tien" goiY={cu && 'Đổi lương thì tính từ tháng này, các tháng trước giữ nguyên'} />
        <O f={f} o="nhanQua" nhan="Nhận lương qua" kieu="chon" luaChon={tuBang(NHAN_LUONG_QUA)} />
      </Luoi>
      {f.gt.luongThang > 0 && <KhoiKq><Dong a="Đi làm đủ 26 công, chưa có phụ cấp" tien={f.gt.luongThang} dam /></KhoiKq>}
    </HopForm>
  );
}

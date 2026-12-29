import { cong, dinhDangDienThoai, dinhDangSoLuong, dinhDangTien, NHAN_LUONG_QUA, QtNhanVien, tenGoi, THEO_KHOAN, thangCua, tienKhoan, VI_TRI, vietThang } from '@garapro/core';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { App, AutoComplete, Button, Flex, Modal, Typography } from 'antd';
import { useState } from 'react';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Dong, KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { useXoa } from '../../chung/xoa.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import type { NhanVienDu } from './chung.tsx';

const { Text } = Typography;

/** Thêm và sửa nhân viên. Cho nghỉ việc, xóa cũng nằm ở đây. */
export function FormNhanVien({ cu, dong, xong }: { cu?: NhanVienDu | undefined; dong: () => void; xong?: (kq: { id: number }) => void }) {
  const { notification } = App.useApp();
  const { homNay } = usePhien();
  const { data: dm } = useDanhMuc();
  const [nghi, datNghi] = useState(false);
  const [xoa, hopXoa] = useXoa();
  const f = useBieuMau<typeof QtNhanVien, { id: number; tuThang: string }>({
    schema: QtNhanVien,
    dau: { id: cu?.id ?? null, ten: cu?.ten ?? '', dienThoai: dinhDangDienThoai(cu?.dienThoai), viTri: cu?.viTri ?? '', ngayVao: cu?.ngayVao ?? null, luongThang: cu?.luongThang ?? (null as never), nhanQua: cu?.nhanQua ?? 'tien_mat', phuCap: cu?.phuCap.map(({ ten, theo, soTien }) => ({ ten, theo, soTien })) ?? [] },
    duong: '/nhan-vien/luu',
    canhBaoThem: (gt) => ({ luongThang: gt.luongThang > 0 && gt.luongThang < 100_000 && `Có phải ${dinhDangTien(gt.luongThang * 1000)}?` }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu ${dl.ten}`, description: cu && kq.tuThang > thangCua(homNay) ? `Đã trả lương ${vietThang(thangCua(homNay))} rồi, nên mức mới tính từ ${vietThang(kq.tuThang)}.` : undefined });
      xong?.(kq);
      dong();
    },
  });
  const congDu = dm?.quyTac.congDuThang ?? 26_000;
  const phuCap = f.gt.phuCap ?? [];
  const duCong = Math.max(0, f.gt.luongThang ?? 0) + cong(phuCap, (p) => (p.theo && p.soTien > 0 ? tienKhoan(p, congDu) : 0));
  const chuCong = `Đi làm đủ ${dinhDangSoLuong(congDu)} công`;
  return (
    <>
      <HopForm f={f} ten={cu ? `Sửa ${cu.ten}` : 'Thêm nhân viên'} nut="Lưu nhân viên" dong={dong}
        nutThem={cu && (
          <Flex gap={8} style={{ marginRight: 'auto' }}>
            <NutKhoa nguyHiem khoa={cu.khoaXoa ?? false} onClick={() => xoa({ duong: '/nhan-vien/xoa', id: cu.id, ten: cu.ten, nut: 'Xóa nhân viên' })}>Xóa</NutKhoa>
            <Button onClick={() => datNghi(true)}>{cu.hoatDong ? 'Cho nghỉ việc' : 'Cho đi làm lại'}</Button>
          </Flex>
        )}>
        <Luoi>
          <O f={f} o="ten" nhan="Họ và tên" batBuoc />
          <O f={f} o="dienThoai" nhan="Số điện thoại" chuan={dinhDangDienThoai} />
          <O f={f} o="viTri" nhan="Vị trí" goiY="Chọn sẵn, hoặc gõ tên mới" con={(p) => <AutoComplete id={p.id} style={{ width: '100%' }} value={p.value ?? ''} options={VI_TRI.map((value) => ({ value }))} onChange={p.onChange} onBlur={p.onBlur} />} />
          <O f={f} o="ngayVao" nhan="Ngày vào làm" kieu="ngay" />
          <O f={f} o="luongThang" nhan="Lương tháng" phai={<Text type="secondary">đủ {dinhDangSoLuong(congDu)} công</Text>} batBuoc kieu="tien" goiY={cu && `Đổi lương thì tính từ ${vietThang(cu.tuThang)}, các tháng trước giữ nguyên`} />
          <O f={f} o="nhanQua" nhan="Nhận lương qua" kieu="chon" luaChon={tuBang(NHAN_LUONG_QUA)} />
        </Luoi>
        <Flex vertical gap={10}>
          <div><b>Phụ cấp mỗi tháng</b><br /><Text type="secondary">Tự đặt tên, tự nhập số tiền. Không có thì để trống.</Text></div>
          {phuCap.map((_, i) => (
            // oxlint-disable-next-line react/no-array-index-key -- dòng nhập chỉ có thứ tự, chưa có mã
            <div className="dong-phu-cap" key={i}>
              <O f={f} o={`phuCap.${i}.ten`} nhan={`Phụ cấp ${i + 1}, tên`} anNhan cho="Ví dụ: Ăn trưa" />
              <O f={f} o={`phuCap.${i}.theo`} nhan={`Phụ cấp ${i + 1}, tính theo`} anNhan kieu="chon" cho="Tính theo" luaChon={tuBang(THEO_KHOAN)} />
              <O f={f} o={`phuCap.${i}.soTien`} nhan={`Phụ cấp ${i + 1}, số tiền`} anNhan kieu="tien" />
              <Button type="text" icon={<DeleteOutlined aria-hidden />} aria-label={`Bỏ phụ cấp ${i + 1}`} onClick={() => f.dat({ phuCap: phuCap.filter((__, j) => j !== i) })} />
            </div>
          ))}
          <div><Button icon={<PlusOutlined aria-hidden />} onClick={() => f.dat({ phuCap: [...phuCap, { ten: '', theo: null as never, soTien: null as never }] })}>Thêm khoản</Button></div>
        </Flex>
        {duCong > 0 && <KhoiKq><Dong a={phuCap.length ? `${chuCong} thì nhận` : `${chuCong}, chưa có phụ cấp`} tien={duCong} dam /></KhoiKq>}
      </HopForm>
      {nghi && cu && <HopNghiViec n={cu} dong={() => datNghi(false)} xong={dong} />}
      {hopXoa}
    </>
  );
}

function HopNghiViec({ n, dong, xong }: { n: NhanVienDu; dong: () => void; xong: () => void }) {
  const gui = useGui();
  const { notification } = App.useApp();
  const [dang, datDang] = useState(false);
  const ten = tenGoi(n.ten);
  const nut = n.hoatDong ? 'Cho nghỉ việc' : 'Cho đi làm lại';
  const lam = async () => {
    datDang(true);
    const kq = await gui('/nhan-vien/nghi-viec', { id: n.id }).finally(() => datDang(false));
    if (!kq) return;
    notification.success({ title: n.hoatDong ? `Đã cho ${ten} nghỉ việc` : `${ten} đi làm lại từ hôm nay` });
    xong();
  };
  return (
    <Modal open width={480} title={n.hoatDong ? `Cho ${n.ten} nghỉ việc?` : `Cho ${n.ten} đi làm lại?`} onCancel={dong} mask={{ closable: false }}
      footer={<Flex gap={8} justify="flex-end"><Button onClick={dong}>Quay lại</Button><Button type="primary" danger={n.hoatDong} loading={dang} onClick={() => void lam()}>{nut}</Button></Flex>}>
      {n.hoatDong
        ? <>{ten} không còn trong bảng chấm công.{n.chuaTra.length > 0 && ` Còn ${n.chuaTra.map((c) => `${dinhDangTien(c.soTien)} lương ${vietThang(c.thang)}`).join(' và ')} chưa trả.`} Hồ sơ và bảng công cũ vẫn được giữ.</>
        : <>{ten} hiện lại trong bảng chấm công và bảng lương từ tháng này.</>}
    </Modal>
  );
}

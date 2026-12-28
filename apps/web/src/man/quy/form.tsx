import { boDau, CAU, dinhDangTien, LOAI_QUY_TIEN, LY_DO_HUY, NGAN_HANG, QtChuyenQuy, QtHuy, QtNhom, QtQuy, QtSuaQuy } from '@garapro/core';
import { App, Switch } from 'antd';
import type { ReactNode } from 'react';
import { type BieuMau, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonQuy, type DanhMuc, type NhomThuChi, type Quy, tuBang, tuDs } from '../../chung/danhMuc.ts';
import { Dong, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';

const inHoa = (s: string) => boDau(s).toUpperCase();
const taiKhoan = (f: BieuMau) =>
  f.gt.loai === 'ngan_hang' && (
    <>
      <O f={f} o="nganHang" nhan="Ngân hàng" batBuoc kieu="chon" luaChon={tuDs(Object.keys(NGAN_HANG))} khiDoi={(v) => v && !f.gt.ten && f.dat({ ten: v })} />
      <O f={f} o="soTaiKhoan" nhan="Số tài khoản" batBuoc />
      <O f={f} o="chuTaiKhoan" nhan="Tên chủ tài khoản" batBuoc chuan={inHoa} />
    </>
  );

export function FormQuy({ dm, dong }: { dm: DanhMuc; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtQuy,
    dau: { loai: dm.quy.some((q) => q.loai === 'tien_mat') ? 'ngan_hang' : 'tien_mat', ten: dm.quy.length ? '' : 'Tiền mặt', nganHang: null, soTaiKhoan: '', chuTaiKhoan: '', soDuDau: null as never, tuNgay: homNay },
    duong: '/quy/them',
    kiemThem: (gt) => ({ ten: gt.ten.trim() !== '' && dm.quy.some((q) => boDau(q.ten) === boDau(gt.ten.trim())) && CAU.trungQuy(gt.ten.trim()), tuNgay: gt.tuNgay > homNay && CAU.chuaToi }),
    xong: (_, dl) => {
      notification.success({ title: `Đã thêm quỹ ${dl.ten}`, description: `Số dư ban đầu ${dinhDangTien(dl.soDuDau)}` });
      dong();
    },
  });
  return (
    <HopForm f={f} ten="Thêm quỹ, tài khoản ngân hàng" nut="Lưu quỹ" dong={dong}>
      <Luoi>
        <O f={f} o="loai" nhan="Loại quỹ" batBuoc kieu="chon" luaChon={tuBang(LOAI_QUY_TIEN)} />
        <O f={f} o="ten" nhan="Tên quỹ" batBuoc />
        {taiKhoan(f)}
        <O f={f} o="soDuDau" nhan="Số dư ban đầu" batBuoc kieu="tien" />
        <O f={f} o="tuNgay" nhan="Tính từ ngày" batBuoc kieu="ngay" />
      </Luoi>
      <div>
        <Dong a="Hiện ở" b="Thu tiền, trả tiền, trả lương" />
        <Dong a="Tạo mã QR nhận tiền" b={f.gt.loai === 'ngan_hang' ? 'Có' : 'Không'} />
      </div>
    </HopForm>
  );
}

export function FormSuaQuy({ dm, cu, dong }: { dm: DanhMuc; cu: Quy; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtSuaQuy,
    dau: { id: cu.id, loai: cu.loai, ten: cu.ten, nganHang: cu.nganHang, soTaiKhoan: cu.soTaiKhoan ?? '', chuTaiKhoan: cu.chuTaiKhoan ?? '', hoatDong: cu.hoatDong },
    duong: '/quy/sua',
    kiemThem: (gt) => ({ ten: dm.quy.some((q) => q.id !== cu.id && boDau(q.ten) === boDau(gt.ten.trim())) && CAU.trungQuy(gt.ten.trim()) }),
    xong: (_, dl) => {
      notification.success({ title: `Đã lưu quỹ ${dl.ten}` });
      dong();
    },
  });
  return (
    <HopForm f={f} ten={`Sửa quỹ ${cu.ten}`} nut="Lưu quỹ" dong={dong}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên quỹ" batBuoc />
        {taiKhoan(f)}
        <O f={f} o="hoatDong" nhan="Đang dùng" con={(p) => <Switch id={p.id} checked={p.value} onChange={p.onChange} style={{ display: 'block', marginTop: 5 }} />} />
      </Luoi>
      <Dong a="Số dư hiện tại" tien={cu.soDu} />
    </HopForm>
  );
}

type KetQuaChuyen = { so: string; tu: { ten: string; con: number }; den: { ten: string; con: number } };

export function FormChuyen({ dm, dong, dau }: { dm: DanhMuc; dong: () => void; dau?: { denQuyId?: number; soTien?: number } }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtChuyenQuy, KetQuaChuyen>({
    schema: QtChuyenQuy,
    dau: { tuQuyId: dm.quy.find((q) => q.loai === 'tien_mat' && q.hoatDong)?.id ?? (null as never), denQuyId: dau?.denQuyId ?? (null as never), soTien: dau?.soTien ?? (null as never), phi: 0, lyDo: '' },
    duong: '/quy/chuyen',
    kiemThem: (gt) => {
      const tu = dm.quy.find((q) => q.id === gt.tuQuyId);
      const can = (gt.soTien ?? 0) + Math.max(0, gt.phi ?? 0);
      return { soTien: tu && can > tu.soDu && CAU.thieuTien(tu.ten, tu.soDu, can) };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã chuyển ${dinhDangTien(dl.soTien)}`, description: `Từ ${kq.tu.ten.toLowerCase() === 'tiền mặt' ? 'tiền mặt' : kq.tu.ten} sang ${kq.den.ten}.` });
      dong();
    },
  });
  const [tu, den] = [dm.quy.find((q) => q.id === f.gt.tuQuyId), dm.quy.find((q) => q.id === f.gt.denQuyId)];
  const [tien, phi] = [f.gt.soTien ?? 0, f.gt.phi ?? 0];
  return (
    <HopForm f={f} ten="Chuyển tiền giữa các quỹ" nut="Chuyển tiền" lam="chuyển" dong={dong}>
      <Luoi>
        <O f={f} o="tuQuyId" nhan="Từ quỹ" batBuoc kieu="chon" luaChon={chonQuy(dm.quy)} goiY={tu && `Đang có ${dinhDangTien(tu.soDu)}`} />
        <O f={f} o="denQuyId" nhan="Đến quỹ" batBuoc kieu="chon" luaChon={chonQuy(dm.quy)} goiY={den && `Đang có ${dinhDangTien(den.soDu)}`} />
        <O f={f} o="soTien" nhan="Số tiền" batBuoc kieu="tien" />
        <O f={f} o="phi" nhan="Phí ngân hàng" kieu="tien" />
        <O f={f} o="lyDo" nhan="Lý do" batBuoc rong={2} />
      </Luoi>
      {tu && den && tu.id !== den.id && tien > 0 && phi >= 0 && tien + phi <= tu.soDu && (
        <div>
          <Dong a={`${tu.ten} sau khi chuyển`} tien={tu.soDu - tien - phi} />
          <Dong a={`${den.ten} sau khi chuyển`} tien={den.soDu + tien} />
          <Dong a="Tổng quỹ" b={phi ? `Giảm ${dinhDangTien(phi)} tiền phí` : 'Không đổi'} />
        </div>
      )}
    </HopForm>
  );
}

/** Popup hủy: nêu rõ điều gì sẽ thay đổi, phải ghi lý do. Kế toán hủy thì chờ chủ gara duyệt. */
export function HopHuy({ duong, id, ten, nut, dong, xong, children, dsLyDo = LY_DO_HUY }: { duong: string; id: number; ten: string; nut: string; dong: () => void; xong?: () => void; children: ReactNode; dsLyDo?: string[] }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtHuy, { choDuyet?: number }>({
    schema: QtHuy,
    dau: { id, lyDo: null as never, ghiChu: '' },
    duong,
    xong: (kq) => {
      if (!kq.choDuyet) notification.success({ title: `Đã ${nut.charAt(0).toLowerCase()}${nut.slice(1)}` });
      xong?.();
      dong();
    },
  });
  return (
    <HopForm f={f} ten={ten} nut={nut} huy="Không hủy" lam="hủy" dong={dong} rong={520} nguyHiem>
      <div>{children}</div>
      <O f={f} o="lyDo" nhan="Lý do" batBuoc kieu="chon" luaChon={tuDs(dsLyDo)} />
      <O f={f} o="ghiChu" nhan="Ghi rõ thêm" />
    </HopForm>
  );
}

export function FormNhom({ dm, cu, dong }: { dm: DanhMuc; cu?: NhomThuChi; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtNhom,
    dau: { id: cu?.id ?? null, ten: cu?.ten ?? '', chieu: cu?.chieu ?? (null as never), mucBaoCao: cu?.mucBaoCao ?? (null as never), viDu: cu?.viDu ?? '', hoatDong: cu?.hoatDong ?? true },
    duong: '/nhom/luu',
    kiemThem: (gt) => ({ ten: gt.ten.trim() !== '' && dm.nhom.some((n) => n.id !== cu?.id && boDau(n.ten) === boDau(gt.ten.trim())) && CAU.trungNhom }),
    xong: (_, dl) => {
      notification.success({ title: `Đã lưu nhóm ${dl.ten}` });
      dong();
    },
  });
  const { chieu } = f.gt;
  return (
    <HopForm f={f} ten={cu ? `Sửa nhóm ${cu.ten}` : 'Thêm nhóm thu, nhóm chi'} nut="Lưu nhóm" dong={dong}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên nhóm" batBuoc />
        <O f={f} o="chieu" nhan="Loại" batBuoc kieu="chon" luaChon={[{ value: 'chi', label: 'Chi' }, { value: 'thu', label: 'Thu' }]} khiDoi={(v) => f.dat({ mucBaoCao: v === 'chi' ? 'chi_phi' : 'thu_khac' })} />
        <O f={f} o="mucBaoCao" nhan="Trong báo cáo lãi lỗ" batBuoc kieu="chon" rong={2} luaChon={[{ value: 'chi_phi', label: 'Chi phí vận hành', disabled: chieu === 'thu' }, { value: 'thu_khac', label: 'Thu nhập khác', disabled: chieu === 'chi' }, { value: 'khong', label: 'Không tính' }]} />
        <O f={f} o="viDu" nhan="Ví dụ hay gặp" kieu="dai" rong={2} goiY="Giúp AI chọn đúng nhóm" />
      </Luoi>
      <div>
        {chieu && <Dong a="Hiện khi" b={chieu === 'chi' ? 'Lập phiếu chi' : 'Lập phiếu thu'} />}
        <Dong a="Phiếu cũ" b="Không đổi" />
      </div>
    </HopForm>
  );
}

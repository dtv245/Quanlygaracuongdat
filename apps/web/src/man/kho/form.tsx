import { CAU, ganGiong, giaBanGoiY, dinhDangSoLuong, dinhDangTien, QtMatHang, QtQuyDoi, TEN_KHO } from '@garapro/core';
import { App } from 'antd';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { CHON_KHO, chonDonViHang, chonHang, type DanhMuc, type MatHang } from '../../chung/danhMuc.ts';
import { Dong, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { ChiXem } from '../khachXe/form.tsx';

type Dau = { ma?: string; ten?: string; kho?: MatHang['kho']; dvt?: string; giaVon?: number };

/** Mã tiếp theo của kho: PT-13 khi mã lớn nhất là PT-12. */
export function maTiepTheo(dm: DanhMuc, kho: MatHang['kho']): string {
  const dau = kho === 'son_go' ? 'SN' : 'PT';
  const lon = Math.max(0, ...dm.matHang.filter((m) => m.ma.startsWith(`${dau}-`)).map((m) => Number(m.ma.slice(3))));
  return `${dau}-${String(lon + 1).padStart(2, '0')}`;
}

export function FormMatHang({ dm, cu, dau = {}, dong, xong }: { dm: DanhMuc; cu?: MatHang; dau?: Dau; dong: () => void; xong?: (kq: { id: number }, dl: { dvt: string; giaVon: number }) => void }) {
  const { notification } = App.useApp();
  const heSo = dm.quyTac.heSoGiaBan;
  const f = useBieuMau<typeof QtMatHang, { id: number }>({
    schema: QtMatHang,
    dau: {
      id: cu?.id ?? null, ma: cu?.ma ?? dau.ma ?? '', ten: cu?.ten ?? dau.ten ?? '', kho: cu?.kho ?? dau.kho ?? (null as never), dvt: cu?.dvt ?? dau.dvt ?? (null as never), giaVon: cu?.giaVon ?? dau.giaVon ?? (null as never),
      giaBan: cu?.giaBan ?? (dau.giaVon === undefined ? (null as never) : giaBanGoiY(dau.giaVon, heSo)), tonToiThieu: cu?.tonToiThieu ?? null, viTri: cu?.viTri ?? '', hoatDong: cu?.hoatDong ?? true,
    },
    duong: '/mat-hang/luu',
    kiemThem: (gt) => {
      const m = dm.matHang.find((x) => x.id !== cu?.id && x.ma === gt.ma.trim().toUpperCase());
      return { ma: m && CAU.trungMa(m) };
    },
    canhBaoThem: (gt) => {
      const giong = gt.ten.trim().length > 2 && gt.ten !== cu?.ten ? dm.matHang.find((x) => x.id !== cu?.id && x.hoatDong && ganGiong(x.ten, gt.ten)) : undefined;
      return { ten: giong && CAU.ganGiong(giong), giaBan: typeof gt.giaBan === 'number' && gt.giaBan < gt.giaVon && CAU.banLo };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu ${dl.ma}, ${dl.ten}` });
      xong?.(kq, dl);
      dong();
    },
  });
  const daCoPhieu = Boolean(cu && (cu.nhap || cu.xuat || cu.ton));
  const goiY = typeof f.gt.giaVon === 'number' && f.gt.giaVon >= 0 ? giaBanGoiY(f.gt.giaVon, heSo) : null;
  return (
    <HopForm f={f} ten={cu ? `Sửa ${cu.ma}` : 'Mặt hàng trong kho'} nut="Lưu mặt hàng" dong={dong}>
      <Luoi>
        <O f={f} o="ma" nhan="Mã hàng" batBuoc chuan={(s) => s.trim().toUpperCase()} cho="Ví dụ: PT-12" tot={f.gt.ma !== '' && f.gt.ma !== cu?.ma && !f.moiLoi.ma && 'Chưa ai dùng'} />
        <O f={f} o="ten" nhan="Tên hàng" batBuoc />
        <O f={f} o="kho" nhan="Kho" batBuoc kieu="chon" luaChon={CHON_KHO} khoa={daCoPhieu} khiDoi={(v) => !f.gt.ma && f.dat({ ma: maTiepTheo(dm, v) })} />
        <O f={f} o="dvt" nhan="Đơn vị tính" batBuoc kieu="chon" luaChon={chonDonViHang(dm, cu?.dvt)} khoa={daCoPhieu} goiY={daCoPhieu && 'Đã có phiếu thì không đổi được'} />
        <O f={f} o="giaVon" nhan="Giá vốn" batBuoc kieu="tien" khoa={daCoPhieu} goiY={daCoPhieu && 'Lấy theo giá nhập mới nhất'}
          khiDoi={(v: number | null) => {
            // Giá bán đang theo gợi ý thì đổi theo giá vốn, người dùng đã tự sửa thì giữ nguyên.
            if (!cu && (f.gt.giaBan === null || f.gt.giaBan === goiY)) f.dat({ giaBan: v === null || v < 0 ? (null as never) : giaBanGoiY(v, heSo) });
          }} />
        <O f={f} o="giaBan" nhan="Giá bán" batBuoc kieu="tien" goiY={goiY !== null && goiY !== f.gt.giaBan && `Gợi ý ${dinhDangTien(goiY)}`} />
        <O f={f} o="tonToiThieu" nhan="Tồn tối thiểu" kieu="sl" hauTo={f.gt.dvt?.toLowerCase()} />
        <O f={f} o="viTri" nhan="Vị trí" cho="Ví dụ: Kệ A3" />
      </Luoi>
    </HopForm>
  );
}

export function FormQuyDoi({ dm, hang, dong, xong }: { dm: DanhMuc; hang?: MatHang; dong: () => void; xong?: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtQuyDoi, { giaMot: number }>({
    schema: QtQuyDoi,
    dau: { matHangId: hang?.id ?? (null as never), dvtMua: null as never, heSo: null as never, giaMua: null as never },
    duong: '/mat-hang/quy-doi',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const m = dm.matHang.find((x) => x.id === gt.matHangId);
      return { dvtMua: m && gt.dvtMua === m.dvt && CAU.khacDvt };
    },
    xong: () => {
      notification.success({ title: 'Đã lưu cách đổi đơn vị' });
      xong?.();
      dong();
    },
  });
  const m = dm.matHang.find((x) => x.id === f.gt.matHangId);
  const [kho, mua] = [m?.dvt.toLowerCase() ?? 'đơn vị kho', f.gt.dvtMua && f.gt.dvtMua !== m?.dvt ? String(f.gt.dvtMua).toLowerCase() : 'đơn vị mua'];
  const dienCu = (matHangId: number, dvtMua: string | null) => {
    const cu = dm.quyDoi.find((q) => q.matHangId === matHangId && (!dvtMua || q.dvtMua === dvtMua));
    if (cu) f.dat({ matHangId, dvtMua: cu.dvtMua, heSo: cu.heSo, giaMua: cu.giaMua });
  };
  const du = m && f.gt.heSo > 0 && f.gt.giaMua > 0;
  return (
    <HopForm f={f} ten="Đơn vị mua và đơn vị xuất" nut="Lưu cách đổi" dong={dong}>
      <Luoi>
        <O f={f} o="matHangId" nhan="Mặt hàng" batBuoc kieu="chon" luaChon={chonHang(dm.matHang)} khiDoi={(v) => dienCu(v, null)} />
        <ChiXem nhan="Đơn vị trong kho" gt={m?.dvt ?? 'Chọn mặt hàng trước'} />
        <O f={f} o="dvtMua" nhan="Đơn vị khi mua" batBuoc kieu="chon" luaChon={chonDonViHang(dm, f.gt.dvtMua)} khiDoi={(v) => m && dienCu(m.id, v)} />
        <O f={f} o="heSo" nhan={`1 ${mua} bằng mấy ${kho}`} batBuoc kieu="sl" />
        <O f={f} o="giaMua" nhan={`Giá mua 1 ${mua}`} batBuoc kieu="tien" />
      </Luoi>
      {du && (
        <div>
          <Dong a={`Mua 1 ${mua}, kho tăng`} b={`${dinhDangSoLuong(f.gt.heSo)} ${kho}`} />
          <Dong a={`Giá vốn 1 ${kho}`} b={dinhDangTien(Math.round((f.gt.giaMua * 1000) / f.gt.heSo))} dam />
        </div>
      )}
    </HopForm>
  );
}
export const tenKho = (k: MatHang['kho']) => TEN_KHO[k];

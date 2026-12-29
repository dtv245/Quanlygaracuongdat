import { CAU, chiSo, chuanBienSo, dinhDangDienThoai, dinhDangNgay, QtCongTyBh, QtDoiChu, QtGopKhach, QtKhach, QtKhachXe, QtXe } from '@garapro/core';
import { App, AutoComplete, Button } from 'antd';
import { type ReactNode, useState } from 'react';
import { useNavigate } from 'react-router';
import { type BieuMau, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonKhach, type DanhMuc, type Khach, type Xe } from '../../chung/danhMuc.ts';
import { Dong, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';

type Dong1<T> = { dm: DanhMuc; dong: () => void; xong?: (kq: T) => void };
export const vietBien = (s: string) => chuanBienSo(s) ?? s.trim().toUpperCase();

/** Khách khác đang dùng số điện thoại này. */
const trungSo = (dm: DanhMuc, so: unknown, tru?: number | null) => (typeof so === 'string' && chiSo(so).length === 10 ? dm.khach.find((k) => k.id !== tru && k.dienThoai === chiSo(so)) : undefined);
const xeTheoBien = (dm: DanhMuc, bien: unknown) => (typeof bien === 'string' ? dm.xe.find((x) => x.bienSo === chuanBienSo(bien)) : undefined);

/** Chọn loại xe trong danh mục, gõ loại mới cũng được. */
export const OLoaiXe = ({ f, dm, batBuoc = true, o = 'dongXe', nhan = 'Loại xe' }: { f: BieuMau; dm: DanhMuc; batBuoc?: boolean; o?: string; nhan?: string }) => (
  <O f={f} o={o} nhan={nhan} batBuoc={batBuoc}
    con={(p) => <AutoComplete id={p.id} style={{ width: '100%' }} status={p.status} value={p.value ?? ''} placeholder="Chọn" options={dm.dongXe.map((value) => ({ value }))} showSearch={{ filterOption: (tim, d) => String(d?.value).toLowerCase().includes(tim.toLowerCase()) }} onChange={p.onChange} onBlur={p.onBlur} />} />
);

export const OSoKhung = ({ f }: { f: BieuMau }) => <O f={f} o="soKhung" nhan="Số khung" goiY="Không có thì để trống" chuan={(s) => s.toUpperCase().replace(/\s/g, '')} />;

/** Ô chọn công ty bảo hiểm, thêm công ty mới ngay tại chỗ. */
export function OCongTyBh({ f, dm, o = 'congTyBhId' }: { f: BieuMau; dm: DanhMuc; o?: string }) {
  const [them, datThem] = useState(false);
  return (
    <>
      <O f={f} o={o} nhan="Công ty bảo hiểm" batBuoc kieu="chon" luaChon={dm.khach.filter((k) => k.loai === 'cong_ty_bh').map((k) => ({ value: k.id, label: k.ten }))} phai={<Button type="link" size="small" style={{ padding: 0 }} onClick={() => datThem(true)}>Thêm công ty</Button>} />
      {them && <FormCongTyBh dong={() => datThem(false)} xong={(kq) => f.datO(o, kq.id)} />}
    </>
  );
}

function OKhach({ f, dm, tru, nhan = ['Tên khách', 'Điện thoại'] }: { f: BieuMau; dm: DanhMuc; tru?: number | null; nhan?: [string, string] }) {
  const trung = trungSo(dm, f.gt.dienThoai, tru);
  return (
    <>
      <O f={f} o="ten" nhan={nhan[0]} batBuoc />
      <O f={f} o="dienThoai" nhan={nhan[1]} batBuoc tot={/^0\d{9}$/.test(chiSo(f.gt.dienThoai ?? '')) && !trung && 'Chưa có trong danh sách'} />
    </>
  );
}

/** Thêm khách kèm xe. Số điện thoại đã có hồ sơ thì dùng luôn hồ sơ đó. */
export function FormKhachXe({ dm, dong, xong, dau, chonSan }: Dong1<{ khachId: number; xeId: number }> & { dau?: { bienSo?: string }; chonSan?: Khach }) {
  const di = useNavigate();
  const { notification } = App.useApp();
  const tuKhach = (k: Khach) => ({ khachId: k.id, ten: k.ten, dienThoai: dinhDangDienThoai(k.dienThoai) });
  const f = useBieuMau<typeof QtKhachXe, { khachId: number; xeId: number }>({
    schema: QtKhachXe,
    dau: { khachId: null, bienSo: dau?.bienSo ?? '', dongXe: '', ten: '', dienThoai: '', soKm: null as never, soKhung: '', ...(chonSan ? tuKhach(chonSan) : {}) },
    duong: '/khach-xe/them',
    kiemThem: (gt) => {
      const [k, x] = [trungSo(dm, gt.dienThoai, gt.khachId), xeTheoBien(dm, gt.bienSo)];
      return { bienSo: x && CAU.trungBien(dm.khach.find((c) => c.id === x.khachId)?.ten ?? ''), dienThoai: k && CAU.trungSoDt(k.ten) };
    },
    xong: (kq, dl) => {
      notification.success({ title: 'Đã lưu khách và xe', description: `${dl.ten}, ${dl.bienSo}` });
      xong?.(kq);
      dong();
    },
  });
  const [k, x] = [trungSo(dm, f.gt.dienThoai, f.gt.khachId), xeTheoBien(dm, f.gt.bienSo)];
  return (
    <HopForm f={f} ten={chonSan ? `Thêm xe cho ${chonSan.ten}` : 'Khách hàng và xe'} nut="Lưu khách và xe" dong={dong}>
      <Luoi>
        <O f={f} o="bienSo" nhan="Biển số" batBuoc chuan={vietBien} phai={x && <Button type="link" size="small" style={{ padding: 0 }} onClick={() => { dong(); void di(`/khach-xe/xe/${x.id}`); }}>Mở hồ sơ</Button>} />
        <OLoaiXe f={f} dm={dm} />
        <OKhach f={f} dm={dm} tru={f.gt.khachId} nhan={['Tên chủ xe', 'Số điện thoại']} />
        {k && (
          <div style={{ gridColumn: 'span 2', marginTop: -8 }}>
            <Button size="small" onClick={() => f.dat(tuKhach(k))}>Dùng hồ sơ {k.ten}, thêm xe này</Button>
          </div>
        )}
        <O f={f} o="soKm" nhan="Số km" batBuoc kieu="tien" hauTo="km" />
        <OSoKhung f={f} />
      </Luoi>
    </HopForm>
  );
}

/** Sửa khách, hoặc thêm khách chưa có xe. */
export function FormKhach({ dm, dong, xong, cu }: Dong1<{ id: number }> & { cu?: Khach }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtKhach, { id: number }>({
    schema: QtKhach,
    dau: { id: cu?.id ?? null, ten: cu?.ten ?? '', dienThoai: dinhDangDienThoai(cu?.dienThoai), diaChi: cu?.diaChi ?? '', maSoThue: cu?.maSoThue ?? '', ghiChu: cu?.ghiChu ?? '' },
    duong: '/khach/luu',
    kiemThem: (gt) => {
      const k = trungSo(dm, gt.dienThoai, cu?.id);
      return { dienThoai: k && CAU.trungSoDt(k.ten) };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu khách ${dl.ten}` });
      xong?.(kq);
      dong();
    },
  });
  return (
    <HopForm f={f} ten={cu ? `Sửa khách ${cu.ten}` : 'Thêm khách'} nut="Lưu khách" dong={dong}>
      <Luoi>
        <OKhach f={f} dm={dm} tru={cu?.id} />
        <O f={f} o="maSoThue" nhan="Mã số thuế" />
        <O f={f} o="diaChi" nhan="Địa chỉ" rong={2} />
        <O f={f} o="ghiChu" nhan="Ghi chú" kieu="dai" rong={2} />
      </Luoi>
    </HopForm>
  );
}

export function FormCongTyBh({ dong, xong, cu }: { dong: () => void; xong?: (kq: { id: number }) => void; cu?: Khach }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtCongTyBh, { id: number }>({
    schema: QtCongTyBh,
    dau: { id: cu?.id ?? null, ten: cu?.ten ?? '', dienThoai: cu?.dienThoai ?? '', diaChi: cu?.diaChi ?? '', maSoThue: cu?.maSoThue ?? '' },
    duong: '/khach/luu-bao-hiem',
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu ${dl.ten}` });
      xong?.(kq);
      dong();
    },
  });
  return (
    <HopForm f={f} ten="Công ty bảo hiểm" nut="Lưu công ty" dong={dong} rong={560}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên công ty" batBuoc cho="Ví dụ: Bảo Việt Hưng Yên" />
        <O f={f} o="dienThoai" nhan="Điện thoại" batBuoc />
        <O f={f} o="maSoThue" nhan="Mã số thuế" />
        <O f={f} o="diaChi" nhan="Địa chỉ" />
      </Luoi>
    </HopForm>
  );
}

export function FormXe({ dm, xe, dong }: { dm: DanhMuc; xe: Xe; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtXe,
    dau: { id: xe.id, bienSo: xe.bienSo, dongXe: xe.dongXe, soKm: xe.soKm as never, soKhung: xe.soKhung ?? '' },
    duong: '/xe/luu',
    kiemThem: (gt) => {
      const x = xeTheoBien(dm, gt.bienSo);
      return { bienSo: x && x.id !== xe.id && CAU.trungBien(dm.khach.find((c) => c.id === x.khachId)?.ten ?? '') };
    },
    xong: () => {
      notification.success({ title: 'Đã lưu hồ sơ xe' });
      dong();
    },
  });
  return (
    <HopForm f={f} ten={`Sửa hồ sơ xe ${xe.bienSo}`} nut="Lưu hồ sơ" dong={dong}>
      <Luoi>
        <O f={f} o="bienSo" nhan="Biển số" batBuoc chuan={vietBien} />
        <OLoaiXe f={f} dm={dm} />
        <O f={f} o="soKm" nhan="Số km" batBuoc kieu="tien" hauTo="km" />
        <OSoKhung f={f} />
      </Luoi>
    </HopForm>
  );
}

export function FormDoiChu({ dm, xe, chuCu, dong }: { dm: DanhMuc; xe: Xe; chuCu: Khach; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const [them, datThem] = useState(false);
  const f = useBieuMau({
    schema: QtDoiChu,
    dau: { xeId: xe.id, khachId: null as never, tuNgay: homNay, noCu: null as never },
    duong: '/xe/doi-chu',
    kiemThem: (gt) => ({ khachId: gt.khachId === chuCu.id && CAU.khacChuCu, tuNgay: gt.tuNgay > homNay && CAU.chuaToi }),
    xong: () => {
      notification.success({ title: `${xe.bienSo} đã đổi chủ` });
      dong();
    },
  });
  const moi = dm.khach.find((k) => k.id === f.gt.khachId);
  return (
    <HopForm f={f} ten="Đổi chủ xe" nut="Lưu chủ mới" dong={dong}>
      <Luoi>
        <ChiXem nhan="Biển số" gt={xe.bienSo} phu={xe.dongXe} />
        <ChiXem nhan="Chủ cũ" gt={chuCu.ten} />
        <O f={f} o="khachId" nhan="Chủ mới" batBuoc kieu="chon" luaChon={chonKhach(dm.khach.filter((k) => k.loai !== 'cong_ty_bh'))} phai={<Button type="link" size="small" style={{ padding: 0 }} onClick={() => datThem(true)}>Thêm khách mới</Button>} />
        <O f={f} o="tuNgay" nhan="Từ ngày" batBuoc kieu="ngay" />
        <O f={f} o="noCu" nhan="Nợ cũ của xe" batBuoc kieu="chon" rong={2} luaChon={[{ value: 'chu_cu', label: `${chuCu.ten} vẫn trả` }, { value: 'chu_moi', label: `Chuyển cho ${moi && moi.id !== chuCu.id ? moi.ten : 'chủ mới'}` }]} />
      </Luoi>
      <div>
        <Dong a="Lịch sử sửa chữa" b="Giữ theo xe" />
        {moi && moi.id !== chuCu.id && <Dong a="Nhắc bảo dưỡng" b={`Gửi cho ${moi.ten}`} />}
      </div>
      {them && <FormKhach dm={dm} dong={() => datThem(false)} xong={(kq) => f.dat({ khachId: kq.id })} />}
    </HopForm>
  );
}

export const ChiXem = ({ nhan, gt, phu }: { nhan: string; gt: ReactNode; phu?: ReactNode }) => (
  <div>
    <div style={{ height: 22, marginBottom: 6 }}>{nhan}</div>
    <div style={{ minHeight: 32, padding: '4px 11px', background: '#f5f5f5', border: '1px solid #d9d9d9', borderRadius: 6, boxSizing: 'border-box' }}>{gt}</div>
    {phu && <div style={{ fontSize: 13, color: '#595959', marginTop: 4 }}>{phu}</div>}
  </div>
);

export function FormGop({ dm, dong }: { dm: DanhMuc; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtGopKhach,
    dau: { giuId: null as never, gopId: null as never, dienThoai: null as never, diaChi: null },
    duong: '/khach/gop',
    xong: () => {
      notification.success({ title: 'Đã gộp thành một hồ sơ' });
      dong();
    },
  });
  const [giu, gop] = [dm.khach.find((k) => k.id === f.gt.giuId), dm.khach.find((k) => k.id === f.gt.gopId)];
  const hai = [giu, gop].filter((k): k is Khach => Boolean(k));
  const rieng = (ds: (string | null)[]) => [...new Set(ds.filter((s): s is string => Boolean(s)))];
  const soXe = (k?: Khach) => dm.xe.filter((x) => x.khachId === k?.id).length;
  const dt = rieng(hai.map((k) => k.dienThoai));
  const dc = rieng(hai.map((k) => k.diaChi));
  return (
    <HopForm f={f} ten="Gộp khách bị trùng" nut="Gộp thành một" dong={dong} lam="gộp">
      <Luoi>
        <O f={f} o="giuId" nhan="Khách giữ lại" batBuoc kieu="chon" luaChon={chonKhach(dm.khach)} khiDoi={() => f.dat({ dienThoai: null as never, diaChi: null })} goiY={giu && `${soXe(giu)} xe`} />
        <O f={f} o="gopId" nhan="Khách gộp vào" batBuoc kieu="chon" luaChon={chonKhach(dm.khach)} khiDoi={() => f.dat({ dienThoai: null as never, diaChi: null })} goiY={gop && gop.id !== giu?.id && (giu?.dienThoai === gop.dienThoai ? 'Cùng số điện thoại' : `${soXe(gop)} xe`)} />
        <O f={f} o="dienThoai" nhan="Số điện thoại dùng" batBuoc kieu="chon" luaChon={dt.map((value) => ({ value, label: dinhDangDienThoai(value) }))} />
        <O f={f} o="diaChi" nhan="Địa chỉ dùng" kieu="chon" luaChon={dc.map((value) => ({ value, label: value }))} khoa={!dc.length} />
      </Luoi>
      {giu && gop && giu.id !== gop.id && (
        <div>
          <Dong a="Xe sau khi gộp" b={`${soXe(giu) + soXe(gop)} xe`} />
          <Dong a="Công nợ" b="Cộng lại" />
          <Dong a="Nhật ký" b="Ghi lại hai hồ sơ trước khi gộp" />
        </div>
      )}
    </HopForm>
  );
}
export const tuNgayDen = (tu: string, den: string | null) => (den ? `${dinhDangNgay(tu)} đến ${dinhDangNgay(den)}` : `Từ ${dinhDangNgay(tu)}`);

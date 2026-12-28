import {
  CAU, CAU_MUA, congNgay, cong, dinhDangNgayNgan, dinhDangSo, dinhDangSoLuong, dinhDangTien, type Kho, QtChuyenKho, QtGiaBan, QtKiemKe, QtTraXuong, QtXuatKho, TEN_KHO, thanhTien, thuongDau, TINH_TRANG_TRA, trungDong,
} from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Select } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { OChonHang } from '../../chung/chonHang.tsx';
import { chonHang, chonNhanVien, CHON_KHO, type DanhMuc, type MatHang, tuBang } from '../../chung/danhMuc.ts';
import { Dong, KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { FormNhanVien } from '../nhanVien/form.tsx';
import { useXeOXuong } from '../tiepNhan/chung.tsx';

const sl = dinhDangSoLuong;
const dvt = (m: { dvt: string }) => m.dvt.toLowerCase();

/** Nút thêm nhân viên ngay trong form, khi danh sách còn trống. */
function useThemNguoi(dm: DanhMuc, chon: (id: number) => void) {
  const [mo, datMo] = useState(false);
  return [
    dm.nhanVien.some((n) => n.hoatDong) ? undefined : <Button type="link" size="small" style={{ padding: 0 }} onClick={() => datMo(true)}>Thêm nhân viên</Button>,
    mo && <FormNhanVien dong={() => datMo(false)} xong={(kq) => chon(kq.id)} />,
  ] as const;
}

type DongXuat = { matHangId: number | null; soLuong: number | null };

/** Vật tư chỉ xuất cho xe đang ở xưởng, hoặc dùng chung. */
export function FormXuatKho({ dm, hang, dong }: { dm: DanhMuc; hang?: MatHang | undefined; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const { data: oXuong } = useXeOXuong();
  const f = useBieuMau<typeof QtXuatKho, { id: number; so: string; giaVon: number }>({
    schema: QtXuatKho,
    dau: { nguoiNhanId: null as never, dungCho: null as never, ngay: homNay, ghiChu: '', dong: [{ matHangId: hang?.id ?? null, soLuong: hang ? 1000 : null }] as never },
    duong: '/kho/xuat',
    hoiMayChu: true,
    kiemThem: (gt) => ({
      ngay: gt.ngay > homNay && CAU.chuaToi,
      ...Object.fromEntries((gt.dong as DongXuat[]).flatMap((d, i) => {
        const m = dm.matHang.find((x) => x.id === d.matHangId);
        if (!m) return [];
        const [trung, can] = [trungDong(gt.dong as DongXuat[], i), d.soLuong ?? 0];
        return [
          [`dong.${i}.matHangId`, trung ? CAU_MUA.trungDong(m.ma, trung) : undefined],
          [`dong.${i}.soLuong`, can > m.ton ? CAU_MUA.khoThieu(sl(m.ton), sl(can - m.ton)) : can > m.ton - m.giu ? CAU_MUA.khoGiu(sl(m.ton), sl(m.giu)) : undefined],
        ];
      })),
    }),
    xong: (kq) => {
      notification.success({ title: `Đã xuất kho ${kq.so}`, description: `Giá vốn ${dinhDangTien(kq.giaVon)}.`, btn: <Button size="small" href={`/in/phieu-xuat/${kq.id}`} target="_blank">In phiếu xuất</Button> });
      dong();
    },
  });
  const [nutThem, popup] = useThemNguoi(dm, (id) => f.datO('nguoiNhanId', id));
  const ds = f.gt.dong as DongXuat[];
  const m = (i: number) => dm.matHang.find((x) => x.id === ds[i]?.matHangId);
  const tien = (i: number) => thanhTien(Math.max(0, ds[i]?.soLuong ?? 0), m(i)?.giaVon ?? 0);
  const x = dm.xe.find((c) => `xe:${c.id}` === f.gt.dungCho);
  const o = (i: number, cot: string, ten: string) => ({ f, o: `dong.${i}.${cot}`, nhan: `Dòng ${i + 1}, ${ten}`, anNhan: true });
  return (
    <HopForm f={f} ten="Xuất kho nội bộ" nut="Xuất kho" lam="xuất" dong={dong} rong={980}>
      <Luoi cot={3}>
        <O f={f} o="nguoiNhanId" nhan="Người nhận" batBuoc kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} phai={nutThem} />
        <O f={f} o="dungCho" nhan="Dùng cho xe" batBuoc kieu="chon" luaChon={[{ value: 'chung', label: 'Dùng chung' }, ...(oXuong ?? []).map((c) => ({ value: `xe:${c.xeId}`, label: `${c.bienSo}, ${c.dongXe}` }))]} goiY={oXuong && !oXuong.length && 'Chưa có xe nào ở xưởng'} />
        <O f={f} o="ngay" nhan="Ngày xuất" batBuoc kieu="ngay" />
      </Luoi>
      <BangNhap f={f} dongMoi={() => ({ matHangId: null, soLuong: null })} nutThem="Thêm món"
        cot={[
          { ten: 'Hàng', rong: 280, o: (i) => <OChonHang {...o(i, 'matHangId', 'mặt hàng')} ds={dm.matHang} khiDoi={() => ds[i]?.soLuong === null && f.datO(`dong.${i}.soLuong`, 1000)} /> },
          { ten: 'Đang còn', rong: 90, phai: true, o: (i) => { const h = m(i); return h && <span>{sl(h.ton)}{h.giu > 0 && <span style={{ display: 'block', fontSize: 13, lineHeight: '18px' }}>giữ {sl(h.giu)}</span>}</span>; } },
          { ten: 'Số lượng', rong: 175, phai: true, o: (i) => { const h = m(i); const n = ds[i]?.soLuong ?? 0; return <O {...o(i, 'soLuong', 'số lượng')} kieu="sl" tot={h && n > 0 && n <= h.ton - h.giu && `Sau khi xuất còn ${sl(h.ton - n)}`} />; } },
          { ten: 'ĐVT', rong: 70, o: (i) => m(i)?.dvt },
          { ten: 'Giá vốn', rong: 100, phai: true, o: (i) => (m(i) ? dinhDangSo(m(i)?.giaVon ?? 0) : '') },
          { ten: 'Thành tiền', rong: 110, phai: true, o: (i) => (m(i) ? <b>{dinhDangSo(tien(i))}</b> : '') },
        ]} />
      <O f={f} o="ghiChu" nhan="Ghi chú" cho="Ví dụ: trét tai xe trước" />
      <KhoiKq><Dong a={x ? `Giá vốn tính vào xe ${x.bienSo}` : 'Giá vốn xuất dùng'} tien={cong(ds, (d) => tien(ds.indexOf(d)))} dam /></KhoiKq>
      {popup}
    </HopForm>
  );
}

export type PhieuXuat = {
  id: number; so: string; ngay: string; nguoiNhanId: number; nguoiNhan: string; nguoiLap: string; xeId: number | null; bienSo: string | null; ghiChu: string | null; trangThai: 'da_ghi' | 'da_huy'; giaVon: number;
  dong: { id: number; matHangId: number; ma: string; ten: string; dvt: string; kho: Kho; soLuong: number; giaVon: number; daTra: number; thanhTien: number }[];
  traLai: { id: number; so: string; ngay: string; ten: string; dvt: string; soLuong: number; tinhTrang: keyof typeof TINH_TRANG_TRA; nguoiTra: string }[];
};
export const usePhieuXuat = () => useQuery({ queryKey: ['phieu-xuat'], queryFn: () => lay<PhieuXuat[]>('/kho/phieu-xuat') });

export function FormTraLai({ dm, ds, phieu, dong }: { dm: DanhMuc; ds: PhieuXuat[]; phieu: PhieuXuat; dong: () => void }) {
  const { notification } = App.useApp();
  const con = (p: PhieuXuat | undefined) => (p?.dong ?? []).filter((d) => d.soLuong > d.daTra);
  const f = useBieuMau<typeof QtTraXuong, { so: string; giamGiaVon: number }>({
    schema: QtTraXuong,
    dau: { xuatKhoId: phieu.id, dongId: con(phieu).length === 1 ? (con(phieu)[0]?.id as number) : (null as never), soLuong: null as never, tinhTrang: null as never, nguoiTraId: phieu.nguoiNhanId },
    duong: '/kho/tra-lai',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const d = ds.find((p) => p.id === gt.xuatKhoId)?.dong.find((x) => x.id === gt.dongId);
      return { soLuong: d && (gt.soLuong ?? 0) > d.soLuong && CAU_MUA.chiXuat(sl(d.soLuong), d.dvt) };
    },
    xong: (kq, dl) => {
      notification.success({ title: dl.tinhTrang === 'hong' ? `Đã ghi vật tư hỏng, ${kq.so}` : `Đã nhập lại kho, ${kq.so}` });
      dong();
    },
  });
  const p = ds.find((x) => x.id === f.gt.xuatKhoId);
  const d = p?.dong.find((x) => x.id === f.gt.dongId);
  const m = dm.matHang.find((x) => x.id === d?.matHangId);
  const n = f.gt.soLuong ?? 0;
  const duoc = d && m && n > 0 && n <= d.soLuong - d.daTra;
  return (
    <HopForm f={f} ten="Thợ trả lại vật tư thừa" nut={f.gt.tinhTrang === 'hong' ? 'Ghi đã hỏng' : 'Nhập lại kho'} dong={dong}>
      <Luoi>
        <O f={f} o="xuatKhoId" nhan="Phiếu xuất" batBuoc kieu="chon" rong={2} khiDoi={() => f.dat({ dongId: null as never })}
          luaChon={ds.filter((x) => x.trangThai === 'da_ghi' && con(x).length > 0).map((x) => ({ value: x.id, label: `${x.so}, ${x.bienSo ? `xe ${x.bienSo}` : 'dùng chung'}` }))} />
        <O f={f} o="dongId" nhan="Mặt hàng" batBuoc kieu="chon" luaChon={con(p).map((x) => ({ value: x.id, label: `${x.ma}, ${thuongDau(x.ten)}` }))} tot={d && `Đã xuất ${sl(d.soLuong)} ${dvt(d)}${d.daTra ? `, đã trả ${sl(d.daTra)}` : ''}`} />
        <O f={f} o="soLuong" nhan="Số lượng trả lại" batBuoc kieu="sl" hauTo={d && dvt(d)} />
        <O f={f} o="tinhTrang" nhan="Tình trạng" batBuoc kieu="chon" luaChon={tuBang(TINH_TRANG_TRA)} />
        <O f={f} o="nguoiTraId" nhan="Người trả" batBuoc kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} />
      </Luoi>
      {duoc && f.gt.tinhTrang && (
        <KhoiKq>
          {f.gt.tinhTrang === 'hong' ? <Dong a={`Kho ${m.ma}`} b="Không cộng lại, vì đã hỏng" /> : (
            <>
              <Dong a={`Kho ${m.ma}`} b={`từ ${sl(m.ton)} lên ${sl(m.ton + n)} ${dvt(m)}`} />
              <Dong a={p?.bienSo ? `Giá vốn của xe ${p.bienSo} giảm` : 'Giá vốn xuất dùng giảm'} tien={thanhTien(n, d.giaVon)} />
            </>
          )}
        </KhoiKq>
      )}
    </HopForm>
  );
}

export function FormChuyenKho({ dm, dong }: { dm: DanhMuc; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtChuyenKho, { so: string }>({
    schema: QtChuyenKho,
    dau: { tuKho: null as never, denKho: null as never, matHangId: null as never, soLuong: null as never, nguoiChuyenId: null as never, ghiChu: '' },
    duong: '/kho/chuyen',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const m = dm.matHang.find((x) => x.id === gt.matHangId);
      const con = m && gt.tuKho ? m.tonKho[gt.tuKho] : 0;
      return { soLuong: m && gt.tuKho && (gt.soLuong ?? 0) > con && `${TEN_KHO[gt.tuKho]} còn ${sl(con)} ${dvt(m)}, thiếu ${sl((gt.soLuong ?? 0) - con)}` };
    },
    xong: (kq) => {
      notification.success({ title: `Đã chuyển kho ${kq.so}`, description: 'Tổng tồn và giá vốn không đổi.' });
      dong();
    },
  });
  const [nutThem, popup] = useThemNguoi(dm, (id) => f.datO('nguoiChuyenId', id));
  const { tuKho, denKho } = f.gt;
  const m = dm.matHang.find((x) => x.id === f.gt.matHangId);
  const n = f.gt.soLuong ?? 0;
  return (
    <HopForm f={f} ten="Chuyển hàng giữa hai kho" nut="Chuyển kho" lam="chuyển" dong={dong}>
      <Luoi>
        <O f={f} o="tuKho" nhan="Từ kho" batBuoc kieu="chon" luaChon={CHON_KHO} khiDoi={(v) => f.dat({ denKho: v === 'son_go' ? 'phu_tung' : 'son_go', matHangId: null as never })} />
        <O f={f} o="denKho" nhan="Đến kho" batBuoc kieu="chon" luaChon={CHON_KHO} />
        <O f={f} o="matHangId" nhan="Mặt hàng" batBuoc kieu="chon" luaChon={chonHang(tuKho ? dm.matHang.filter((x) => x.tonKho[tuKho] > 0) : dm.matHang)} tot={m && tuKho && `${TEN_KHO[tuKho]} còn ${sl(m.tonKho[tuKho])} ${dvt(m)}`} />
        <O f={f} o="soLuong" nhan="Số lượng" batBuoc kieu="sl" hauTo={m && dvt(m)} />
        <O f={f} o="nguoiChuyenId" nhan="Người chuyển" batBuoc kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} phai={nutThem} />
        <O f={f} o="ghiChu" nhan="Ghi chú" />
      </Luoi>
      {m && tuKho && denKho && tuKho !== denKho && n > 0 && n <= m.tonKho[tuKho] && (
        <KhoiKq>
          <Dong a={TEN_KHO[tuKho]} b={`từ ${sl(m.tonKho[tuKho])} còn ${sl(m.tonKho[tuKho] - n)} ${dvt(m)}`} />
          <Dong a={TEN_KHO[denKho]} b={`từ ${sl(m.tonKho[denKho])} lên ${sl(m.tonKho[denKho] + n)} ${dvt(m)}`} />
          <Dong a="Tổng tồn và giá vốn" b="Không đổi" />
        </KhoiKq>
      )}
      {popup}
    </HopForm>
  );
}

export function FormGiaBan({ dm, hang, dong }: { dm: DanhMuc; hang?: MatHang | undefined; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtGiaBan,
    dau: { matHangId: hang?.id ?? (null as never), giaMoi: null as never, tuNgay: homNay, lyDo: '' },
    duong: '/mat-hang/gia-ban',
    kiemThem: (gt) => ({ tuNgay: gt.tuNgay < homNay && CAU_MUA.tuHomNay }),
    canhBaoThem: (gt) => {
      const m = dm.matHang.find((x) => x.id === gt.matHangId);
      return { giaMoi: m && gt.giaMoi > 0 && gt.giaMoi < m.giaVon && CAU_MUA.thapHonVon(m.giaVon, gt.giaMoi * 10 >= m.giaVon) };
    },
    xong: (_, dl) => {
      const m = dm.matHang.find((x) => x.id === dl.matHangId);
      notification.success({ title: `Đã lưu giá mới của ${m?.ma}`, description: dl.tuNgay > homNay ? `Áp dụng từ ${dinhDangNgayNgan(dl.tuNgay)}, đến hôm đó phần mềm tự đổi.` : `${m?.ten}: ${dinhDangTien(dl.giaMoi)}.` });
      dong();
    },
  });
  const m = dm.matHang.find((x) => x.id === f.gt.matHangId);
  return (
    <HopForm f={f} ten="Sửa giá bán" nut="Lưu giá mới" dong={dong}>
      <Luoi>
        <O f={f} o="matHangId" nhan="Mặt hàng" batBuoc kieu="chon" rong={2} luaChon={chonHang(dm.matHang)} />
        <ChiXem nhan="Giá vốn hiện tại" so={m?.giaVon} />
        <ChiXem nhan="Giá bán cũ" so={m?.giaBan} />
        <O f={f} o="giaMoi" nhan="Giá bán mới" batBuoc kieu="tien" />
        <O f={f} o="tuNgay" nhan="Áp dụng từ" batBuoc kieu="ngay" goiY={f.gt.tuNgay === homNay && <Button type="link" size="small" style={{ padding: 0, height: 20 }} onClick={() => f.datO('tuNgay', congNgay(homNay, 1))}>Từ ngày mai</Button>} />
        <O f={f} o="lyDo" nhan="Lý do" rong={2} />
      </Luoi>
      {m && f.gt.giaMoi > 0 && (
        <KhoiKq sai={f.gt.giaMoi < m.giaVon}>
          <Dong a={`Lãi mỗi ${dvt(m)}, trước công thợ`} b={`từ ${dinhDangSo(m.giaBan - m.giaVon)} ${f.gt.giaMoi >= m.giaBan ? 'lên' : 'xuống'} ${dinhDangTien(f.gt.giaMoi - m.giaVon)}`} />
          <Dong a="Báo giá đã gửi khách" b="Giữ giá cũ" />
        </KhoiKq>
      )}
    </HopForm>
  );
}
const ChiXem = ({ nhan, so }: { nhan: string; so: number | undefined }) => (
  <div>
    <div style={{ height: 22, marginBottom: 6 }}>{nhan}</div>
    <div title="Không sửa tay được" style={{ lineHeight: '30px', padding: '0 11px', border: '1px solid #d9d9d9', borderRadius: 6, background: '#fafafa' }}>{so === undefined ? '\u00a0' : dinhDangTien(so)}</div>
  </div>
);

export function FormKiemKe({ dm, ngayGanNhat, dong }: { dm: DanhMuc; ngayGanNhat: string | null; dong: () => void }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  const { data: so } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  const f = useBieuMau<typeof QtKiemKe, { id: number; so: string }>({
    schema: QtKiemKe,
    dau: { kho: null as never, demGi: 'tat_ca', hang: [], ngay: homNay, nguoiDemId: null as never, anSo: true },
    duong: '/kiem-ke/tao',
    hoiMayChu: true,
    kiemThem: (gt) => ({ ngay: gt.ngay > homNay && CAU.chuaToi }),
    xong: (kq) => void di(`/kho/kiem-ke/${kq.id}`),
  });
  const [nutThem, popup] = useThemNguoi(dm, (id) => f.datO('nguoiDemId', id));
  const { kho } = f.gt;
  const hang = dm.matHang.filter((m) => (!kho || kho === 'ca_hai' ? m.hoatDong || m.ton !== 0 : (m.kho === kho && m.hoatDong) || m.tonKho[kho] !== 0));
  return (
    <HopForm f={f} ten="Tạo đợt kiểm kê" nut="Bắt đầu đếm" dong={dong}>
      <Luoi>
        <O f={f} o="kho" nhan="Kho cần đếm" batBuoc kieu="chon" luaChon={[{ value: 'ca_hai', label: 'Cả hai kho' }, ...CHON_KHO]} />
        <O f={f} o="demGi" nhan="Đếm hàng nào" batBuoc kieu="chon" luaChon={[{ value: 'tat_ca', label: `Mọi mặt hàng, ${hang.length} món` }, { value: 'chon', label: `Chọn từng món, ${f.gt.hang?.length ?? 0} món` }]} />
        {f.gt.demGi === 'chon' && <O f={f} o="hang" nhan="Các món cần đếm" batBuoc rong={2} con={(p) => <Select mode="multiple" id={p.id} status={p.status} style={{ width: '100%' }} placeholder="Gõ mã hoặc tên hàng" value={(p.value as number[]) ?? []} options={chonHang(hang)} optionFilterProp="label" onChange={p.onChange} onBlur={p.onBlur} />} />}
        <O f={f} o="ngay" nhan="Ngày đếm" batBuoc kieu="ngay" goiY={ngayGanNhat && `Lần chỉnh kho gần nhất ngày ${dinhDangNgayNgan(ngayGanNhat)}`} />
        <O f={f} o="nguoiDemId" nhan="Người đếm" batBuoc kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} phai={nutThem} />
        <O f={f} o="anSo" nhan="Số trên sổ" batBuoc kieu="chon" rong={2} luaChon={[{ value: true as never, label: 'Ẩn khi đếm' }, { value: false as never, label: 'Hiện khi đếm' }]} />
      </Luoi>
      <KhoiKq>
        <Dong a="Mã đợt" b={so?.KK ?? ''} />
        <Dong a="Trong lúc đếm" b="Vẫn bán hàng được, phần mềm tự trừ" />
      </KhoiKq>
      {popup}
    </HopForm>
  );
}

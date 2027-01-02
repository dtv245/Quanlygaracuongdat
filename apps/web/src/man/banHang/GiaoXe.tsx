import { boDau, CAU_BAN, cong, congThangNgay, dinhDangDienThoai, dinhDangNgay, dinhDangSo, dinhDangTien, gioThu, lucTu, ngayGioCua, PHU_TUNG_CU, QtGiaoXe, thuongDau } from '@garapro/core';
import { App, AutoComplete, Button, Checkbox, Flex, Input } from 'antd';
import { useState } from 'react';
import type { Tep } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { tuBang } from '../../chung/danhMuc.ts';
import { KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { bayGio } from '../../chung/phien.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import type { ChiTietDon } from './chung.tsx';

/** "Đã thu 500.000 đ, ghi nợ 4.350.000 đ" */
export function cauThanhToan(d: ChiTietDon): { cau: string; thieu: number } {
  const thieu = cong(d.khoan.filter((k) => !k.hanTra), (k) => k.con);
  const no = cong(d.khoan.filter((k) => k.hanTra), (k) => k.con);
  const daThu = d.daTra;
  return { thieu, cau: thieu ? `Còn thiếu ${dinhDangTien(thieu)}` : [daThu > 0 && `Đã thu ${dinhDangTien(daThu)}`, no > 0 && `${daThu > 0 ? 'ghi' : 'Ghi'} nợ ${dinhDangTien(no)}`].filter(Boolean).join(', ') || 'Không phải thu' };
}

export function GiaoXe({ d, kiem, nhacKm, dong }: { d: ChiTietDon; kiem: string[]; nhacKm: number | null; dong: () => void }) {
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>([]);
  const [luc] = useState(() => ngayGioCua(bayGio()));
  const lucNhan = d.baoGia ? d.baoGia.soKm : (d.xe?.soKm ?? null);
  // Lần này không ghi số km lúc nhận thì so với số km của lần trước.
  const lanTruoc = d.xe?.soKm ?? null;
  const loiSoKm = (km: number) => (lucNhan !== null ? km < lucNhan && CAU_BAN.kmGiao(dinhDangSo(lucNhan)) : lanTruoc !== null && km < lanTruoc && CAU_BAN.lanTruocKm(dinhDangSo(lanTruoc)));
  const tt = cauThanhToan(d);
  const dungChu = (ten: unknown) => typeof ten === 'string' && ten.trim() !== '' && boDau(ten.trim()) === boDau(d.chuXe.ten);
  const f = useBieuMau<typeof QtGiaoXe, { id: number; so: string }>({
    schema: QtGiaoXe,
    dau: { donBanId: d.id, nguoiNhan: '', dienThoaiNhan: '', soKm: null, luc, phuTungCu: null as never, kiemTra: kiem, tepIds: [] },
    duong: '/don-ban/giao-xe',
    doi: (gt) => ({ ...gt, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => ({
      dienThoaiNhan: Boolean(gt.nguoiNhan?.trim()) && !dungChu(gt.nguoiNhan) && !gt.dienThoaiNhan?.trim() && CAU_BAN.khachKhac,
      soKm: gt.soKm === null || gt.soKm === undefined ? 'Nhập số km trên đồng hồ' : loiSoKm(gt.soKm),
      luc: Boolean(gt.luc) && (lucTu(gt.luc) > bayGio() + 60_000 ? CAU_BAN.chuaToiGio : Boolean(d.don.thuLuc) && gt.luc < ngayGioCua(d.don.thuLuc as number) && CAU_BAN.truocGioThu(gioThu(d.don.thuLuc as number, gt.luc))),
      thanhToan: tt.thieu > 0 && CAU_BAN.chuaGiaoDuoc,
    }),
    canhBaoThem: (gt) => ({ soKm: typeof gt.soKm === 'number' && lucNhan !== null && gt.soKm - lucNhan > 50 && `Tăng ${dinhDangSo(gt.soKm - lucNhan)} km so với lúc nhận. Kiểm tra lại.` }),
    xong: (kq) => {
      notification.success({ title: `Đã giao xe ${d.bienSo ?? ''}`, description: 'Xe rời danh sách đang ở xưởng.', btn: <Button size="small" href={`/in/giao-xe/${d.id}`} target="_blank">In phiếu giao xe {kq.so}</Button> });
      window.open(`/in/giao-xe/${d.id}`, '_blank');
      dong();
    },
  });
  const ngayGiao = f.gt.luc?.slice(0, 10);
  const coBh = d.dong.filter((x) => x.baoHanhThang > 0);
  const daKiem = f.gt.kiemTra ?? [];
  return (
    <HopForm f={f} ten="Giao xe cho khách" nut="Xác nhận đã giao xe" dong={dong}>
      <Luoi>
        <O f={f} o="nguoiNhan" nhan="Người nhận xe" batBuoc tot={dungChu(f.gt.nguoiNhan) && 'Đúng chủ xe'} goiY={`Chủ xe: ${d.chuXe.ten}`}
          con={(p) => <AutoComplete id={p.id} style={{ width: '100%' }} status={p.status} value={p.value} options={[{ value: d.chuXe.ten, label: `${d.chuXe.ten}, chủ xe` }]} onChange={p.onChange} onBlur={p.onBlur} placeholder="Chưa nhập" />} />
        <O f={f} o="dienThoaiNhan" nhan="Điện thoại người nhận" batBuoc={Boolean(f.gt.nguoiNhan) && !dungChu(f.gt.nguoiNhan)} goiY={dungChu(f.gt.nguoiNhan) && dinhDangDienThoai(d.chuXe.dienThoai)} />
        <O f={f} o="soKm" nhan="Số km lúc giao" batBuoc kieu="tien" hauTo="km" goiY={lucNhan !== null ? `Lúc nhận ${dinhDangSo(lucNhan)} km` : lanTruoc !== null && `Lần trước ${dinhDangSo(lanTruoc)} km`} />
        <O f={f} o="luc" nhan="Thời điểm giao" batBuoc kieu="ngayGio" />
        <O f={f} o="phuTungCu" nhan="Phụ tùng cũ" batBuoc kieu="chon" luaChon={tuBang(PHU_TUNG_CU)} />
        <O f={f} o="thanhToan" nhan="Thanh toán" batBuoc con={(p) => <Input id={p.id} disabled value={tt.cau} status={p.status} />} />
        <O f={f} o="tepIds" nhan="Ảnh lúc giao xe" rong={2} con={(p) => <TaiTep anhXe id={p.id} ds={tep} doi={(ds) => { datTep(ds); f.dat({ tepIds: ds.map((t) => t.id) }); }} />} />
      </Luoi>
      <Flex vertical gap={6}><b>Kiểm tra trước khi giao</b>{d.kiemGiao.map((k) => <Checkbox key={k} checked={daKiem.includes(k)} onChange={(e) => f.dat({ kiemTra: e.target.checked ? [...daKiem, k] : daKiem.filter((x) => x !== k) })}>{k}</Checkbox>)}</Flex>
      {(coBh.length > 0 || nhacKm) && ngayGiao && (
        <KhoiKq>
          {coBh.map((x) => <div key={x.id}>Bảo hành {thuongDau(x.ten)} đến {dinhDangNgay(congThangNgay(ngayGiao, x.baoHanhThang))}</div>)}
          {nhacKm && <div>Nhắc bảo dưỡng khi xe đi đến {dinhDangSo(nhacKm)} km</div>}
        </KhoiKq>
      )}
    </HopForm>
  );
}

import { CAU, CAU_THU, dinhDangTien, LOAI_THU, type LoaiThu, QtThuKhac, QtThuMotDon } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Modal, Select } from 'antd';
import { type ReactNode, useState } from 'react';
import { hoi, lay, type Tep } from '../../chung/api.ts';
import { type BieuMau, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonQuySoDu, type DanhMuc, tuBang } from '../../chung/danhMuc.ts';
import { Dong, KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { loiPin, OMatKhauDoiNgay } from '../../chung/matKhau6So.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { quyThu } from '../banHang/chung.tsx';
import { useBaoGia } from '../baoGia/chung.tsx';
import { HopNhanCoc } from '../baoGia/hopKhach.tsx';
import type { Khoan } from '../congNo/CongNo.tsx';
import { chonNhomTay, type docDien } from './chung.tsx';

type Chung = { dm: DanhMuc; dong: () => void; chonLoai: ReactNode; /** Các ô AI đã điền sẵn. */ dien?: ReturnType<typeof docDien> | undefined; /** Ngày thu chọn sẵn, khi đang sửa sổ của một ngày cũ. */ ngay?: string | undefined };
const TEN = 'Lập phiếu thu';

/** Lập phiếu thu: tiền của đơn phải gắn vào đơn, tiền cọc gắn vào báo giá, chỉ thu khác mới tự chọn nhóm. */
export function FormThu({ dm, dong, dau = 'don', ngay, dien }: { dm: DanhMuc; dong: () => void; dau?: LoaiThu; ngay?: string; dien?: ReturnType<typeof docDien> }) {
  const [loai, datLoai] = useState<LoaiThu>(dau);
  const chonLoai = (
    <div>
      <label htmlFor="loai-thu" style={{ display: 'block', height: 22, marginBottom: 6 }}>Thu về việc gì <span aria-hidden style={{ color: '#cf1322' }}>*</span></label>
      <Select id="loai-thu" style={{ width: '100%' }} value={loai} options={tuBang(LOAI_THU)} onChange={(v) => datLoai(v as LoaiThu)} />
    </div>
  );
  if (loai === 'don') return <ThuDon dm={dm} dong={dong} chonLoai={chonLoai} ngay={ngay} />;
  if (loai === 'dat_coc') return <ThuCoc dm={dm} dong={dong} chonLoai={chonLoai} />;
  return <ThuKhac dm={dm} dong={dong} chonLoai={chonLoai} ngay={dien?.ngay ?? ngay} dien={dien} />;
}

/** Các ô giống nhau của mọi phiếu thu: quỹ, ngày, mã giao dịch. */
function OQuyThu({ f, dm }: { f: BieuMau; dm: DanhMuc }) {
  const { homNay } = usePhien();
  const q = dm.quy.find((x) => x.id === f.gt.quyId);
  return (
    <>
      <O f={f} o="quyId" nhan="Thu vào quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(quyThu(dm))} />
      <O f={f} o="ngay" nhan="Ngày thu" batBuoc kieu="ngay" />
      <OMatKhauDoiNgay f={f} hien={Boolean(f.gt.ngay) && f.gt.ngay < homNay} />
      {q?.loai === 'ngan_hang' && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" batBuoc chuan={(s) => s.toUpperCase().replace(/\s/g, '')} tot={Boolean(f.gt.maGiaoDich) && f.xem !== null && !f.moiLoi.maGiaoDich && 'Chưa dùng lần nào'} />}
    </>
  );
}
const loiQuyThu = (dm: DanhMuc, homNay: string) => (gt: { ngay: string; quyId: number; maGiaoDich?: string | null | undefined; matKhau?: string | null | undefined }) => ({
  ngay: gt.ngay > homNay && CAU.chuaToi,
  matKhau: loiPin(gt, Boolean(gt.ngay) && gt.ngay < homNay),
  maGiaoDich: dm.quy.find((q) => q.id === gt.quyId)?.loai === 'ngan_hang' && !gt.maGiaoDich?.trim() && 'Nhập mã giao dịch sau khi thấy tiền về tài khoản',
});
const OAnh = ({ f, tep, datTep }: { f: BieuMau; tep: Tep[]; datTep: (ds: Tep[]) => void }) => (
  <O f={f} o="tepIds" nhan="Ảnh chứng từ" rong={2} con={(p) => <TaiTep id={p.id} ds={tep} doi={(ds) => { datTep(ds); f.dat({ tepIds: ds.map((t) => t.id) }); }} />} />
);

function useBaoThu() {
  const { notification } = App.useApp();
  return (kq: { id: number; so: string }, soTien: number, moTa: string) =>
    notification.success({ title: `Đã lưu phiếu thu ${kq.so}, ${dinhDangTien(soTien)}`, description: moTa, btn: <Button size="small" href={`/in/phieu/${kq.id}`} target="_blank">In phiếu thu</Button> });
}

function ThuDon({ dm, dong, chonLoai, ngay }: Chung) {
  const { homNay } = usePhien();
  const bao = useBaoThu();
  const [tep, datTep] = useState<Tep[]>([]);
  const { data: no } = useQuery({ queryKey: ['cong-no'], queryFn: () => lay<Khoan[]>('/cong-no') });
  const ds = (no ?? []).filter((k) => k.so === 'phai_thu');
  const loiQuy = loiQuyThu(dm, homNay);
  const f = useBieuMau<typeof QtThuMotDon, { id: number; so: string; don: string; conNo: number }>({
    schema: QtThuMotDon,
    dau: { khoanId: null as never, soTien: null as never, quyId: null as never, ngay: ngay ?? homNay, matKhau: '', maGiaoDich: '', nguoiNop: '', lyDo: '', tepIds: [] },
    duong: '/thu-chi/thu-don',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const k = ds.find((x) => x.id === gt.khoanId);
      return { ...loiQuy(gt), soTien: k && (gt.soTien ?? 0) > k.con && CAU_THU.donChiCon(k.con, gt.soTien), ...(k && gt.ngay < k.ngay ? { ngay: CAU_THU.truocBan(k.gocSo, k.ngay) } : {}) };
    },
    xong: (kq, dl) => {
      bao(kq, dl.soTien, kq.conNo ? `Đơn ${kq.don} còn nợ ${dinhDangTien(kq.conNo)}.` : `Đơn ${kq.don} đã trả đủ.`);
      dong();
    },
  });
  const k = ds.find((x) => x.id === f.gt.khoanId);
  const q = dm.quy.find((x) => x.id === f.gt.quyId);
  const soTien = f.gt.soTien ?? 0;
  return (
    <HopForm f={f} ten={TEN} nut="Lưu phiếu thu" dong={dong}>
      {chonLoai}
      <Luoi>
        <O f={f} o="khoanId" nhan="Đơn bán" batBuoc kieu="chon" rong={2} luaChon={ds.map((x) => ({ value: x.id, label: `${x.gocSo}, ${x.ten}, còn ${dinhDangTien(x.con)}`, tim: `${x.gocSo} ${x.ten} ${x.bienSo ?? ''}` }))} goiY="Chỉ hiện đơn còn nợ"
          khiDoi={(id) => { const x = ds.find((y) => y.id === id); if (x) f.dat({ soTien: x.con, nguoiNop: x.ten, lyDo: x.gocLoai === 'don_ban' ? `Trả tiền đơn ${x.gocSo}` : `Trả khoản ${x.gocSo.charAt(0).toLowerCase()}${x.gocSo.slice(1)}` }); }} />
        <O f={f} o="soTien" nhan="Số tiền" batBuoc kieu="tien" tot={k && soTien === k.con && 'Thu đủ đơn này'} />
        <OQuyThu f={f} dm={dm} />
        <O f={f} o="nguoiNop" nhan="Người nộp" />
        <O f={f} o="lyDo" nhan="Lý do" batBuoc rong={2} />
        <OAnh f={f} tep={tep} datTep={datTep} />
      </Luoi>
      {k && q && soTien > 0 && soTien <= k.con && (
        <KhoiKq>
          <Dong a={`${q.ten} sau khi thu`} tien={q.soDu + soTien} />
          <Dong a={`Đơn ${k.gocSo}`} b={soTien === k.con ? 'Đã trả đủ' : `Còn nợ ${dinhDangTien(k.con - soTien)}`} />
          <Dong a="Khách còn nợ gara giảm" tien={soTien} />
        </KhoiKq>
      )}
    </HopForm>
  );
}

function ThuKhac({ dm, dong, chonLoai, ngay, dien }: Chung) {
  const { homNay } = usePhien();
  const bao = useBaoThu();
  const [tep, datTep] = useState<Tep[]>([]);
  const f = useBieuMau<typeof QtThuKhac, { id: number; so: string; quy: { ten: string; con: number } }>({
    schema: QtThuKhac,
    dau: { nhomId: (dien?.nhomId ?? null) as never, ngay: ngay ?? homNay, matKhau: '', soTien: (dien?.soTien ?? null) as never, quyId: (dien?.quyId ?? null) as never, maGiaoDich: '', nguoiNop: dien?.nguoiNhan ?? '', lyDo: dien?.lyDo ?? '', tepIds: [] },
    duong: '/thu-chi/thu',
    hoiMayChu: true,
    kiemThem: loiQuyThu(dm, homNay),
    xong: (kq, dl) => {
      bao(kq, dl.soTien, `${kq.quy.ten} có ${dinhDangTien(kq.quy.con)}.`);
      dong();
    },
  });
  const n = dm.nhom.find((x) => x.id === f.gt.nhomId);
  const q = dm.quy.find((x) => x.id === f.gt.quyId);
  return (
    <HopForm f={f} ten={TEN} nut="Lưu phiếu thu" dong={dong}>
      {chonLoai}
      <Luoi>
        <O f={f} o="nhomId" nhan="Nhóm thu" batBuoc kieu="chon" luaChon={chonNhomTay(dm, 'thu')} goiY="Tiền bán hàng thì chọn Khách trả tiền đơn ở trên" />
        <O f={f} o="soTien" nhan="Số tiền" batBuoc kieu="tien" />
        <OQuyThu f={f} dm={dm} />
        <O f={f} o="nguoiNop" nhan="Người nộp" />
        <O f={f} o="lyDo" nhan="Lý do" batBuoc rong={2} />
        <OAnh f={f} tep={tep} datTep={datTep} />
      </Luoi>
      {n && q && (f.gt.soTien ?? 0) > 0 && (
        <KhoiKq>
          <Dong a={`${q.ten} sau khi thu`} tien={q.soDu + f.gt.soTien} />
          <Dong a="Tính vào báo cáo" b={n.mucBaoCao === 'thu_khac' ? 'Thu nhập khác' : 'Không tính vào lãi lỗ'} />
        </KhoiKq>
      )}
    </HopForm>
  );
}

type BgTom = { id: number; so: string; khach: string; bienSo: string | null; tong: number; trangThai: string; don: { id: number } | null };
/** Tiền cọc phải gắn vào báo giá. Chọn báo giá xong thì mở đúng form nhận cọc của báo giá đó. */
function ThuCoc({ dm, dong, chonLoai }: Chung) {
  const { homNay } = usePhien();
  const [id, datId] = useState<number | null>(null);
  const { data } = useQuery({ queryKey: ['bao-gia', homNay.slice(0, 7)], queryFn: () => lay<{ ds: BgTom[] }>(hoi('/bao-gia', { thang: homNay.slice(0, 7) })) });
  const { data: d } = useBaoGia(id);
  if (d) return <HopNhanCoc d={d} dm={dm} dong={dong} />;
  const ds = (data?.ds ?? []).filter((b) => !b.don && ['da_duyet', 'cho_hang'].includes(b.trangThai));
  return (
    <Modal open width={640} title={TEN} onCancel={dong} mask={{ closable: false }} footer={<Button onClick={dong}>Hủy</Button>}>
      <Luoi cot={1} style={{ paddingTop: 8 }}>
        {chonLoai}
        <div>
          <label htmlFor="bao-gia-coc" style={{ display: 'block', height: 22, marginBottom: 6 }}>Báo giá <span aria-hidden style={{ color: '#cf1322' }}>*</span></label>
          <Select id="bao-gia-coc" style={{ width: '100%' }} placeholder="Chọn báo giá nhận cọc" showSearch={{ optionFilterProp: 'label' }} loading={id !== null} value={id ?? undefined} onChange={datId}
            options={ds.map((b) => ({ value: b.id, label: [b.so, b.khach, b.bienSo, dinhDangTien(b.tong)].filter(Boolean).join(', ') }))} notFoundContent="Không có báo giá nào khách đã duyệt mà chưa lên đơn" />
        </div>
      </Luoi>
    </Modal>
  );
}

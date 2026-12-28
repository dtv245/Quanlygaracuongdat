import {
  CACH_TRA_NCC, CAU, CAU_MUA, chiaTien, cong, dinhDangNgay, dinhDangSoLuong, dinhDangTien, LY_DO_HUY_MUA, LY_DO_TRA_NCC, QtHuyPhieuMua, QtTraHangNcc, QtTraNcc, QtTraPhieuMua, thanhTien, thuongDau,
} from '@garapro/core';
import { App } from 'antd';
import { useState } from 'react';
import type { Tep } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonQuySoDu, type DanhMuc, tuBang, tuDs } from '../../chung/danhMuc.ts';
import { Cau, Dong, KhoiKq, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { type ChiTietMua, chonCachTra, slDvt } from './chung.tsx';

type DongTra = { cach: number | 'ghi_no' | 'tra_truoc' | null; soTien: number | null; maGiaoDich: string | null; hanTra: string | null };

/** Trả tiền một phiếu mua. Một phiếu trả được bằng nhiều cách, phần chưa trả thì ghi nợ. */
export function FormTraPhieu({ dm, d, dong }: { dm: DanhMuc; d: ChiTietMua; dong: () => void }) {
  const { notification } = App.useApp();
  const con = d.khoan?.conNo ?? 0;
  const quyDau = dm.quy.find((q) => q.hoatDong && q.soDu >= con) ?? dm.quy.find((q) => q.hoatDong);
  const f = useBieuMau<typeof QtTraPhieuMua, { daTra: number; conNo: number }>({
    schema: QtTraPhieuMua,
    dau: { phieuMuaId: d.phieu.id, dong: [{ cach: quyDau?.id ?? (null as never), soTien: con, maGiaoDich: null, hanTra: null }] },
    duong: '/mua-hang/tra-tien',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const chia = cong(gt.dong as DongTra[], (x) => x.soTien ?? 0);
      return {
        dong: chia < con ? CAU_MUA.conThieu(con - chia) : chia > con && CAU_MUA.chiaThua(chia - con),
        ...Object.fromEntries((gt.dong as DongTra[]).flatMap((x, i) => {
          const q = dm.quy.find((y) => y.id === x.cach);
          return [[`dong.${i}.cach`, q && (x.soTien ?? 0) > q.soDu ? CAU_MUA.quyThieu(q.soDu) : undefined], [`dong.${i}.maGiaoDich`, q?.loai === 'ngan_hang' && !x.maGiaoDich ? CAU_MUA.thieuMaGd : undefined]];
        })),
      };
    },
    xong: (kq) => {
      notification.success({ title: `Đã trả ${dinhDangTien(kq.daTra)}`, description: kq.conNo ? `Còn nợ ${dinhDangTien(kq.conNo)}.` : 'Phiếu này đã trả đủ.' });
      dong();
    },
  });
  const ds = f.gt.dong as DongTra[];
  const chia = cong(ds, (x) => x.soTien ?? 0);
  const quy = (x: DongTra) => dm.quy.find((q) => q.id === x.cach);
  const thieu = () => ({ cach: 'ghi_no', soTien: Math.max(0, con - chia) || null, maGiaoDich: null, hanTra: d.khoan?.hanTra ?? null });
  return (
    <HopForm f={f} ten="Trả tiền phiếu mua" nut="Xác nhận trả tiền" dong={dong} rong={860}>
      <span>{`Phiếu ${d.phieu.so}, ${d.ncc.ten}, tổng ${dinhDangTien(d.tong)}, còn nợ ${dinhDangTien(con)}. Một phiếu trả được bằng nhiều cách`}</span>
      <BangNhap f={f} dongMoi={thieu} nutThem="Thêm cách trả"
        cot={[
          { ten: 'Cách trả', rong: 260, o: (i) => <O f={f} o={`dong.${i}.cach`} nhan={`Dòng ${i + 1}, cách trả`} anNhan kieu="chon" luaChon={chonCachTra(dm, d.traTruoc)} khiDoi={(v) => f.datO(`dong.${i}`, { ...ds[i], cach: v, maGiaoDich: null, hanTra: v === 'ghi_no' ? (d.khoan?.hanTra ?? null) : null })} /> },
          { ten: 'Số tiền', rong: 160, phai: true, o: (i) => <O f={f} o={`dong.${i}.soTien`} nhan={`Dòng ${i + 1}, số tiền`} anNhan kieu="tien" /> },
          {
            ten: 'Thông tin kèm theo', rong: 240,
            o: (i) => {
              const x = ds[i];
              if (x?.cach === 'ghi_no') return <O f={f} o={`dong.${i}.hanTra`} nhan={`Dòng ${i + 1}, hạn trả`} anNhan kieu="ngay" cho="Hạn trả" />;
              if (x && quy(x)?.loai === 'ngan_hang') return <O f={f} o={`dong.${i}.maGiaoDich`} nhan={`Dòng ${i + 1}, mã giao dịch`} anNhan cho="Mã giao dịch" chuan={(s) => s.toUpperCase().replace(/\s/g, '')} tot={x.maGiaoDich && f.xem !== null && !f.moiLoi[`dong.${i}.maGiaoDich`] && 'Chưa dùng lần nào'} />;
              return null;
            },
          },
        ]} />
      <KhoiKq sai={chia !== con}>
        {chia === con ? (
          <>
            {ds.map((x, i) => (
              // oxlint-disable-next-line react/no-array-index-key -- dòng nhập chỉ có thứ tự
              <Dong key={i} a={x.cach === 'ghi_no' ? 'Ghi vào nợ phải trả' : x.cach === 'tra_truoc' ? 'Dùng tiền trả trước' : `${quy(x)?.ten ?? 'Quỹ'} giảm`} tien={x.soTien ?? 0} />
            ))}
            <Dong a="Chênh lệch" tien={0} dam />
          </>
        ) : (
          <>
            <Dong a="Còn nợ" tien={con} />
            <Dong a="Đã chia" tien={chia} />
            <Dong a={chia < con ? 'Còn thiếu' : 'Chia thừa'} tien={Math.abs(con - chia)} dam mau={MAU.do} />
          </>
        )}
      </KhoiKq>
    </HopForm>
  );
}

export type KhoanTra = { khoanId: number; gocSo: string; hanTra: string | null; con: number };

/** Trả tiền nhà cung cấp, một lần cho nhiều phiếu. Phiếu đến hạn trước được trả trước, sửa lại từng dòng được. */
export function FormTraNcc({ dm, ncc, no, dong }: { dm: DanhMuc; ncc: { id: number; ten: string }; no: KhoanTra[]; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>([]);
  const dangNo = cong(no, (k) => k.con);
  const chiaTheo = (soTien: number) => {
    const { chia } = chiaTien(Math.max(0, soTien), no.map((k) => k.con));
    return no.map((k, i) => ({ khoanId: k.khoanId, soTien: chia[i] ?? 0 }));
  };
  const f = useBieuMau<typeof QtTraNcc, { so: string; conNo: number }>({
    schema: QtTraNcc,
    dau: { nccId: ncc.id, soTien: null as never, quyId: null as never, ngay: homNay, maGiaoDich: '', chia: chiaTheo(0), tepIds: [] },
    duong: '/ncc/tra-tien',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => {
      const q = dm.quy.find((x) => x.id === gt.quyId);
      const chia = cong(gt.chia, (c) => c.soTien ?? 0);
      const soTien = gt.soTien ?? 0;
      return {
        soTien: soTien > dangNo && CAU_MUA.nhieuHonNo(dangNo),
        quyId: q && soTien > q.soDu && CAU_MUA.traNccThieu(q.ten, q.soDu),
        maGiaoDich: q?.loai === 'ngan_hang' && !gt.maGiaoDich && CAU_MUA.thieuMaGd,
        ngay: gt.ngay > homNay && CAU.chuaToi,
        ...Object.fromEntries(gt.chia.map((c, i) => [`chia.${i}.soTien`, (c.soTien ?? 0) > (no[i]?.con ?? 0) ? CAU_MUA.hetNo(no[i]?.con ?? 0) : undefined])),
        chia: soTien > 0 && soTien <= dangNo && (chia > soTien ? CAU_MUA.chiaThua(chia - soTien) : chia < soTien && CAU_MUA.chuaChia(soTien - chia)),
      };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã trả ${dinhDangTien(dl.soTien)} cho ${ncc.ten}`, description: `Phiếu chi ${kq.so}. ${kq.conNo ? `Còn nợ ${dinhDangTien(kq.conNo)}.` : 'Đã hết nợ.'}` });
      dong();
    },
  });
  const q = dm.quy.find((x) => x.id === f.gt.quyId);
  const soTien = f.gt.soTien ?? 0;
  return (
    <HopForm f={f} ten={`Trả tiền ${ncc.ten}`} nut="Xác nhận trả tiền" dong={dong} rong={760}>
      <Luoi>
        <O f={f} o="soTien" nhan="Số tiền trả" batBuoc kieu="tien" goiY={`Đang nợ ${dinhDangTien(dangNo)}`} khiDoi={(v) => f.dat({ chia: chiaTheo(v ?? 0) })} />
        <O f={f} o="quyId" nhan="Trả từ" batBuoc kieu="chon" luaChon={chonQuySoDu(dm.quy)} tot={q && soTien > 0 && soTien <= q.soDu && `Còn ${dinhDangTien(q.soDu)}, đủ`} />
        <O f={f} o="ngay" nhan="Ngày trả" batBuoc kieu="ngay" />
        {q?.loai === 'ngan_hang' && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" batBuoc chuan={(s) => s.toUpperCase().replace(/\s/g, '')} tot={f.gt.maGiaoDich && f.xem !== null && !f.moiLoi.maGiaoDich && 'Chưa dùng lần nào'} />}
      </Luoi>
      <BangNhap f={f} o="chia"
        cot={[
          { ten: 'Phiếu', rong: 90, o: (i) => no[i]?.gocSo },
          { ten: 'Hạn trả', rong: 110, o: (i) => (no[i]?.hanTra ? dinhDangNgay(no[i].hanTra) : 'Chưa có hạn') },
          { ten: 'Còn nợ', rong: 120, phai: true, o: (i) => dinhDangTien(no[i]?.con ?? 0) },
          { ten: 'Trả lần này', rong: 170, phai: true, o: (i) => <O f={f} o={`chia.${i}.soTien`} nhan={`${no[i]?.gocSo}, trả lần này`} anNhan kieu="tien" tot={(f.gt.chia[i]?.soTien ?? 0) > 0 && f.gt.chia[i]?.soTien === no[i]?.con && 'Trả hết phiếu này'} /> },
          { ten: 'Còn lại', rong: 120, phai: true, o: (i) => dinhDangTien(Math.max(0, (no[i]?.con ?? 0) - (f.gt.chia[i]?.soTien ?? 0))) },
        ]} />
      <div>
        <label htmlFor="uy-nhiem-chi" style={{ display: 'block', marginBottom: 6 }}>Ảnh ủy nhiệm chi, biên nhận</label>
        <TaiTep id="uy-nhiem-chi" ds={tep} doi={datTep} />
      </div>
      {soTien > 0 && soTien <= dangNo && (
        <KhoiKq>
          {q && soTien <= q.soDu && <Dong a={`${q.ten} sau khi trả`} tien={q.soDu - soTien} />}
          <Dong a="Còn nợ sau lần trả này" tien={dangNo - soTien} dam mau={dangNo > soTien ? MAU.cam : undefined} />
        </KhoiKq>
      )}
    </HopForm>
  );
}

export function FormTraHang({ dm, d, dong }: { dm: DanhMuc; d: ChiTietMua; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>([]);
  const f = useBieuMau<typeof QtTraHangNcc, { so: string }>({
    schema: QtTraHangNcc,
    dau: { phieuMuaId: d.phieu.id, dongId: null as never, soLuong: null as never, lyDo: null as never, ghiChu: '', cachXuLy: null as never, quyId: null, ngay: homNay, tepIds: [] },
    duong: '/mua-hang/tra-hang',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => {
      const x = d.dong.find((y) => y.id === gt.dongId);
      return { soLuong: x && (gt.soLuong ?? 0) > x.daNhan && CAU_MUA.chiNhap(dinhDangSoLuong(x.daNhan), x.dvt), ngay: gt.ngay > homNay && CAU.chuaToi };
    },
    xong: (kq) => {
      notification.success({ title: `Đã trả hàng, phiếu ${kq.so}` });
      dong();
    },
  });
  const x = d.dong.find((y) => y.id === f.gt.dongId);
  const m = dm.matHang.find((y) => y.id === x?.matHangId);
  const tra = x ? (f.gt.soLuong ?? 0) * (x.heSo / 1000) : 0;
  const tien = x ? thanhTien(f.gt.soLuong ?? 0, x.donGia, x.giam) : 0;
  const q = dm.quy.find((y) => y.id === f.gt.quyId);
  return (
    <HopForm f={f} ten="Trả hàng nhà cung cấp" nut="Xác nhận trả hàng" dong={dong}>
      <span>{`${d.phieu.so}, ${d.ncc.ten}`}</span>
      <Luoi>
        <O f={f} o="dongId" nhan="Mặt hàng" batBuoc kieu="chon" luaChon={d.dong.filter((y) => y.daNhan > 0).map((y) => ({ value: y.id, label: `${y.ma}, ${y.ten}` }))} tot={m && `Kho còn ${slDvt(m.ton, m.dvt)}`} />
        <O f={f} o="soLuong" nhan="Số lượng trả" batBuoc kieu="sl" hauTo={x?.dvt.toLowerCase()} />
        <O f={f} o="lyDo" nhan="Lý do" batBuoc kieu="chon" luaChon={tuDs(LY_DO_TRA_NCC)} />
        <O f={f} o="cachXuLy" nhan="Cách xử lý" batBuoc kieu="chon" luaChon={tuBang(CACH_TRA_NCC)} khiDoi={(v) => v !== 'nhan_tien' && f.dat({ quyId: null })} />
        {f.gt.cachXuLy === 'nhan_tien' && <O f={f} o="quyId" nhan="Nhận tiền vào" batBuoc kieu="chon" luaChon={chonQuySoDu(dm.quy)} />}
        <O f={f} o="ngay" nhan="Ngày trả" batBuoc kieu="ngay" />
        <O f={f} o="ghiChu" nhan="Ghi rõ thêm" cho="Ví dụ: nứt chân đèn" />
        <div>
          <label htmlFor="anh-loi" style={{ display: 'block', height: 22, marginBottom: 6 }}>Ảnh hàng lỗi</label>
          <TaiTep id="anh-loi" ds={tep} doi={datTep} nhanFile="image/*" />
        </div>
      </Luoi>
      {x && m && f.xem !== null && tra > 0 && (
        <KhoiKq>
          <Dong a={`Kho ${m.ma}`} b={`từ ${dinhDangSoLuong(m.ton)} còn ${slDvt(m.ton - tra, m.dvt)}`} />
          {f.gt.cachXuLy === 'tru_no' && <Dong a={`Nợ ${d.ncc.ten}`} b={`từ ${dinhDangTien(d.noNcc)} còn ${dinhDangTien(d.noNcc - tien)}`} />}
          {q && <Dong a={`${q.ten} tăng`} tien={tien} />}
          {f.gt.cachXuLy === 'doi' && <Dong a="Công nợ" b="Không đổi, chờ giao cái khác" />}
        </KhoiKq>
      )}
    </HopForm>
  );
}

export function FormHuyMua({ dm, d, dong }: { dm: DanhMuc; d: ChiTietMua; dong: () => void }) {
  const { notification } = App.useApp();
  const daTra = cong(d.lanTra.filter((l) => l.ctLoai !== 'bu_tra_truoc'), (l) => l.soTien);
  const daNhap = d.phieu.trangThai === 'da_nhap';
  const f = useBieuMau<typeof QtHuyPhieuMua, { so: string; choDuyet?: number }>({
    schema: QtHuyPhieuMua,
    dau: { id: d.phieu.id, lyDo: null as never, tienDaTra: null, ghiChu: '' },
    duong: '/mua-hang/huy',
    hoiMayChu: true,
    kiemThem: (gt) => ({ tienDaTra: daTra > 0 && !gt.tienDaTra && CAU_MUA.thieuNoiNhanTien }),
    xong: (kq) => {
      if (!kq.choDuyet) notification.success({ title: `Đã hủy phiếu mua ${kq.so}`, description: 'Số phiếu vẫn giữ, ghi Đã hủy.' });
      dong();
    },
  });
  const quyCu = [...new Set(d.lanTra.flatMap((l) => l.quy.map((q) => q.id)))];
  const [loiPhieu, conNguyen] = [f.moiLoi.id, daNhap && f.xem !== null && !f.moiLoi.id];
  return (
    <HopForm f={f} ten="Hủy phiếu mua" nut="Hủy phiếu mua" huy="Không hủy" lam="hủy" nguyHiem dong={dong}>
      <div>
        <b>{`${d.phieu.so}, ${d.ncc.ten}, ${daNhap ? 'đã nhập kho' : 'chờ giao'}`}</b>
        {loiPhieu ? <Cau>{loiPhieu}</Cau> : conNguyen && <Cau k="tot">Hàng còn nguyên trong kho</Cau>}
      </div>
      <Luoi>
        <O f={f} o="lyDo" nhan="Lý do hủy" batBuoc kieu="chon" luaChon={tuDs(LY_DO_HUY_MUA)} />
        {daTra > 0
          ? <O f={f} o="tienDaTra" nhan="Tiền đã trả" batBuoc kieu="chon" luaChon={[...chonQuySoDu(dm.quy).map((x) => ({ ...x, label: `Nhận lại vào ${x.tim}` })), { value: 'tra_truoc', label: 'Giữ làm tiền trả trước' }]} goiY={`Đã trả ${dinhDangTien(daTra)}`} />
          : <div><div style={{ height: 22, marginBottom: 6 }}>Tiền đã trả</div><div style={{ lineHeight: '32px' }}>Chưa trả đồng nào</div></div>}
        <O f={f} o="ghiChu" nhan="Ghi chú" kieu="dai" rong={2} />
      </Luoi>
      {!loiPhieu && (
        <KhoiKq>
          {daNhap ? <Dong a="Kho trừ lại" b={d.dong.filter((x) => x.daNhan > 0).map((x) => `${dinhDangSoLuong(x.daNhan)} ${thuongDau(x.ten)}`).join(', ')} /> : <Dong a="Kho" b="Không đổi, hàng chưa về" />}
          {(d.khoan?.conNo ?? 0) > 0 && <Dong a={`Nợ ${d.ncc.ten} giảm`} tien={d.khoan?.conNo ?? 0} />}
          {daTra > 0 && f.gt.tienDaTra && <Dong a={f.gt.tienDaTra === 'tra_truoc' ? 'Tiền trả trước tăng' : `${dm.quy.find((q) => q.id === f.gt.tienDaTra)?.ten ?? 'Quỹ'} ${quyCu.length === 1 && quyCu[0] === f.gt.tienDaTra ? 'cộng lại' : 'tăng'}`} tien={daTra} />}
          <Dong a={`Số phiếu ${d.phieu.so}`} b="Giữ lại, ghi Đã hủy" />
        </KhoiKq>
      )}
    </HopForm>
  );
}

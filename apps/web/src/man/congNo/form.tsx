import {
  AI_CHIU_CHENH, CAU, CAU_THU, chiaTien, chiSo, cong, congNgay, dinhDangDienThoai, dinhDangNgay, dinhDangTien, GIAY_TO_BH, GIONG_TIN, type GiongTin, LY_DO_DOI_HAN, LY_DO_GIAM_NO, ngayCua, QtDoiHan, QtGiamNo, QtGiayToBh, QtHenNhac, QtHoSoBh, QtNhacNo, QtThuNo, thuongDau, tinNhacNo, XU_LY_THUA,
} from '@garapro/core';
import { DeleteOutlined, PlusOutlined, SendOutlined } from '@ant-design/icons';
import { Alert, App, Button, Checkbox, Flex, Input, Radio, Tag, Typography } from 'antd';
import { useState } from 'react';
import type { Tep } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonQuySoDu, type DanhMuc, tuDs } from '../../chung/danhMuc.ts';
import { Cau, Dong, KhoiKq, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { loiPin, OMatKhauDoiNgay } from '../../chung/matKhau6So.tsx';
import { useAi, useTinhTrangAi } from '../../chung/oAi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { quyThu } from '../banHang/chung.tsx';
import { useMoZalo } from '../baoGia/hopKhach.tsx';
import { daGhiNo, type HoSoBh, type KhachNo, type KhoanKhach } from './chung.tsx';

type Chung = { d: KhachNo; dong: () => void };
const khoaNgay = (k: KhoanKhach) => (k.quaHan !== null && k.quaHan > 0 ? `quá hạn ${k.quaHan} ngày` : 'chưa đến hạn');
const keDon = (k: KhoanKhach) => `${k.so}, còn ${dinhDangTien(k.con)}`;

// ---------- Thu nợ, tự chia cho đơn cũ nhất trước
export function FormThuNo({ d, dm, dong, dau }: Chung & { dm: DanhMuc; dau?: KhoanKhach | undefined }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>([]);
  const ds = d.khoan;
  const tongNo = d.tuoi.tatCa.tong;
  const chiaTheo = (soTien: number) => {
    const { chia } = chiaTien(Math.max(0, soTien), ds.map((k) => k.con));
    return ds.map((k, i) => ({ khoanId: k.id, soTien: chia[i] ?? 0 }));
  };
  const f = useBieuMau<typeof QtThuNo, { id: number; so: string; phieu: { id: number; so: string }[]; conNo: number; quy: { ten: string; con: number }; choDuyet?: number }>({
    schema: QtThuNo,
    dau: { khachId: d.khach.id, soTien: dau?.con ?? (null as never), quyId: null as never, ngay: homNay, matKhau: '', maGiaoDich: '', noiDung: '', chia: dau ? ds.map((k) => ({ khoanId: k.id, soTien: k.id === dau.id ? k.con : 0 })) : chiaTheo(0), xuLyThua: null, tepIds: [] },
    duong: '/cong-no/thu',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const soTien = gt.soTien ?? 0;
      const chia = cong(gt.chia, (c) => c.soTien ?? 0);
      const can = Math.min(soTien, tongNo);
      const truoc = ds.find((k, i) => (gt.chia[i]?.soTien ?? 0) > 0 && gt.ngay < k.ngay);
      return {
        soTien: soTien > tongNo && !gt.xuLyThua && CAU_THU.nhieuHonNo(soTien - tongNo),
        maGiaoDich: dm.quy.find((q) => q.id === gt.quyId)?.loai === 'ngan_hang' && !gt.maGiaoDich?.trim() && 'Nhập mã giao dịch sau khi thấy tiền về tài khoản',
        ngay: gt.ngay > homNay ? CAU.chuaToi : truoc && CAU_THU.truocBan(truoc.so, truoc.ngay),
        matKhau: loiPin(gt, Boolean(gt.ngay) && gt.ngay < homNay),
        ...Object.fromEntries(gt.chia.map((c, i) => [`chia.${i}.soTien`, (c.soTien ?? 0) > (ds[i]?.con ?? 0) ? CAU_THU.hetNoDon(ds[i]?.con ?? 0) : undefined])),
        chia: soTien > 0 && (chia > can ? CAU_THU.chiaThua(chia - can) : chia < can && CAU_THU.chuaChia(can - chia)),
      };
    },
    xong: (kq, dl) => {
      if (!kq.choDuyet) notification.success({ title: `Đã thu ${dinhDangTien(dl.soTien)} của ${d.khach.ten}`, description: kq.conNo ? `Phiếu thu ${kq.so}. Còn nợ ${dinhDangTien(kq.conNo)}.` : `Phiếu thu ${kq.so}. Đã hết nợ.`, btn: <Button size="small" href={`/in/phieu/${kq.id}`} target="_blank">In phiếu thu</Button> });
      dong();
    },
  });
  const q = dm.quy.find((x) => x.id === f.gt.quyId);
  const soTien = f.gt.soTien ?? 0;
  const thua = soTien - tongNo;
  const daChia = cong(f.gt.chia, (c) => c.soTien ?? 0);
  const khop = daChia === Math.min(soTien, tongNo);
  const lanNay = (i: number) => f.gt.chia[i]?.soTien ?? 0;
  return (
    <HopForm f={f} ten={`Thu tiền ${d.khach.ten}`} nut="Xác nhận thu tiền" dong={dong} rong={780}>
      <Luoi>
        <O f={f} o="soTien" nhan="Số tiền nhận" batBuoc kieu="tien" goiY={`Đang nợ ${dinhDangTien(tongNo)}, ${ds.length} đơn`} khiDoi={(v) => f.dat({ chia: chiaTheo(v ?? 0), xuLyThua: null })} />
        <O f={f} o="quyId" nhan="Nhận vào quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(quyThu(dm))} />
        <O f={f} o="ngay" nhan="Ngày nhận" batBuoc kieu="ngay" />
        <OMatKhauDoiNgay f={f} hien={Boolean(f.gt.ngay) && f.gt.ngay < homNay} />
        <O f={f} o="maGiaoDich" nhan="Mã giao dịch" batBuoc={q?.loai === 'ngan_hang'} chuan={(s) => s.toUpperCase().replace(/\s/g, '')} tot={Boolean(f.gt.maGiaoDich) && f.xem !== null && !f.moiLoi.maGiaoDich && 'Chưa dùng lần nào'} />
        <O f={f} o="noiDung" nhan="Nội dung chuyển khoản" rong={2} />
      </Luoi>
      {thua > 0 && (
        <Alert type="warning" title={`Khách trả nhiều hơn số nợ ${dinhDangTien(thua)}`} description={
          <Flex vertical gap={6}>
            <Radio.Group value={f.gt.xuLyThua} onChange={(e) => f.dat({ xuLyThua: e.target.value })} options={Object.entries(XU_LY_THUA).map(([value, label]) => ({ value, label }))} />
            {f.gt.xuLyThua === 'tra_lai' && <span>Ghi thêm một phiếu chi trả lại {dinhDangTien(thua)}. Trả lại tiền cho khách cần chủ gara duyệt.</span>}
            {f.gt.xuLyThua === 'giu_coc' && <span>{dinhDangTien(thua)} giữ làm tiền cọc, trừ vào đơn sau của khách.</span>}
          </Flex>
        } />
      )}
      <BangNhap f={f} o="chia"
        cot={[
          { ten: 'Đơn', rong: 90, o: (i) => ds[i]?.so },
          { ten: 'Hạn trả', rong: 140, o: (i) => { const k = ds[i]; return k?.hanTra ? <Flex vertical><span>{dinhDangNgay(k.hanTra)}</span>{(k.quaHan ?? 0) > 0 && <span style={{ color: MAU.do, fontSize: 13 }}>Quá hạn {k.quaHan} ngày</span>}</Flex> : 'Chưa có hạn'; } },
          { ten: 'Còn nợ', rong: 120, phai: true, o: (i) => dinhDangTien(ds[i]?.con ?? 0) },
          { ten: 'Lần này', rong: 180, phai: true, o: (i) => <O f={f} o={`chia.${i}.soTien`} nhan={`${ds[i]?.so}, thu lần này`} anNhan kieu="tien" tot={lanNay(i) > 0 && lanNay(i) === ds[i]?.con && 'Trả hết đơn này'} /> },
          { ten: 'Còn lại', rong: 120, phai: true, o: (i) => { const con = (ds[i]?.con ?? 0) - lanNay(i); return con >= 0 ? dinhDangTien(con) : ''; } },
        ]} />
      <O f={f} o="tepIds" nhan="Ảnh chứng từ" con={(p) => <TaiTep id={p.id} ds={tep} doi={(m) => { datTep(m); f.dat({ tepIds: m.map((t) => t.id) }); }} />} />
      {soTien > 0 && (
        <KhoiKq sai={!khop}>
          {khop ? (
            <>
              {q && <Dong a={`${q.ten} tăng`} tien={thua > 0 && f.gt.xuLyThua === 'tra_lai' ? tongNo : soTien} />}
              <Dong a={`${d.khach.ten} còn nợ`} tien={tongNo - daChia} dam mau={tongNo > daChia ? MAU.cam : MAU.xanh} />
            </>
          ) : (
            <>
              <Dong a="Đã chia" tien={daChia} />
              <Dong a={daChia > Math.min(soTien, tongNo) ? 'Chia thừa' : 'Chưa chia'} tien={Math.abs(Math.min(soTien, tongNo) - daChia)} dam mau={MAU.do} />
            </>
          )}
        </KhoiKq>
      )}
    </HopForm>
  );
}

const useCheckKhoan = (d: KhachNo) => d.khoan.filter(daGhiNo).map((k) => ({ value: k.id, label: keDon(k) }));

// ---------- Đổi hạn trả
export function FormDoiHan({ d, k, dong }: Chung & { k: KhoanKhach }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtDoiHan, { soLan: number }>({
    schema: QtDoiHan,
    dau: { khoanId: k.id, hanMoi: null as never, lyDo: null as never, nguoiDongY: '' },
    duong: '/cong-no/doi-han',
    kiemThem: (gt) => { const c = d.khoan.find((x) => x.id === gt.khoanId); return { hanMoi: Boolean(gt.hanMoi) && c?.hanTra != null && gt.hanMoi <= c.hanTra && CAU_THU.hanCu(c.hanTra) }; },
    xong: (kq, dl) => {
      notification.success({ title: 'Đã lưu hạn mới', description: `Hạn trả ${dinhDangNgay(dl.hanMoi)}. Số lần đổi hạn ${kq.soLan}.` });
      dong();
    },
  });
  const chon = d.khoan.find((x) => x.id === f.gt.khoanId) ?? k;
  const [truoc, sau] = [chon.quaHan !== null && chon.quaHan > 0, Boolean(f.gt.hanMoi) && f.gt.hanMoi < homNay];
  return (
    <HopForm f={f} ten="Đổi hạn trả" nut="Lưu hạn mới" dong={dong} rong={560}>
      <Luoi>
        <O f={f} o="khoanId" nhan="Đơn nợ" batBuoc kieu="chon" luaChon={useCheckKhoan(d)} />
        <div><div style={{ height: 22, marginBottom: 6 }}>Hạn cũ</div><Input disabled aria-label="Hạn cũ" value={chon.hanTra ? dinhDangNgay(chon.hanTra) : 'Chưa có hạn'} /></div>
        <O f={f} o="hanMoi" nhan="Hạn mới" batBuoc kieu="ngay" />
        <O f={f} o="lyDo" nhan="Lý do" batBuoc kieu="chon" luaChon={tuDs(LY_DO_DOI_HAN)} />
        <O f={f} o="nguoiDongY" nhan="Người bên khách đồng ý" rong={2} />
      </Luoi>
      {f.gt.hanMoi && !f.moiLoi.hanMoi && (
        <KhoiKq>
          <Dong a="Trạng thái đơn" b={truoc === sau ? (sau ? 'Vẫn quá hạn' : 'Chưa đến hạn') : `Từ ${truoc ? 'Quá hạn' : 'Chưa đến hạn'} thành ${sau ? 'Quá hạn' : 'Chưa đến hạn'}`} />
          <Dong a="Số lần đổi hạn" b={chon.soLanDoiHan + 1} />
        </KhoiKq>
      )}
    </HopForm>
  );
}

// ---------- Giảm số tiền khách nợ
export function FormGiamNo({ d, k, dong }: Chung & { k: KhoanKhach }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>([]);
  const laBh = d.khach.loai === 'cong_ty_bh';
  const cua = (id: number) => d.khoan.find((x) => x.id === id) ?? k;
  const f = useBieuMau<typeof QtGiamNo, { chenh: number; con: number }>({
    schema: QtGiamNo,
    dau: { khoanId: k.id, soDuyet: null as never, aiChiu: null as never, lyDo: null as never, hanTra: null, tepIds: [] },
    duong: '/cong-no/giam',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const c = cua(gt.khoanId);
      return {
        soDuyet: gt.soDuyet != null && (gt.soDuyet > c.con ? CAU_THU.nhieuHonDangNo(c.con) : gt.soDuyet === c.con && CAU_THU.khongChenh),
        hanTra: gt.aiChiu === 'chu_xe' && gt.hanTra != null && gt.hanTra < homNay && 'Hạn trả phải từ hôm nay trở đi',
      };
    },
    xong: (kq) => {
      notification.success({ title: 'Đã lưu điều chỉnh', description: `Giảm ${dinhDangTien(kq.chenh)}, còn nợ ${dinhDangTien(kq.con)}. Quỹ tiền không đổi.` });
      dong();
    },
  });
  const chon = cua(f.gt.khoanId);
  const chenh = f.gt.soDuyet != null && f.gt.soDuyet >= 0 ? chon.con - f.gt.soDuyet : 0;
  const chuXe = f.gt.aiChiu === 'chu_xe';
  return (
    <HopForm f={f} ten="Giảm số tiền khách nợ" nut="Lưu điều chỉnh" dong={dong}>
      <Luoi>
        <O f={f} o="khoanId" nhan="Đơn nợ" batBuoc kieu="chon" luaChon={useCheckKhoan(d)} rong={2} />
        <O f={f} o="soDuyet" nhan={laBh ? 'Bảo hiểm duyệt trả' : 'Khách sẽ trả'} batBuoc kieu="tien" />
        <div><div style={{ height: 22, marginBottom: 6 }}>Phần chênh</div><Input disabled aria-label="Phần chênh" value={chenh > 0 ? dinhDangTien(chenh) : ''} placeholder="Tự tính" /></div>
        <O f={f} o="aiChiu" nhan="Ai chịu phần chênh" batBuoc kieu="chon" luaChon={Object.entries(AI_CHIU_CHENH).map(([value, label]) => ({ value, label: value === 'chu_xe' && chon.chuXe ? `${label}, ${chon.chuXe}` : label, disabled: value === 'chu_xe' && !chon.chuXe }))} />
        <O f={f} o="lyDo" nhan="Lý do" batBuoc kieu="chon" luaChon={tuDs(LY_DO_GIAM_NO)} />
        {chuXe && <O f={f} o="hanTra" nhan="Hạn trả của chủ xe" batBuoc kieu="ngay" />}
        <O f={f} o="tepIds" nhan="Văn bản kèm theo" rong={2} con={(p) => <TaiTep id={p.id} ds={tep} doi={(m) => { datTep(m); f.dat({ tepIds: m.map((t) => t.id) }); }} />} />
      </Luoi>
      {chenh > 0 && f.gt.aiChiu && (
        <KhoiKq>
          <Dong a={`${d.khach.ten} còn nợ đơn này`} tien={f.gt.soDuyet} />
          {chuXe ? <Dong a={`${chon.chuXe} nợ thêm`} tien={chenh} /> : <Dong a="Báo cáo lãi lỗ giảm" tien={chenh} />}
          <Dong a="Quỹ tiền" b="Không đổi" />
        </KhoiKq>
      )}
    </HopForm>
  );
}

// ---------- Nhắc nợ: soạn sẵn tin, người dùng tự gửi bằng Zalo rồi bấm Đã nhắc
export function FormNhacNo({ d, dau, dong }: Chung & { dau?: KhoanKhach | undefined }) {
  const { notification } = App.useApp();
  const mo = useMoZalo();
  const [hen, datHen] = useState(false);
  const laBh = d.khach.loai === 'cong_ty_bh';
  const macDinh = dau ? [dau.id] : (d.khoan.some((k) => (k.quaHan ?? 0) > 0) ? d.khoan.filter((k) => (k.quaHan ?? 0) > 0) : d.khoan.slice(0, 1)).map((k) => k.id);
  const [giong, datGiong] = useState<GiongTin>('lich_su');
  const ai = useAi<{ tin: string }>('soan-tin');
  const coAi = useTinhTrangAi() === 'san_sang';
  const soan = (ids: number[], g: GiongTin = giong) => (ids.length ? tinNhacNo({ don: d.khoan.filter((k) => ids.includes(k.id)), tenGara: d.tenGara, baoHiem: laBh, giong: g }) : '');
  const nhoAi = async (nganHon: boolean) => {
    const kq = await ai.goi({ khoanIds: f.gt.khoanIds, giong, nganHon, hienTai: f.gt.noiDung });
    if (kq) f.dat({ noiDung: kq.tin });
  };
  const giamDinh = d.khoan.find((k) => macDinh.includes(k.id))?.hoSo;
  const f = useBieuMau({
    schema: QtNhacNo,
    dau: {
      khachId: d.khach.id, nguoiNhan: d.nguoiLienHe?.nguoiNhan ?? (laBh ? (giamDinh?.giamDinh ?? '') : d.khach.ten),
      dienThoai: dinhDangDienThoai(d.nguoiLienHe?.dienThoai ?? (laBh ? (giamDinh?.dienThoaiGiamDinh ?? d.khach.dienThoai) : d.khach.dienThoai)), khoanIds: macDinh, noiDung: soan(macDinh),
    },
    duong: '/cong-no/nhac',
    xong: () => {
      notification.success({ title: `Đã lưu lần nhắc ${d.khach.ten}` });
      dong();
    },
  });
  const chon = f.gt.khoanIds;
  const thieuSo = !/^0\d{9,10}$/.test(chiSo(f.gt.dienThoai ?? ''));
  const luuY = d.khoan.filter((k) => chon.includes(k.id)).flatMap((k) => [
    ...(k.nhacCuoi ? [`Đơn ${k.so} đã nhắc ngày ${dinhDangNgay(ngayCua(k.nhacCuoi)).slice(0, 5)}.`] : []),
    ...(k.hoSo?.thieu.length ? [`Hồ sơ đơn ${k.so} đang thiếu ${k.hoSo.thieu.map(thuongDau).join(', ')}, nên bổ sung trước khi nhắc.`] : []),
  ]);
  return (
    <HopForm f={f} ten={`Nhắc nợ ${d.khach.ten}`} nut="Đã nhắc" lam="gửi" dong={dong} huy="Đóng"
      nutThem={
        <>
          <Button onClick={() => datHen(true)} disabled={!chon.length}>Hẹn nhắc sau</Button>
          <Button icon={<SendOutlined aria-hidden />} disabled={thieuSo || !chon.length} onClick={() => void mo(f.gt.dienThoai, f.gt.noiDung)}>Mở Zalo để gửi</Button>
        </>
      }>
      <Luoi>
        <O f={f} o="nguoiNhan" nhan="Người nhận" batBuoc />
        <O f={f} o="dienThoai" nhan="Điện thoại" batBuoc chuan={(s) => dinhDangDienThoai(chiSo(s))} />
      </Luoi>
      <O f={f} o="khoanIds" nhan="Đơn cần nhắc" batBuoc
        con={() => (
          <Flex vertical gap={8}>
            {d.khoan.map((k) => <Checkbox key={k.id} checked={chon.includes(k.id)} onChange={(e) => { const ids = e.target.checked ? [...chon, k.id] : chon.filter((x) => x !== k.id); f.dat({ khoanIds: ids, noiDung: soan(ids) }); }}>{keDon(k)}, {khoaNgay(k)}</Checkbox>)}
          </Flex>
        )} />
      <Flex gap={12} align="center" wrap>
        <Radio.Group aria-label="Giọng của tin" value={giong} onChange={(e) => { datGiong(e.target.value as GiongTin); f.dat({ noiDung: soan(chon, e.target.value as GiongTin) }); }} options={Object.entries(GIONG_TIN).map(([value, label]) => ({ value, label }))} />
        {coAi && <><Button size="small" loading={ai.dang} disabled={!chon.length} onClick={() => void nhoAi(false)}>Nhờ AI viết lại</Button><Button size="small" disabled={ai.dang || !chon.length} onClick={() => void nhoAi(true)}>Viết lại ngắn hơn</Button></>}
      </Flex>
      {ai.loi && <Cau k="canhBao">{ai.loi}</Cau>}
      <O f={f} o="noiDung" nhan="Nội dung tin" batBuoc goiY="Soạn sẵn theo số nợ, sửa được" con={(p) => <Input.TextArea id={p.id} rows={5} status={p.status} value={p.value} onChange={(e) => p.onChange(e.target.value)} onBlur={p.onBlur} />} />
      {luuY.length > 0 && <Alert type="warning" showIcon title={luuY.join(' ')} />}
      <Typography.Text type="secondary">Phần mềm chỉ mở Zalo với nội dung có sẵn, không tự gửi. Gửi xong bấm Đã nhắc để lưu vào lịch sử.</Typography.Text>
      {hen && <FormHenNhac d={d} khoanIds={chon} dong={() => datHen(false)} xong={dong} />}
    </HopForm>
  );
}

function FormHenNhac({ d, khoanIds, dong, xong }: Chung & { khoanIds: number[]; xong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtHenNhac,
    dau: { khachId: d.khach.id, khoanIds, ngay: congNgay(homNay, 3) },
    duong: '/cong-no/hen-nhac',
    kiemThem: (gt) => ({ ngay: Boolean(gt.ngay) && gt.ngay <= homNay && CAU_THU.henTuMai }),
    xong: (_, dl) => {
      notification.success({ title: `Sẽ nhắc lại ngày ${dinhDangNgay(dl.ngay)}` });
      xong();
    },
  });
  return (
    <HopForm f={f} ten="Hẹn nhắc sau" nut="Lưu ngày hẹn" dong={dong} rong={420}>
      <O f={f} o="ngay" nhan="Nhắc vào ngày" batBuoc kieu="ngay" />
    </HopForm>
  );
}

// ---------- Hồ sơ bảo hiểm
export function FormHoSo({ hs, giayTo, khachId, dong }: { hs: HoSoBh; giayTo: string[] | null; khachId: number; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const [suaDs, datSuaDs] = useState(false);
  const [tep, datTep] = useState<Record<string, Tep | undefined>>(() => Object.fromEntries(hs.giay.map((g) => [g.ten, g.co ? { id: g.co.tepId, ten: g.co.tep, kieu: g.co.kieu } : undefined])));
  const f = useBieuMau<typeof QtHoSoBh, { du: number; tong: number; thieu: string[] }>({
    schema: QtHoSoBh,
    dau: { hoSoId: hs.id, giay: hs.giay.map((g) => ({ ten: g.ten, tepId: g.co?.tepId ?? null, ngay: g.co?.ngay ?? null })) },
    duong: '/cong-no/ho-so',
    hoiMayChu: true,
    kiemThem: (gt) => Object.fromEntries(gt.giay.map((g, i) => [`giay.${i}.ngay`, g.ngay ? (g.ngay > homNay ? CAU.chuaToi : g.ten === 'Biên bản giao xe' && g.ngay < hs.ngayBan && CAU_THU.truocNgayBan(hs.ngayBan)) : undefined])),
    xong: (kq) => {
      notification.success({ title: 'Đã lưu hồ sơ', description: kq.thieu.length ? `Đủ ${kq.du} trên ${kq.tong}. Còn thiếu ${kq.thieu.map(thuongDau).join(', ')}.` : `Đủ ${kq.du} trên ${kq.tong}, có thể gửi bảo hiểm.` });
      dong();
    },
  });
  const ds = f.gt.giay;
  const du = ds.filter((g, i) => g.tepId && g.ngay && !f.moiLoi[`giay.${i}.ngay`] && !f.moiLoi[`giay.${i}.tepId`]).length;
  const ketQua = (i: number) => {
    const g = ds[i];
    if (f.moiLoi[`giay.${i}.tepId`] && g?.tepId) return <Tag color="red">Sai file</Tag>;
    if (!g?.tepId) return <Tag color="red">Thiếu</Tag>;
    if (f.moiLoi[`giay.${i}.ngay`]) return <Tag color="red">{g.ngay ? 'Sai ngày' : 'Thiếu ngày'}</Tag>;
    return <Tag color="green">Đủ</Tag>;
  };
  return (
    <HopForm f={f} ten="Bổ sung hồ sơ bảo hiểm" nut="Lưu hồ sơ" dong={dong} huy="Đóng" rong={820} nutThem={<Button onClick={() => datSuaDs(true)}>Sửa danh sách giấy tờ</Button>}>
      <span>Đơn {hs.so}, số hồ sơ {hs.soHoSo}</span>
      <BangNhap f={f} o="giay"
        cot={[
          { ten: 'Giấy tờ', rong: 170, o: (i) => ds[i]?.ten },
          {
            ten: 'File', rong: 260, o: (i) => {
              const ten = ds[i]?.ten ?? '';
              const t = tep[ten];
              return (
                <>
                  <O f={f} o={`giay.${i}.tepId`} nhan={`${ten}, file`} anNhan
                    con={(p) => <TaiTep id={p.id} nhieu={false} nhan={t ? 'Đổi file' : 'Chọn file'} nhanFile={ten.startsWith('Hóa đơn') ? 'image/*,application/pdf,.xml' : 'image/*,application/pdf'} ds={t ? [t] : []} doi={(m) => { datTep({ ...tep, [ten]: m[0] }); f.datO(`giay.${i}.tepId`, m[0]?.id ?? null); }} />} />
                  {!t && !f.loi[`giay.${i}.tepId`] && <Cau k="canhBao">{CAU_THU.thieuGiay(ten)}</Cau>}
                </>
              );
            },
          },
          { ten: 'Ngày trên giấy', rong: 170, o: (i) => <O f={f} o={`giay.${i}.ngay`} nhan={`${ds[i]?.ten}, ngày trên giấy`} anNhan kieu="ngay" /> },
          { ten: 'Kết quả', rong: 100, o: ketQua },
        ]} />
      <KhoiKq sai={du < ds.length}><Dong a="Hồ sơ" b={du === ds.length ? `Đủ ${du} trên ${ds.length}, có thể gửi bảo hiểm` : `Đủ ${du} trên ${ds.length}`} dam /></KhoiKq>
      <Typography.Text type="secondary">Chưa đủ giấy vẫn lưu được phần đã có.</Typography.Text>
      {suaDs && <FormGiayTo khachId={khachId} cu={giayTo?.length ? giayTo : GIAY_TO_BH} dong={() => datSuaDs(false)} xong={dong} />}
    </HopForm>
  );
}

/** Mỗi công ty bảo hiểm đòi một bộ giấy riêng. */
function FormGiayTo({ khachId, cu, dong, xong }: { khachId: number; cu: string[]; dong: () => void; xong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtGiayToBh,
    dau: { khachId, giayTo: cu },
    duong: '/cong-no/giay-to',
    xong: () => {
      notification.success({ title: 'Đã lưu danh sách giấy tờ', description: 'Dùng cho mọi hồ sơ của công ty bảo hiểm này.' });
      dong();
      xong();
    },
  });
  const ds = f.gt.giayTo;
  return (
    <HopForm f={f} ten="Giấy tờ công ty bảo hiểm này cần" nut="Lưu danh sách" dong={dong} rong={520}>
      {ds.map((_, i) => (
        // oxlint-disable-next-line react/no-array-index-key -- dòng nhập chỉ có thứ tự, chưa có mã
        <Flex key={i} gap={8} align="flex-start">
          <div style={{ flex: 1 }}><O f={f} o={`giayTo.${i}`} nhan={`Giấy tờ ${i + 1}`} anNhan /></div>
          <Button type="text" icon={<DeleteOutlined aria-hidden />} aria-label={`Bỏ giấy tờ ${i + 1}`} disabled={ds.length <= 1} onClick={() => f.dat({ giayTo: ds.filter((__, j) => j !== i) })} />
        </Flex>
      ))}
      <Button icon={<PlusOutlined aria-hidden />} onClick={() => f.dat({ giayTo: [...ds, ''] })}>Thêm giấy tờ</Button>
      <Typography.Text type="secondary">Danh sách mặc định: {GIAY_TO_BH.map((g, i) => (i ? thuongDau(g) : g)).join(', ')}.</Typography.Text>
    </HopForm>
  );
}

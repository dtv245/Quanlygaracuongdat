import { CAU, CAU_THU, cong, dinhDangNgay, dinhDangTien, LOAI_CHI, type LoaiChi, MUC_NHAC_ANH, QtHoanDon, QtPhieuChi, vietKy } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, AutoComplete, Button, Flex, Radio, Result, Select, Tag, Typography } from 'antd';
import { type ReactNode, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { lay, type Tep } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonQuySoDu, chonXe, type DanhMuc, useDanhMuc } from '../../chung/danhMuc.ts';
import { Cau, Dong, HaiCot, KhoiKq, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { OCauAi, useAi } from '../../chung/oAi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { HopHoanCoc } from '../baoGia/hopKhach.tsx';
import type { Khoan } from '../congNo/CongNo.tsx';
import { FormTraNcc } from '../muaHang/form.tsx';
import type { PhieuDien } from '../../khung/troLy.tsx';
import { chonNhomTay, type DinhKyDs, docDien, DUONG_CHI, duongDienPhieu, type GoiY, useDinhKy, useGoiY } from './chung.tsx';

/** Một form cho mọi khoản chi. Tiền của đơn, của nhà cung cấp, của lương thì ghi vào đúng chỗ để không ghi hai lần. */
export function LapPhieuChi() {
  const [q, datQ] = useSearchParams();
  const { data: dm } = useDanhMuc();
  const { data: soTiep } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  const { data: goiY } = useGoiY();
  const { data: dinhKy } = useDinhKy();
  if (!dm || !soTiep || !goiY || !dinhKy) return null;
  const dk = dinhKy.find((d) => d.id === Number(q.get('dinhKy')));
  if (q.get('dinhKy') && !dk) return <Result status="404" title="Không có khoản định kỳ này" extra={<Link to="/quy-tien/dinh-ky"><Button type="primary">Về khoản chi định kỳ</Button></Link>} />;
  if (dk && !dk.hoatDong) return <Result status="info" title={CAU_THU.tamDung} extra={<Link to="/quy-tien/dinh-ky"><Button type="primary">Về khoản chi định kỳ</Button></Link>} />;
  const loai = (q.get('loai') ?? 'chi_phi') as LoaiChi;
  const doiLoai = (v: LoaiChi) => datQ({ loai: v }, { replace: true });
  const chung = { dm, goiY, so: soTiep.PC ?? '', loai, doiLoai };
  return loai === 'chi_phi' || loai === 'khac' ? <PhieuTuGhi key={dk?.id ?? 0} {...chung} dk={dk} /> : <PhieuGanChungTu {...chung} />;
}

type Chung = { dm: DanhMuc; goiY: GoiY; so: string; loai: LoaiChi; doiLoai: (v: LoaiChi) => void };
const ChonLoai = ({ loai, doiLoai, khoa }: Pick<Chung, 'loai' | 'doiLoai'> & { khoa?: boolean }) => (
  <Vung ten="Chi cho việc gì">
    <Radio.Group value={loai} disabled={khoa} onChange={(e) => doiLoai(e.target.value as LoaiChi)} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 24px' }}>
      {Object.entries(LOAI_CHI).map(([k, ten]) => <Radio key={k} value={k}>{ten}</Radio>)}
    </Radio.Group>
  </Vung>
);
const TrangChi = ({ so, nut, children }: { so: string; nut?: ReactNode; children: ReactNode }) => (
  <Trang duong={[<Link key="q" to="/quy-tien">Quỹ tiền</Link>, <Link key="s" to="/quy-tien/thu-chi">Sổ thu chi</Link>]} ten={`Lập phiếu chi ${so}`} phu="Lưu xong thì tiền trong quỹ giảm ngay" nut={nut}>{children}</Trang>
);

type KetQua = { id: number; so: string; quy: { ten: string; truoc: number; con: number }; nhanXet: string[] };
function PhieuTuGhi({ dm, goiY, so, loai, doiLoai, dk }: Chung & { dk?: DinhKyDs | undefined }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const di = useNavigate();
  const [tep, datTep] = useState<Tep[]>([]);
  const [daXong, datDaXong] = useState(false);
  const nua = useRef(false);
  const [q0] = useSearchParams();
  const dien = docDien(q0);
  const ai = useAi<PhieuDien>('dien-phieu');
  /** Ô nào AI vừa điền, để đánh dấu cho người dùng xem lại. */
  const [aiDien, datAiDien] = useState<Record<string, unknown>>({});
  const trong = () => ({
    loai: loai as 'chi_phi' | 'khac', soTien: dk?.soTien ?? dien.soTien ?? (null as never), quyId: dk?.quyId ?? dien.quyId ?? dm.quy.find((q) => q.loai === 'tien_mat' && q.hoatDong)?.id ?? (null as never), ngay: dien.ngay ?? homNay, nhomId: dk?.nhomId ?? dien.nhomId, nguoiNhan: dk?.nguoiNhan ?? dien.nguoiNhan, xeId: null,
    lyDo: dk ? `${dk.ten} ${vietKy(dk.ky, dk.lapLai)}` : dien.lyDo, maGiaoDich: '', dong: null, dinhKy: dk ? { id: dk.id, ky: dk.ky } : null, tepIds: [],
  });
  const f = useBieuMau<typeof QtPhieuChi, KetQua>({
    schema: QtPhieuChi,
    dau: trong(),
    duong: '/thu-chi/chi',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, loai }),
    kiemThem: (gt) => {
      const q = dm.quy.find((x) => x.id === gt.quyId);
      return { ngay: gt.ngay > homNay && CAU.chuaToi, quyId: q && (gt.soTien ?? 0) > q.soDu && (gt.dong ? CAU_THU.quyKhongDu(q.ten) : CAU_THU.quyHet(q.ten, q.soDu)) };
    },
    canhBaoThem: (gt) => ({ tepIds: (gt.soTien ?? 0) >= MUC_NHAC_ANH && !gt.tepIds?.length && CAU_THU.thieuAnh }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu phiếu chi ${kq.so}, ${dinhDangTien(dl.soTien)}`, description: `${kq.quy.ten} còn ${dinhDangTien(kq.quy.con)}.`, btn: <Button size="small" href={`/in/phieu/${kq.id}`} target="_blank">In phiếu chi</Button> });
      datTep([]);
      if (nua.current && !dk) {
        datAiDien({});
        f.datLai({ ...trong(), soTien: null as never, nhomId: null, nguoiNhan: '', lyDo: '' });
      }
      else {
        datDaXong(true);
        void di(nua.current ? DUONG_CHI : dk ? '/quy-tien/dinh-ky' : '/quy-tien/thu-chi', { replace: true, state: DA_LUU });
      }
    },
  });
  const gt = f.gt;
  const q = dm.quy.find((x) => x.id === gt.quyId);
  const soTien = gt.soTien ?? 0;
  const nhieu = gt.dong !== null && gt.dong !== undefined;
  const daChia = cong(gt.dong ?? [], (d) => d.soTien ?? 0);
  const duocTinh = q && soTien > 0 && soTien <= q.soDu && !f.moiLoi.ngay;
  const nhanXet = (f.xem as KetQua | null)?.nhanXet;
  const dienCau = async (cau: string) => {
    const p = await ai.goi({ cau });
    if (!p) return;
    // Khoản thu, hoặc tiền của nhà cung cấp, của lương thì mở đúng form của nó.
    if (p.chieu === 'thu' || !['chi_phi', 'khac'].includes(p.loaiChi)) return void di(duongDienPhieu(p), { state: DA_LUU });
    const o = Object.fromEntries(Object.entries({ soTien: p.soTien, quyId: p.quyId, nhomId: p.nhomId, nguoiNhan: p.nguoiNhan || null, lyDo: p.lyDo || null, ngay: p.ngay }).filter(([, v]) => v !== null));
    datAiDien({ ...o, ...(p.xemLai.includes('soTien') ? { nghi: p.soTien } : {}) });
    if (p.loaiChi !== loai) doiLoai(p.loaiChi);
    f.dat({ dong: null, loai: p.loaiChi, ...o } as never);
  };
  const theAi = (o: string) => aiDien[o] !== undefined && aiDien[o] === (gt as Record<string, unknown>)[o] && <Tag color="geekblue" style={{ margin: 0 }}>AI điền</Tag>;
  const luu = (them: boolean) => { nua.current = them; void f.gui(); };
  const chia = () => (nhieu
    ? f.dat({ dong: null, nhomId: gt.dong?.[0]?.nhomId ?? null, lyDo: gt.lyDo || (gt.dong?.[0]?.noiDung ?? '') })
    : f.dat({ dong: [{ nhomId: gt.nhomId as never, noiDung: gt.lyDo ?? '', soTien: soTien || (null as never) }, { nhomId: null as never, noiDung: '', soTien: null as never }], nhomId: null }));
  return (
    <TrangChi so={so}
      nut={
        <>
          <Button onClick={() => void di(-1)}>Hủy</Button>
          <Button disabled={f.dangGui} onClick={() => luu(true)}>Lưu và lập phiếu nữa</Button>
          <Button type="primary" loading={f.dangGui} onClick={() => luu(false)}>Lưu phiếu chi</Button>
        </>
      }>
      <KhungLoi f={f} />
      <HaiCot rong={340}
        trai={
          <>
            {!dk && <OCauAi ten="Viết một câu, AI điền phiếu" vd="chiều nay trả tiền cơm thợ 350k tiền mặt" nut="Điền phiếu" gui={(c) => void dienCau(c)} dang={ai.dang} loi={ai.loi} />}
            <ChonLoai loai={loai} doiLoai={(v) => { if (v === 'chi_phi' || v === 'khac') f.dat({ nhomId: null, loai: v }); doiLoai(v); }} khoa={Boolean(dk)} />
            <Vung ten="Thông tin phiếu" phai={<Button onClick={chia}>{nhieu ? 'Gộp thành một khoản' : 'Chia nhiều khoản'}</Button>}>
              <Flex vertical gap={16}>
                {dk && <Cau k="tot">{`Điền sẵn từ khoản định kỳ ${dk.ten}, ${vietKy(dk.ky, dk.lapLai)}, trả ngày ${dinhDangNgay(dk.ngay)}. Sửa số tiền thật rồi lưu.`}</Cau>}
                {f.canhBao.dinhKy && <Cau k="canhBao">{f.canhBao.dinhKy}</Cau>}
                <Luoi>
                  <O f={f} o="soTien" nhan={nhieu ? 'Tổng tiền trả' : 'Số tiền'} batBuoc kieu="tien" phai={theAi('soTien')} canhBao={aiDien.nghi !== undefined && aiDien.nghi === gt.soTien && 'Khác với số bạn viết trong câu, xem lại'} />
                  <O f={f} o="quyId" nhan="Trả từ quỹ" batBuoc kieu="chon" phai={theAi('quyId')} luaChon={chonQuySoDu(dm.quy)} tot={duocTinh && `Còn ${dinhDangTien(q.soDu)}, đủ`} />
                  <O f={f} o="ngay" nhan="Ngày chi" batBuoc kieu="ngay" />
                  {!nhieu && <O f={f} o="nhomId" nhan="Nhóm chi" batBuoc kieu="chon" phai={theAi('nhomId')} luaChon={chonNhomTay(dm, 'chi', loai === 'chi_phi')} />}
                  <O f={f} o="nguoiNhan" nhan="Người nhận" batBuoc={nhieu}
                    con={(p) => <AutoComplete id={p.id} style={{ width: '100%' }} status={p.status} value={p.value ?? ''} options={goiY.nguoiNhan.map((value) => ({ value }))} showSearch={{ filterOption: (tim, o) => String(o?.value ?? '').toLowerCase().includes(tim.toLowerCase()) }} onChange={p.onChange} onBlur={p.onBlur} />} />
                  {!nhieu && <O f={f} o="xeId" nhan="Tính vào xe" kieu="chon" cho="Không tính vào xe nào" chon={{ allowClear: true }} luaChon={chonXe(dm.xe.filter((x) => goiY.xe.includes(x.id)))} goiY="Chọn khi khoản này chi riêng cho một xe" tot={gt.xeId && 'Vào giá vốn của xe này, không vào chi phí vận hành'} />}
                  {q?.loai === 'ngan_hang' && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" chuan={(s) => s.toUpperCase().replace(/\s/g, '')} />}
                  {!nhieu && <O f={f} o="lyDo" nhan="Lý do" batBuoc rong={2} phai={theAi('lyDo')} />}
                </Luoi>
                {nhieu && (
                  <>
                    <BangNhap f={f} dongMoi={() => ({ nhomId: null, noiDung: '', soTien: soTien > daChia ? soTien - daChia : null })}
                      cot={[
                        { ten: 'Nhóm chi', rong: 210, o: (i) => <O f={f} o={`dong.${i}.nhomId`} nhan={`Dòng ${i + 1}, nhóm chi`} anNhan kieu="chon" luaChon={chonNhomTay(dm, 'chi', loai === 'chi_phi')} /> },
                        { ten: 'Nội dung', o: (i) => <O f={f} o={`dong.${i}.noiDung`} nhan={`Dòng ${i + 1}, nội dung`} anNhan /> },
                        { ten: 'Số tiền', rong: 170, phai: true, o: (i) => <O f={f} o={`dong.${i}.soTien`} nhan={`Dòng ${i + 1}, số tiền`} anNhan kieu="tien" /> },
                      ]} />
                    <KhoiKq sai={daChia !== soTien}>
                      <Dong a="Cộng các dòng" tien={daChia} />
                      <Dong a={daChia < soTien ? 'Còn thiếu so với tổng tiền trả' : daChia > soTien ? 'Thừa so với tổng tiền trả' : 'Chênh lệch'} tien={Math.abs(soTien - daChia)} dam mau={daChia === soTien ? MAU.xanh : MAU.do} />
                    </KhoiKq>
                  </>
                )}
              </Flex>
            </Vung>
            <Vung ten="Ảnh chứng từ">
              <O f={f} o="tepIds" nhan="Ảnh chứng từ" anNhan goiY="Ảnh hoặc PDF, dưới 10 MB. Thêm sau cũng được." con={(p) => <TaiTep id={p.id} ds={tep} doi={(ds) => { datTep(ds); f.dat({ tepIds: ds.map((t) => t.id) }); }} />} />
            </Vung>
          </>
        }
        phai={
          <>
            <Vung ten="Sau khi lưu">
              {duocTinh && Object.keys(f.moiLoi).length === 0 ? (
                <>
                  <Dong a={`${q.ten} trước`} tien={q.soDu} />
                  <Dong a="Chi lần này" b={`-${dinhDangTien(soTien)}`} mau={MAU.do} />
                  <Dong a={`${q.ten} còn`} tien={q.soDu - soTien} dam />
                </>
              ) : (
                <>
                  <Dong a={q?.ten ?? 'Quỹ'} b="Chưa đổi" />
                  <Typography.Text type="secondary">{f.daBam ? 'Sửa xong các ô đỏ thì phần mềm mới tính.' : 'Nhập đủ các ô thì phần mềm mới tính.'}</Typography.Text>
                </>
              )}
            </Vung>
            {(nhanXet?.length ?? 0) > 0 && <Vung ten="Kiểm tra">{<Flex vertical gap={6}>{nhanXet?.map((c) => <span key={c}>{c}</span>)}</Flex>}</Vung>}
          </>
        } />
      <RoiTrang chan={f.daDoi && !daXong} ke="Phiếu chi vừa nhập chưa lưu. Tiền trong quỹ chưa thay đổi." />
    </TrangChi>
  );
}

/** Trả nhà cung cấp, hoàn tiền khách, lương: chọn chứng từ rồi mở đúng form của chứng từ đó. */
function PhieuGanChungTu({ dm, goiY, so, loai, doiLoai }: Chung) {
  const di = useNavigate();
  const [chon, datChon] = useState<string | null>(null);
  const { data: congNo } = useQuery({ queryKey: ['cong-no'], queryFn: () => lay<Khoan[]>('/cong-no') });
  const noNcc = (congNo ?? []).filter((k) => k.so === 'phai_tra' && k.nccId);
  const ncc = [...new Set(noNcc.map((k) => k.nccId as number))].map((id) => ({ id, ten: noNcc.find((k) => k.nccId === id)?.ten ?? '', no: noNcc.filter((k) => k.nccId === id).toSorted((a, b) => (a.hanTra ?? '9').localeCompare(b.hanTra ?? '9') || a.id - b.id) }));
  const [kieu, ma] = (chon ?? '').split(':');
  const nccChon = kieu === 'ncc' ? ncc.find((n) => n.id === Number(ma)) : undefined;
  const donChon = kieu === 'don' ? goiY.don.find((d) => d.id === Number(ma)) : undefined;
  const cocChon = kieu === 'coc' ? goiY.coc.find((c) => c.khoanId === Number(ma)) : undefined;
  const dong = () => datChon(null);
  return (
    <TrangChi so={so} nut={<Button onClick={() => void di(-1)}>Hủy</Button>}>
      <ChonLoai loai={loai} doiLoai={(v) => { datChon(null); doiLoai(v); }} />
      {loai === 'tra_ncc' && (
        <Vung ten="Trả nhà cung cấp">
          <OChon nhan="Nhà cung cấp" cho="Chọn phiếu mua cần trả" gt={chon} doi={datChon} ds={ncc.map((n) => ({ value: `ncc:${n.id}`, label: `${n.ten}, đang nợ ${dinhDangTien(cong(n.no, (k) => k.con))}, ${n.no.map((k) => k.gocSo).join(', ')}` }))} trong="Gara không nợ nhà cung cấp nào" />
        </Vung>
      )}
      {loai === 'hoan_tien' && (
        <Vung ten="Hoàn tiền khách">
          <OChon nhan="Đơn bán hoặc báo giá" cho="Chọn đơn cần hoàn tiền" gt={chon} doi={datChon} trong="Chưa có đơn nào đã thu tiền"
            ds={[...goiY.don.map((d) => ({ value: `don:${d.id}`, label: `Đơn ${d.so}, ${[d.ten, d.bienSo].filter(Boolean).join(', ')}, đã trả ${dinhDangTien(d.daTra)}` })), ...goiY.coc.map((c) => ({ value: `coc:${c.khoanId}`, label: `Tiền cọc ${c.so}, ${c.ten}, còn ${dinhDangTien(c.con)}` }))]} />
        </Vung>
      )}
      {(loai === 'ung_luong' || loai === 'tra_luong') && (
        <Vung ten={LOAI_CHI[loai]}>
          <Flex vertical gap={12} align="flex-start">
            <span>{loai === 'ung_luong' ? 'Ứng lương ghi ở màn Ứng lương, để bảng lương trừ đúng người và đúng tháng.' : 'Trả lương ghi ở màn Bảng lương, để không trả hai lần cho một người.'} Phiếu chi tự tạo và hiện ở sổ này.</span>
            <Link to={loai === 'ung_luong' ? '/ung-luong' : '/bang-luong'}><Button type="primary">{loai === 'ung_luong' ? 'Mở màn Ứng lương' : 'Mở màn Bảng lương'}</Button></Link>
          </Flex>
        </Vung>
      )}
      {nccChon && <FormTraNcc dm={dm} ncc={nccChon} no={nccChon.no.map((k) => ({ khoanId: k.id, gocSo: k.gocSo, hanTra: k.hanTra, con: k.con }))} dong={dong} />}
      {donChon && <FormHoanDon dm={dm} d={donChon} dong={dong} />}
      {cocChon && <HopHoanCoc coc={[cocChon]} ten={cocChon.ten} dm={dm} dong={dong} />}
    </TrangChi>
  );
}

const OChon = ({ nhan, cho, gt, doi, ds, trong }: { nhan: string; cho: string; gt: string | null; doi: (v: string) => void; ds: { value: string; label: string }[]; trong: string }) => (
  <div style={{ maxWidth: 640 }}>
    <label htmlFor="chung-tu" style={{ display: 'block', height: 22, marginBottom: 6 }}>{nhan} <span aria-hidden style={{ color: MAU.do }}>*</span></label>
    <Select id="chung-tu" style={{ width: '100%' }} placeholder={cho} showSearch={{ optionFilterProp: 'label' }} options={ds} value={gt ?? undefined} onChange={doi} notFoundContent={trong} />
  </div>
);

function FormHoanDon({ dm, d, dong }: { dm: DanhMuc; d: GoiY['don'][number]; dong: () => void }) {
  const { notification } = App.useApp();
  const { laChu } = usePhien();
  const [tep, datTep] = useState<Tep[]>([]);
  const f = useBieuMau<typeof QtHoanDon, { id: number; so: string; choDuyet?: number }>({
    schema: QtHoanDon,
    dau: { khoanId: d.id, soTien: null as never, quyId: null as never, maGiaoDich: '', aiChiu: null as never, lyDo: '', tepIds: [] },
    duong: '/thu-chi/hoan-don',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const q = dm.quy.find((x) => x.id === gt.quyId);
      return { soTien: (gt.soTien ?? 0) > d.daTra && CAU_THU.hoanLon(d.daTra), quyId: q && (gt.soTien ?? 0) > q.soDu && CAU_THU.quyHet(q.ten, q.soDu) };
    },
    xong: (kq, dl) => {
      if (!kq.choDuyet) {
        notification.success({ title: `Đã hoàn ${dinhDangTien(dl.soTien)} cho ${d.ten}`, description: `Phiếu chi ${kq.so}.` });
        window.open(`/in/phieu/${kq.id}`, '_blank');
      }
      dong();
    },
  });
  const q = dm.quy.find((x) => x.id === f.gt.quyId);
  const soTien = f.gt.soTien ?? 0;
  return (
    <HopForm f={f} ten={`Hoàn tiền đơn ${d.so}`} nut="Hoàn tiền và in phiếu chi" lam="hoàn" dong={dong}>
      <Luoi>
        <O f={f} o="soTien" nhan="Số tiền hoàn" batBuoc kieu="tien" goiY={`${d.ten} đã trả ${dinhDangTien(d.daTra)}`} />
        <O f={f} o="quyId" nhan="Trả từ quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(dm.quy)} />
        <O f={f} o="aiChiu" nhan="Ai chịu số tiền này" batBuoc kieu="chon" luaChon={[{ value: 'gara', label: 'Gara chịu, lãi của đơn giảm' }, { value: 'khach', label: 'Khách nợ lại, thu sau' }]} />
        {q?.loai === 'ngan_hang' && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" />}
        <O f={f} o="lyDo" nhan="Lý do" batBuoc rong={2} />
        <O f={f} o="tepIds" nhan="Ảnh chứng từ" rong={2} con={(p) => <TaiTep id={p.id} ds={tep} doi={(ds) => { datTep(ds); f.dat({ tepIds: ds.map((t) => t.id) }); }} />} />
      </Luoi>
      {!laChu && <Typography.Text type="secondary">Hoàn tiền cần chủ gara duyệt. Bấm nút dưới rồi nhờ chủ gara nhập mật khẩu, hoặc gửi chờ duyệt.</Typography.Text>}
      {q && soTien > 0 && soTien <= Math.min(d.daTra, q.soDu) && (
        <KhoiKq>
          <Dong a={`${q.ten} giảm`} tien={soTien} />
          <Dong a="Tiền đã thu của đơn" tien={d.daTra - soTien} />
          {f.gt.aiChiu && <Dong a={f.gt.aiChiu === 'gara' ? 'Lãi của đơn giảm' : `${d.ten} nợ lại`} tien={soTien} />}
        </KhoiKq>
      )}
    </HopForm>
  );
}

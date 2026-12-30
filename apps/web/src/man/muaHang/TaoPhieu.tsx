import { CAU, CAU_MUA, chuanHoaDon, congNgay, dinhDangSo, dinhDangTien, lechGia, type QtPhieuMua, taoQtPhieuMua, thanhTien, tongPhieuMua, trungDong, TEN_KHO } from '@garapro/core';
import { AppstoreOutlined, BarcodeOutlined, PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Divider, Flex, Result, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { z } from 'zod';
import { lay, type Tep } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { OChonHang } from '../../chung/chonHang.tsx';
import { chonDvtMua, chonNcc, chonNhanVien, type DanhMuc, heSoMua, type MatHang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Cau, Dong, HaiCot, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormMatHang } from '../kho/form.tsx';
import { type ChiTietBg, useBaoGia } from '../baoGia/chung.tsx';
import { FormNcc } from '../nhaCungCap/NhaCungCap.tsx';
import { type ChiTietMua, chonCachTra, type NccNo, useNcc, usePhieuMua } from './chung.tsx';
import { HopCanMua, HopQuetMa, type MonCan } from './hopHang.tsx';

export type DongMuaForm = { matHangId: number | null; dvt: string | null; soLuong: number | null; donGia: number | null; giam: number | null; baoGiaId: number | null };
export const DONG_TRONG: DongMuaForm = { matHangId: null, dvt: null, soLuong: null, donGia: null, giam: 0, baoGiaId: null };
const dongCua = (m: MatHang, tc: Partial<DongMuaForm> = {}): DongMuaForm => ({ ...DONG_TRONG, matHangId: m.id, dvt: m.dvt, soLuong: 1000, donGia: m.tungCo ? m.giaVon : null, ...tc });
/** Dòng chưa chọn hàng thì chỉ báo thiếu mã, không báo thêm thiếu đơn vị. */
export const boDvtTrong = <S extends z.ZodType>(schema: S): S =>
  z.preprocess((v) => ({ ...(v as object), dong: (v as { dong: DongMuaForm[] }).dong.map((d) => (d.matHangId ? d : { ...d, dvt: d.dvt ?? 'Cái' })) }), schema) as unknown as S;
type Nhap = { id: number; duLieu: Record<string, unknown> };

/** Giá lần trước theo đúng đơn vị đang mua. Món mới thì chưa có. */
export const giaLanTruoc = (dm: DanhMuc, d: DongMuaForm | undefined): number | null => {
  const m = dm.matHang.find((x) => x.id === d?.matHangId);
  return m?.tungCo ? thanhTien(heSoMua(dm, m, d?.dvt), m.giaVon) : null;
};
/** Trùng mã, thiếu giá thì nhắc giá lần trước. Dùng chung cho phiếu mua và nhập nhanh. */
export function loiDongMua(dm: DanhMuc, dong: DongMuaForm[]): Record<string, string | undefined> {
  return Object.fromEntries(dong.flatMap((d, i) => {
    const m = dm.matHang.find((x) => x.id === d.matHangId);
    const [trung, truoc] = [trungDong(dong, i), giaLanTruoc(dm, d)];
    return [[`dong.${i}.matHangId`, trung && m ? CAU_MUA.trungDong(m.ma, trung) : undefined], [`dong.${i}.donGia`, d.donGia === null && truoc !== null ? CAU_MUA.thieuGia(truoc) : undefined]];
  }));
}
export const canhBaoGia = (dm: DanhMuc, dong: DongMuaForm[]): Record<string, string | undefined> =>
  Object.fromEntries(dong.map((d, i) => {
    const truoc = giaLanTruoc(dm, d);
    return [`dong.${i}.donGia`, d.donGia !== null && truoc !== null ? lechGia(d.donGia, truoc, dm.quyTac.lechGiaNhap)?.cau : undefined];
  }));
export const tienDong = (d: DongMuaForm | undefined): number => (d && d.soLuong !== null && d.donGia !== null && d.soLuong > 0 && d.donGia >= 0 && (d.giam ?? 0) >= 0 && (d.giam ?? 0) <= 10_000 ? thanhTien(d.soLuong, d.donGia, d.giam ?? 0) : 0);

type ChoHang = { baoGiaId: number; matHangId: number; so: string; bienSo: string };
/** Món báo giá đang thiếu thành dòng hàng. Đã chọn nhà cung cấp thì chỉ lấy món mua ở đó. */
const dongThieu = (dm: DanhMuc, d: ChiTietBg, nccId: number | null): DongMuaForm[] =>
  d.hangThieu.filter((h) => !nccId || !h.ncc || h.ncc.nccId === nccId).flatMap((h) => {
    const m = dm.matHang.find((x) => x.id === h.matHangId);
    return m ? [dongCua(m, { soLuong: h.thieu, baoGiaId: d.id })] : [];
  });

/** Danh sách mở từ phần dự báo kho: "mã hàng:số lượng:đơn vị", cách nhau bằng dấu phẩy. */
const dongMua = (dm: DanhMuc, mua: string | null): DongMuaForm[] | undefined =>
  mua?.split(',').flatMap((x) => {
    const [id, sl, dvt] = x.split(':');
    const m = dm.matHang.find((y) => y.id === Number(id) && y.hoatDong);
    if (!m) return [];
    const d = dongCua(m, { soLuong: Number(sl) || 1000, dvt: dvt ?? m.dvt });
    return [{ ...d, donGia: giaLanTruoc(dm, d) }];
  });

export function TaoPhieu() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const { data: dm } = useDanhMuc();
  const { data: ncc } = useNcc();
  const { data: phieu, error } = usePhieuMua(id);
  const maNhap = q.get('nhap');
  const { data: nhap } = useQuery({ queryKey: ['nhap', 'phieu_mua'], queryFn: () => lay<Nhap[]>('/nhap?loai=phieu_mua'), enabled: Boolean(maNhap) });
  const { data: bg } = useBaoGia(q.get('bao-gia'));
  const { data: soTiep } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  if (error) return <Result status="404" title={error.message} extra={<Link to="/mua-hang"><Button type="primary">Về danh sách phiếu mua</Button></Link>} />;
  if (!dm || !ncc || (id && !phieu) || (maNhap && !nhap) || (q.get('bao-gia') && !bg)) return null;
  const n = nhap?.find((x) => x.id === Number(maNhap));
  const nccId = Number(q.get('ncc')) || (bg?.hangThieu.find((h) => h.ncc)?.ncc?.nccId ?? null);
  return <Form key={`${id ?? ''}-${n?.id ?? ''}`} dm={dm} dsNcc={ncc} cu={phieu} nhap={n} soTiep={soTiep?.MH} nccId={nccId} san={bg ? dongThieu(dm, bg, Number(q.get('ncc')) || null) : dongMua(dm, q.get('mua'))} hang={dm.matHang.find((m) => m.id === Number(q.get('hang')))} />;
}

function Form({ dm, dsNcc, cu, nhap, soTiep, nccId, san, hang }: { dm: DanhMuc; dsNcc: NccNo[]; cu?: ChiTietMua | undefined; nhap?: Nhap | undefined; soTiep?: string | undefined; nccId: number | null; san?: DongMuaForm[] | undefined; hang?: MatHang | undefined }) {
  const { homNay, nguoi } = usePhien();
  const di = useNavigate();
  const gui = useGui();
  const { notification } = App.useApp();
  const [mo, datMo] = useState<'ncc' | 'can-mua' | 'quet' | null>(null);
  const [tao, datTao] = useState<{ i: number; go: string } | null>(null);
  const [tep, datTep] = useState<Tep[]>((nhap?.duLieu.tep as Tep[]) ?? []);
  const [xong, datXong] = useState(false);
  const han = (id: number | null | undefined, tu: string) => congNgay(tu, dsNcc.find((n) => n.id === id)?.soNgayNo ?? 30);
  const p = cu?.phieu;
  const dauNcc = nccId ?? hang?.nccId ?? null;
  const schema = useMemo(() => boDvtTrong(taoQtPhieuMua(dm.donVi)), [dm.donVi]);
  const f = useBieuMau<typeof QtPhieuMua, { id: number; so: string; tong: number }>({
    schema,
    dau: {
      nccId: p?.nccId ?? (dauNcc as never), ngayDat: p?.ngayDat ?? homNay, henGiao: p?.henGiao ?? homNay, nguoiDatId: p ? p.nguoiDatId : (dm.nhanVien.find((n) => n.ten === nguoi.ten && n.hoatDong)?.id ?? null),
      kyHieu: p?.kyHieu ?? '', soHoaDon: p?.soHoaDon ?? '', ngayHoaDon: p?.ngayHoaDon ?? null, cachTra: p ? (p.quyId ?? (p.cachTra as 'ghi_no')) : 'ghi_no', hanTra: p ? p.hanTra : dauNcc ? han(dauNcc, homNay) : null, vanChuyen: p?.vanChuyen ?? 0, ghiChu: p?.ghiChu ?? '',
      dong: (cu?.dong.map((d) => ({ matHangId: d.matHangId, dvt: d.dvt, soLuong: d.soLuong, donGia: d.donGia, giam: d.giam, baoGiaId: d.baoGiaId })) ?? (san?.length ? san : [hang ? dongCua(hang) : DONG_TRONG])) as never,
      ...(nhap?.duLieu.form as object | undefined),
      id: p?.id ?? null, nhapId: nhap?.id ?? null, tepIds: [],
    },
    duong: '/mua-hang/luu',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => ({ ngayDat: gt.ngayDat > homNay && CAU.chuaToi, ngayHoaDon: Boolean(gt.ngayHoaDon && gt.ngayHoaDon > homNay) && CAU.chuaToi, ...loiDongMua(dm, gt.dong as DongMuaForm[]) }),
    canhBaoThem: (gt) => canhBaoGia(dm, gt.dong as DongMuaForm[]),
    xong: (kq) => {
      notification.success({ title: `Đã lưu phiếu mua ${kq.so}`, description: `Tổng ${dinhDangTien(kq.tong)}. Kho và quỹ chưa đổi, bấm Nhận hàng khi hàng về.` });
      datXong(true);
      void di(`/mua-hang/${kq.id}`, { replace: true, state: DA_LUU });
    },
  });
  const { data: choHang } = useQuery({ queryKey: ['mua-hang', 'cho-hang'], queryFn: () => lay<ChoHang[]>('/mua-hang/cho-hang') });
  const dong = f.gt.dong as DongMuaForm[];
  const dsMuaCho = (i: number) => {
    const cho = (choHang ?? []).filter((c) => c.matHangId === dong[i]?.matHangId).map((c) => ({ value: c.baoGiaId, label: `${c.so}, ${c.bienSo}` }));
    const goc = cu?.dong.find((d) => d.matHangId === dong[i]?.matHangId)?.muaCho;
    return goc && !cho.some((c) => c.value === goc.id) ? [...cho, { value: goc.id, label: `${goc.so}, ${goc.bienSo}` }] : cho;
  };
  const n = dsNcc.find((x) => x.id === f.gt.nccId);
  const hangCua = (i: number) => dm.matHang.find((m) => m.id === dong[i]?.matHangId);
  const dongSai = dong.map((_, i) => i).filter((i) => Object.keys(f.loi).some((o) => o.startsWith(`dong.${i}.`)));
  const t = tongPhieuMua(dong.filter((d) => tienDong(d) > 0 || d.donGia === 0).map((d) => ({ soLuong: Math.max(0, d.soLuong ?? 0), donGia: d.donGia ?? 0, giam: d.giam ?? 0 })), Math.max(0, f.gt.vanChuyen ?? 0));
  const soMon = dong.filter((d) => d.matHangId).length;
  const datHang = (i: number, m: MatHang | undefined) => {
    if (m) f.datO(`dong.${i}`, { ...dong[i], baoGiaId: null, matHangId: m.id, dvt: m.dvt, soLuong: dong[i]?.soLuong ?? 1000, donGia: m.tungCo ? m.giaVon : null });
  };
  const them = (ds: DongMuaForm[]) => f.dat({ dong: [...dong.filter((d) => d.matHangId || d.soLuong || d.donGia), ...ds] as never });
  const themCanMua = (ds: MonCan[]) => them(ds.filter((m) => !dong.some((d) => d.matHangId === m.matHangId)).map((m) => ({ ...DONG_TRONG, matHangId: m.matHangId, dvt: m.dvtMua, soLuong: m.soLuongMua, donGia: m.donGia })));
  const quet = (m: MatHang) => {
    const i = dong.findIndex((d) => d.matHangId === m.id);
    if (i < 0) them([dongCua(m)]);
    else f.datO(`dong.${i}.soLuong`, (dong[i]?.soLuong ?? 0) + 1000);
  };
  const luuNhap = async () => {
    const kq = await gui<{ id: number }>('/nhap/luu', { id: f.gt.nhapId, loai: 'phieu_mua', ten: `Phiếu mua ${n?.ten ?? 'chưa chọn nhà cung cấp'}, ${soMon} món, ${dinhDangTien(t.tong)}`, duLieu: { form: { ...f.gt, tepIds: [] }, tep } });
    if (kq) notification.success({ title: 'Đã lưu nháp', description: 'Mở lại ở màn Mua hàng. Kho và công nợ chưa thay đổi.' });
    return kq;
  };
  const o = (cot: string, i: number, ten: string) => ({ f, o: `dong.${i}.${cot}`, nhan: `Dòng ${i + 1}, ${ten}`, anNhan: true });
  const hoaDon = chuanHoaDon(f.gt.soHoaDon);
  const ten = p ? `Sửa phiếu mua ${p.so}` : `Tạo phiếu mua ${soTiep ?? ''}`.trim();
  return (
    <Trang duong={[<Link key="m" to="/mua-hang">Mua hàng</Link>, ...(p ? [<Link key="p" to={`/mua-hang/${p.id}`}>{p.so}</Link>] : [])]} ten={ten} phu="Đặt hàng trước, nhận hàng sau. Kho chỉ tăng khi bấm Nhận hàng"
      nut={
        <>
          <Button onClick={() => void di(p ? `/mua-hang/${p.id}` : '/mua-hang')}>Hủy</Button>
          {!p && <Button onClick={() => void luuNhap().then((kq) => { if (kq) { datXong(true); void di('/mua-hang', { state: DA_LUU }); } })}>Lưu nháp</Button>}
          <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu phiếu mua</Button>
        </>
      }>
      <KhungLoi f={f} />
      <Vung ten="Nhà cung cấp và hóa đơn" phai={<Button type="link" size="small" onClick={() => datMo('ncc')}>Thêm nhà cung cấp</Button>}>
        <Luoi cot={4}>
          <O f={f} o="nccId" nhan="Nhà cung cấp" batBuoc kieu="chon" luaChon={chonNcc(dm.ncc)} tot={n && `Đang nợ ${dinhDangTien(n.dangNo)}`} khiDoi={(v) => f.gt.cachTra === 'ghi_no' && f.dat({ hanTra: han(v, f.gt.ngayHoaDon ?? f.gt.ngayDat) })} />
          <O f={f} o="ngayDat" nhan="Ngày đặt" batBuoc kieu="ngay" />
          <O f={f} o="henGiao" nhan="Hẹn giao" batBuoc kieu="ngay" />
          <O f={f} o="nguoiDatId" nhan="Người đặt" kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} chon={{ allowClear: true }} />
          <O f={f} o="kyHieu" nhan="Ký hiệu hóa đơn" goiY="Để trống nếu chưa có hóa đơn" chuan={(s) => s.toUpperCase().replace(/\s/g, '')} />
          <O f={f} o="soHoaDon" nhan="Số hóa đơn" tot={hoaDon !== '' && n && f.xem !== null && !f.moiLoi.soHoaDon && 'Chưa nhập lần nào'} khiDoi={(v) => v && !f.gt.ngayHoaDon && f.dat({ ngayHoaDon: f.gt.ngayDat })} />
          <O f={f} o="ngayHoaDon" nhan="Ngày hóa đơn" kieu="ngay" batBuoc={Boolean(f.gt.soHoaDon)} />
        </Luoi>
      </Vung>
      <Vung ten="Hàng mua" phai={
        <Flex gap={8} wrap>
          <Button icon={<PlusOutlined aria-hidden />} onClick={() => f.dat({ dong: [...dong, { ...DONG_TRONG }] as never })}>Thêm dòng</Button>
          <Button icon={<AppstoreOutlined aria-hidden />} onClick={() => datMo('can-mua')}>Chọn hàng cần mua</Button>
          <Button icon={<BarcodeOutlined aria-hidden />} onClick={() => datMo('quet')}>Quét mã vạch</Button>
        </Flex>
      }>
        <BangNhap f={f} anNut dongMoi={() => ({ ...DONG_TRONG })}
          cot={[
            {
              ten: 'Hàng', rong: 280,
              o: (i) => {
                const truoc = giaLanTruoc(dm, dong[i]);
                return <OChonHang {...o('matHangId', i, 'mã hàng')} ds={dm.matHang} khiDoi={(m) => datHang(i, m)} goiY={hangCua(i) && (truoc === null ? 'Mua lần đầu' : `Lần trước ${dinhDangTien(truoc)}`)}
                  khongCo={(go) => <Flex vertical gap={4}><span>Chưa có mã này. Tạo mới?</span><Button size="small" type="primary" onMouseDown={(e) => e.preventDefault()} onClick={() => datTao({ i, go })}>Tạo hàng mới</Button></Flex>} />;
              },
            },
            { ten: 'Kho', rong: 100, o: (i) => <span style={{ whiteSpace: 'nowrap' }}>{hangCua(i) && TEN_KHO[hangCua(i)?.kho ?? 'phu_tung'].replace('Kho ', '')}</span> },
            { ten: 'ĐVT', rong: 90, o: (i) => <O {...o('dvt', i, 'đơn vị')} kieu="chon" luaChon={chonDvtMua(dm, hangCua(i))} cho="" khiDoi={(v) => { const m = hangCua(i); if (m?.tungCo) f.datO(`dong.${i}`, { ...dong[i], dvt: v, donGia: thanhTien(heSoMua(dm, m, v), m.giaVon) }); }} /> },
            { ten: 'SL', rong: 90, phai: true, o: (i) => <O {...o('soLuong', i, 'số lượng')} kieu="sl" /> },
            { ten: 'Đơn giá nhập', rong: 140, phai: true, o: (i) => <O {...o('donGia', i, 'đơn giá')} kieu="tien" hauTo="" /> },
            { ten: 'Giảm', rong: 80, phai: true, o: (i) => <O {...o('giam', i, 'giảm giá')} kieu="pt" /> },
            { ten: 'Thành tiền', rong: 110, phai: true, o: (i) => <b>{dinhDangSo(tienDong(dong[i]))}</b> },
            ...(choHang?.length || dong.some((d) => d.baoGiaId) ? [{ ten: 'Mua cho', rong: 190, o: (i: number) => <O {...o('baoGiaId', i, 'mua cho')} kieu="chon" luaChon={dsMuaCho(i)} cho="Để kho" chon={{ allowClear: true }} khiDoi={(v) => v === undefined && f.datO(`dong.${i}.baoGiaId`, null)} /> }] : []),
          ]} />
      </Vung>
      <HaiCot rong={340}
        trai={
          <>
            <Vung ten="Thanh toán">
              <Luoi cot={3}>
                <O f={f} o="cachTra" nhan="Cách trả" batBuoc kieu="chon" luaChon={chonCachTra(dm, n?.traTruoc ?? 0)} goiY={f.gt.cachTra !== 'ghi_no' && 'Trừ tiền khi nhận hàng'} khiDoi={(v) => f.dat({ hanTra: v === 'ghi_no' ? han(f.gt.nccId, f.gt.ngayHoaDon ?? f.gt.ngayDat) : null })} />
                {f.gt.cachTra === 'ghi_no' && <O f={f} o="hanTra" nhan="Hạn trả" batBuoc kieu="ngay" goiY={n && 'Tự lấy theo số ngày cho nợ'} />}
                <O f={f} o="vanChuyen" nhan="Tiền vận chuyển" kieu="tien" goiY="Cộng vào nợ, không vào giá vốn" />
                <O f={f} o="ghiChu" nhan="Ghi chú" kieu="dai" rong={3} />
              </Luoi>
            </Vung>
            <Vung ten="Ảnh hóa đơn, phiếu giao hàng">
              {cu && cu.tep.length > 0 && <Typography.Paragraph type="secondary">Phiếu đã có {cu.tep.length} ảnh. Thêm ảnh mới ở đây.</Typography.Paragraph>}
              <TaiTep ds={tep} doi={datTep} />
            </Vung>
          </>
        }
        phai={
          <Vung ten="Tổng phiếu mua">
            <Dong a={`Tiền hàng, ${soMon} món`} tien={t.tienHang} />
            {dongSai.length > 0 ? <Cau>{`Tổng chưa đúng vì ${dongSai.map((i) => `dòng ${i + 1}`).join(' và ')} đang sai.`}</Cau> : (
              <>
                <Dong a="Giảm giá" tien={t.giamGia} />
                <Dong a="Vận chuyển" tien={t.vanChuyen} />
                <Dong a="Tổng phiếu mua" tien={t.tong} dam mau={MAU.lam} />
                {n && f.gt.cachTra === 'ghi_no' && <><Divider style={{ margin: '8px 0' }} /><Dong a={`Nợ ${n.ten} sau khi nhận`} tien={n.dangNo + t.tong} /></>}
              </>
            )}
          </Vung>
        } />
      {mo === 'ncc' && <FormNcc dong={() => datMo(null)} xong={(kq) => f.dat({ nccId: kq.id as never, ...(f.gt.hanTra ? {} : { hanTra: congNgay(f.gt.ngayDat, 30) }) })} />}
      {mo === 'can-mua' && <HopCanMua dm={dm} nccId={f.gt.nccId} dong={() => datMo(null)} chon={themCanMua} />}
      {mo === 'quet' && <HopQuetMa dm={dm} dong={() => datMo(null)} them={quet} />}
      {tao && <FormMatHang dm={dm} dau={/^[a-z]{2}-?\d+$/i.test(tao.go) ? { ma: tao.go.toUpperCase() } : { ten: tao.go }} dong={() => datTao(null)} xong={(kq, dl) => f.datO(`dong.${tao.i}`, { ...dong[tao.i], matHangId: kq.id, dvt: dl.dvt, soLuong: dong[tao.i]?.soLuong ?? 1000, donGia: dl.giaVon || null })} />}
      <RoiTrang chan={f.daDoi && !xong} ke={`Phiếu mua đang nhập có ${soMon} dòng hàng chưa lưu.`} luuNhap={p ? undefined : luuNhap} />
    </Trang>
  );
}

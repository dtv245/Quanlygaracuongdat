import { CAU_BAN, cong, dinhDangNgay, dinhDangSoLuong, dinhDangTien, laVangLai, type QtDonLe, taoQtDonLe, TEN_VANG_LAI } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Checkbox, Flex, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { type BanNhap, useBanNhap, useLuuNhap } from '../../chung/banNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonKhach, chonQuySoDu, chonXe, type DanhMuc, useDanhMuc } from '../../chung/danhMuc.ts';
import { Dong, HaiCot, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { BangHangMuc, boDongTrong, boTrongTruoc, canhBaoGiaBan, cauDongSai, type DongForm, dongCong, dongHang, dongSai, OGiamTien, tienDong, useGiaTruoc } from '../baoGia/chung.tsx';
import { HopChonPhuTung, HopThemCong } from '../baoGia/hopThem.tsx';
import { FormKhachXe } from '../khachXe/form.tsx';
import { type ChiTietDon, quyThu, useDon } from './chung.tsx';

export function BanLe() {
  const [q] = useSearchParams();
  const maNhap = q.get('nhap');
  const { data: dm } = useDanhMuc();
  const { data: nhap } = useBanNhap('don_ban_le', Boolean(maNhap));
  const { data: cu } = useDon(q.get('tu') ?? undefined);
  const { data: soTiep } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  if (!dm || !soTiep || (maNhap && !nhap) || (q.get('tu') && !cu)) return null;
  const n = nhap?.find((x) => x.id === Number(maNhap));
  return <Form key={`${n?.id ?? ''}-${cu?.id ?? ''}`} dm={dm} soTiep={soTiep.BH ?? ''} nhap={n} cu={cu} />;
}

const tongSauGiam = (ds: DongForm[], giamTien: number | null | undefined): number => { const t = cong(ds, tienDong); return t - Math.min(Math.max(giamTien ?? 0, 0), t); };

type NoCu = { khachId: number; quaHan: { gocSo: string; hanTra: string; con: number }[]; tongNo: number };

function Form({ dm, soTiep, nhap, cu }: { dm: DanhMuc; soTiep: string; nhap?: BanNhap | undefined; cu?: ChiTietDon | undefined }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  const { notification } = App.useApp();
  const gia = useGiaTruoc();
  const [mo, datMo] = useState<'cong' | 'phu-tung' | 'khach' | null>(null);
  const [xong, datXong] = useState(false);
  const quy = quyThu(dm);
  const tuCu = (): DongForm[] => (cu?.dong ?? []).flatMap((x) => { const m = dm.matHang.find((y) => y.id === x.matHangId); return m ? [dongHang(m, { soLuong: x.soLuong, donGia: x.donGia, baoHanhThang: x.baoHanhThang })] : [dongCong(dm.congTho.find((c) => c.id === x.congThoId) ?? { ten: x.ten }, { soLuong: x.soLuong, donGia: x.donGia, dvt: x.dvt, baoHanhThang: x.baoHanhThang })]; });
  const schema = useMemo(() => boTrongTruoc(taoQtDonLe(dm.donVi)), [dm.donVi]);
  const f = useBieuMau<typeof QtDonLe, { id: number; so: string; tong: number; phieu: { id: number; so: string }[]; choDuyet?: number }>({
    schema,
    dau: {
      vangLai: laVangLai(cu?.chuXe), khachId: laVangLai(cu?.chuXe) ? null : (cu?.don.khachId ?? null), xeId: cu?.don.xeId ?? null, loaiKhach: cu?.loaiKhach === 'cong_ty' ? 'cong_ty' : 'le', ngay: homNay, dong: tuCu() as never, giamTien: cong(cu?.dong ?? [], (x) => x.giamTien),
      thuNgay: null, quyId: quy.find((q) => q.loai === 'tien_mat')?.id ?? null, maGiaoDich: '', ghiNo: 0, hanTra: null, ghiChu: '', ...nhap?.duLieu, nhapId: nhap?.id ?? null,
    },
    duong: '/don-ban/ban-le',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, dong: boDongTrong(gt.dong as unknown as DongForm[]) }),
    kiemThem: (gt) => {
      const ds = boDongTrong(gt.dong as unknown as DongForm[]);
      const daLay = new Map<number, number>();
      const loi: Record<string, string | false | undefined> = {
        ngay: gt.ngay > homNay && 'Ngày này chưa tới',
        maGiaoDich: (gt.thuNgay ?? 0) > 0 && dm.quy.find((q) => q.id === gt.quyId)?.loai === 'ngan_hang' && !gt.maGiaoDich?.trim() && 'Nhập mã giao dịch sau khi thấy tiền về tài khoản',
      };
      ds.forEach((x, i) => {
        const m = dm.matHang.find((y) => y.id === x.matHangId);
        if (!m || !x.soLuong) return;
        const con = Math.max(0, m.ton - m.giu) - (daLay.get(m.id) ?? 0);
        daLay.set(m.id, (daLay.get(m.id) ?? 0) + x.soLuong);
        if (x.soLuong > con) loi[`dong.${i}.soLuong`] = `Kho còn ${dinhDangSoLuong(Math.max(0, con))}, thiếu ${dinhDangSoLuong(x.soLuong - Math.max(0, con))}`;
      });
      const tong = tongSauGiam(ds, gt.giamTien);
      const co = (gt.thuNgay ?? 0) + (gt.ghiNo ?? 0);
      if (tong > 0 && co !== tong) loi[gt.vangLai ? 'thuNgay' : 'ghiNo'] = gt.vangLai ? CAU_BAN.vangLaiTraDu(tong) : CAU_BAN.thieuDon(tong, co);
      return loi;
    },
    canhBaoThem: (gt) => canhBaoGiaBan(dm, gia, gt.dong as unknown as DongForm[], 0, gt.giamTien ?? 0),
    xong: (kq) => {
      if (!kq.choDuyet) {
        notification.success({ title: `Đã lưu đơn ${kq.so}, ${dinhDangTien(kq.tong)}`, description: 'Kho đã trừ hàng.', btn: kq.phieu[0] && <Button size="small" href={`/in/phieu/${kq.phieu[0].id}`} target="_blank">In phiếu thu {kq.phieu[0].so}</Button> });
        datXong(true);
        void di(`/ban-hang/${kq.id}`, { replace: true, state: DA_LUU });
      } else {
        datXong(true);
        void di('/ban-hang', { replace: true, state: DA_LUU });
      }
    },
  });
  const gt = f.gt;
  const ds = gt.dong as unknown as DongForm[];
  const tienHang = cong(ds, tienDong);
  const tong = tongSauGiam(ds, gt.giamTien);
  const sai = dongSai(f, ds);
  const { data: no } = useQuery({ queryKey: ['khach', 'no', gt.khachId], queryFn: () => lay<NoCu>(`/khach/no?id=${gt.khachId}`), enabled: Boolean(gt.khachId) });
  const luuNhap = useLuuNhap({ f, loai: 'don_ban_le', xong, ten: `Đơn bán lẻ ${gt.vangLai ? TEN_VANG_LAI.toLowerCase() : (dm.khach.find((k) => k.id === gt.khachId)?.ten ?? 'chưa chọn khách')}, ${dinhDangTien(tong)}`, duLieu: { ...gt, nhapId: undefined } });
  const them = (x: DongForm[]) => f.dat({ dong: [...boDongTrong(ds), ...x] as never });
  const quaHan = no?.quaHan[0];
  const q = dm.quy.find((x) => x.id === gt.quyId);
  const khop = tong > 0 && (gt.thuNgay ?? 0) + (gt.ghiNo ?? 0) === tong;
  return (
    <Trang duong={[<Link key="b" to="/ban-hang">Bán hàng</Link>]} ten={`Tạo đơn bán ${soTiep}`} phu="Bán lẻ, không qua báo giá"
      nut={
        <>
          <Button onClick={() => void di('/ban-hang')}>Hủy</Button>
          <Button onClick={() => void luuNhap().then((kq) => { if (kq) { datXong(true); void di('/ban-hang', { state: DA_LUU }); } })}>Lưu nháp</Button>
          <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu đơn và xuất kho</Button>
        </>
      }>
      <KhungLoi f={f} />
      <Vung ten="Khách và xe" phai={<Checkbox checked={Boolean(gt.vangLai)} onChange={(e) => f.dat(e.target.checked ? { vangLai: true, khachId: null, xeId: null, loaiKhach: 'le', ghiNo: 0, hanTra: null } : { vangLai: false })}>Khách vãng lai</Checkbox>}>
        {gt.vangLai ? (
          <Luoi cot={4}>
            <O f={f} o="ngay" nhan="Ngày bán" batBuoc kieu="ngay" />
            <Typography.Text type="secondary" style={{ gridColumn: 'span 3', alignSelf: 'center' }}>Không cần tên, số điện thoại, biển số. Khách trả đủ tiền ngay, không ghi nợ. Kho vẫn trừ hàng như đơn thường.</Typography.Text>
          </Luoi>
        ) : <Luoi cot={4}>
          <O f={f} o="khachId" nhan="Khách hàng" batBuoc kieu="chon" luaChon={chonKhach(dm.khach.filter((k) => k.loai !== 'cong_ty_bh'))} phai={<Button type="link" size="small" style={{ padding: 0 }} onClick={() => datMo('khach')}>Thêm khách</Button>}
            khiDoi={(id) => { const k = dm.khach.find((x) => x.id === id); const xe = dm.xe.filter((x) => x.khachId === id); f.dat({ xeId: xe.length === 1 ? (xe[0]?.id ?? null) : null, loaiKhach: k?.loai === 'cong_ty' ? 'cong_ty' : 'le' }); }}
            tot={no && no.tongNo === 0 && 'Không có nợ cũ'} canhBao={no && no.tongNo > 0 && (quaHan ? `Còn ${dinhDangTien(cong(no.quaHan, (x) => x.con))} quá hạn ở đơn ${quaHan.gocSo}` : `Đang nợ ${dinhDangTien(no.tongNo)}, chưa đến hạn`)} />
          <O f={f} o="xeId" nhan="Biển số" kieu="chon" luaChon={chonXe(dm.xe.filter((x) => !gt.khachId || x.khachId === gt.khachId))} chon={{ allowClear: true }} khiDoi={(id) => { const x = dm.xe.find((y) => y.id === id); if (x && !gt.khachId) f.dat({ khachId: x.khachId }); }} goiY="Để trống nếu khách chỉ mua hàng" />
          <O f={f} o="loaiKhach" nhan="Loại khách" batBuoc kieu="chon" luaChon={[{ value: 'le', label: 'Khách lẻ' }, { value: 'cong_ty', label: 'Công ty' }]} />
          <O f={f} o="ngay" nhan="Ngày bán" batBuoc kieu="ngay" />
        </Luoi>}
      </Vung>
      <Vung ten="Hàng và việc" phai={<Flex gap={8} wrap><Button onClick={() => datMo('cong')}>Thêm công thợ</Button><Button onClick={() => datMo('phu-tung')}>Thêm phụ tùng</Button></Flex>}>
        <BangHangMuc f={f} dm={dm} banLe />
        {!ds.length && !f.loi.dong && <Typography.Text type="secondary">Chưa có hàng nào. Bấm Thêm phụ tùng hoặc Thêm công thợ.</Typography.Text>}
      </Vung>
      <HaiCot rong={360}
        trai={
          <Vung ten="Thu tiền">
            <Luoi>
              <O f={f} o="thuNgay" nhan="Thu ngay" batBuoc kieu="tien" phai={tong > 0 && <Button type="link" size="small" style={{ padding: 0 }} onClick={() => f.dat({ thuNgay: tong, ghiNo: 0, hanTra: null })}>Thu đủ {dinhDangTien(tong)}</Button>} />
              <O f={f} o="quyId" nhan="Thu vào quỹ" batBuoc={(gt.thuNgay ?? 0) > 0} kieu="chon" luaChon={chonQuySoDu(quy)} />
              {q?.loai === 'ngan_hang' && (gt.thuNgay ?? 0) > 0 && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" batBuoc />}
              {!gt.vangLai && <O f={f} o="ghiNo" nhan="Ghi nợ" kieu="tien" tot={khop && `Khớp với tổng đơn ${dinhDangTien(tong)}`} />}
              {!gt.vangLai && <O f={f} o="hanTra" nhan="Hạn trả" batBuoc={(gt.ghiNo ?? 0) > 0} kieu="ngay" cho={(gt.ghiNo ?? 0) > 0 ? 'Chưa nhập' : 'Không cần'} />}
              <O f={f} o="ghiChu" nhan="Ghi chú" rong={2} />
            </Luoi>
          </Vung>
        }
        phai={
          <Vung ten="Tổng đơn">
            {sai.length > 0 && <Typography.Text type="danger">{cauDongSai(sai)}</Typography.Text>}
            <Dong a="Tiền hàng" tien={tienHang} />
            <OGiamTien f={f} tong={tong} />
            <Dong a="Tổng đơn" tien={tong} dam mau={MAU.lam} />
            <Dong a={(gt.thuNgay ?? 0) > 0 && q ? `Thu ngay, vào ${q.ten}` : 'Thu ngay'} tien={gt.thuNgay ?? 0} />
            {!gt.vangLai && <Dong a={gt.hanTra ? `Ghi nợ, hạn ${dinhDangNgay(gt.hanTra)}` : 'Ghi nợ'} tien={gt.ghiNo ?? 0} />}
          </Vung>
        } />
      {mo === 'cong' && <HopThemCong dm={dm} noi="đơn" dong={() => datMo(null)} them={(x) => them([x])} />}
      {mo === 'phu-tung' && <HopChonPhuTung dm={dm} dongXe={dm.xe.find((x) => x.id === gt.xeId)?.dongXe ?? ''} noi="đơn" dong={() => datMo(null)} them={them} />}
      {mo === 'khach' && <FormKhachXe dm={dm} dong={() => datMo(null)} xong={(kq) => f.dat({ khachId: kq.khachId, xeId: kq.xeId })} />}
      <RoiTrang chan={f.daDoi && !xong} ke="Đơn bán lẻ chưa lưu, kho và quỹ chưa thay đổi." luuNhap={luuNhap} />
    </Trang>
  );
}

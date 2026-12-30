import { CAU, CAU_MUA, choSoLe, cong, dinhDangNgay, dinhDangSo, dinhDangSoLuong, dinhDangTien, laSoTron, lechGia, QtNhanHang, thanhTien, thuongDau } from '@garapro/core';
import { App, Button, Flex, Radio, Result, Steps, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { lay, type Tep } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonNhanVien, type DanhMuc, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Cau, Dong, HaiCot, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormNhanVien } from '../nhanVien/form.tsx';
import { type ChiTietMua, chonCachTra, usePhieuMua } from './chung.tsx';

type DongNhan = { dongId: number; thucNhan: number | null; loi: number | null; loiGi: string | null; donGia: number | null };
type KetQua = { id: number; so: string; tong: number; daTra: number; noThem: number; soMon: number; choGiao: { ten: string; dvt: string; soLuong: number }[] };
type Nhap = { id: number; duLieu: { form: object; tep: Tep[] } };

export function NhanHang() {
  const { id } = useParams();
  const { data: d, error } = usePhieuMua(id);
  const { data: dm } = useDanhMuc();
  const { data: nhap } = useQuery({ queryKey: ['nhap', `nhan_hang_${id}`], queryFn: () => lay<Nhap[]>(`/nhap?loai=nhan_hang_${id}`), refetchOnWindowFocus: false });
  if (error) return <Result status="404" title={error.message} extra={<Link to="/mua-hang"><Button type="primary">Về danh sách phiếu mua</Button></Link>} />;
  if (!d || !dm || !nhap) return null;
  if (d.phieu.trangThai !== 'cho_giao' && d.phieu.trangThai !== 'nhan_mot_phan') return <Result status="info" title={d.phieu.trangThai === 'da_huy' ? `${d.phieu.so} đã hủy rồi` : `${d.phieu.so} đã nhập kho đủ.`} extra={<Link to={`/mua-hang/${id}`}><Button type="primary">Xem phiếu {d.phieu.so}</Button></Link>} />;
  return <Form d={d} dm={dm} nhap={nhap[0]} />;
}

function Form({ d, dm, nhap }: { d: ChiTietMua; dm: DanhMuc; nhap?: Nhap | undefined }) {
  const { homNay, nguoi } = usePhien();
  const di = useNavigate();
  const gui = useGui();
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>(nhap?.duLieu.tep ?? []);
  const maNhap = useRef(nhap?.id ?? null);
  const [xong, datXong] = useState(false);
  const [themNguoi, datThemNguoi] = useState(false);
  const { phieu: p } = d;
  const cho = d.dong.filter((x) => x.choGiao > 0);
  const lanDau = d.lanNhan.length === 0;
  const traNgay = p.cachTra !== 'ghi_no';
  const f = useBieuMau<typeof QtNhanHang, KetQua>({
    schema: QtNhanHang,
    dau: {
      phieuMuaId: p.id, ngay: homNay, nguoiNhanId: dm.nhanVien.find((n) => n.hoatDong && n.ten === nguoi.ten)?.id ?? (null as never), nguoiGiao: '', xuLyLoi: 'doi',
      dong: cho.map((x) => ({ dongId: x.id, thucNhan: x.choGiao, loi: 0, loiGi: '', donGia: x.donGia })),
      tra: { kieu: traNgay ? 'tra_ngay' : 'ghi_no', cach: traNgay ? (p.quyId ?? 'tra_truoc') : null, soTien: null, maGiaoDich: '', hanTra: p.hanTra ?? d.khoan?.hanTra ?? null },
      ...(nhap?.duLieu.form as object | undefined),
      nhapId: null, tepIds: [],
    },
    duong: '/mua-hang/nhan',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, nhapId: maNhap.current, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => ({
      ngay: gt.ngay > homNay ? CAU.chuaToi : gt.ngay < p.ngayDat && CAU_MUA.truocNgayDat(p.ngayDat),
      'tra.maGiaoDich': gt.tra.kieu !== 'ghi_no' && !gt.tra.maGiaoDich && dm.quy.find((q) => q.id === gt.tra.cach)?.loai === 'ngan_hang' && CAU_MUA.thieuMaGd,
      ...Object.fromEntries((gt.dong as DongNhan[]).flatMap((x, i) => {
        const g = cho[i];
        if (!g) return [];
        const thua = (x.thucNhan ?? 0) - g.choGiao;
        const le = (v: number | null) => (v !== null && !choSoLe(g.dvt, dm.donVi) && !laSoTron(v) ? CAU_MUA.soTron(g.dvt) : undefined);
        return [[`dong.${i}.thucNhan`, thua > 0 ? CAU_MUA.nhanThua(dinhDangSoLuong(g.choGiao), g.dvt, dinhDangSoLuong(thua)) : le(x.thucNhan)], [`dong.${i}.loi`, le(x.loi)]];
      })),
    }),
    canhBaoThem: (gt) => Object.fromEntries((gt.dong as DongNhan[]).map((x, i) => {
      const g = cho[i];
      return [`dong.${i}.donGia`, g && g.giaVonCu !== null && x.donGia !== null && x.donGia !== g.donGia ? lechGia(x.donGia, thanhTien(g.heSo, g.giaVonCu), dm.quyTac.lechGiaNhap)?.cau : undefined];
    })),
    xong: (kq) => {
      notification.success({
        title: `Đã nhập kho ${kq.so}`,
        description: `${kq.soMon} món vào kho. ${[kq.daTra ? `Đã trả ${dinhDangTien(kq.daTra)}` : '', kq.noThem ? `Nợ ${d.ncc.ten} thêm ${dinhDangTien(kq.noThem)}` : ''].filter(Boolean).join('. ') || 'Công nợ không đổi'}.${kq.choGiao.length ? ` Còn chờ giao ${kq.choGiao.map((c) => `${dinhDangSoLuong(c.soLuong)} ${thuongDau(c.ten)}`).join(', ')}.` : ''}`,
      });
      datXong(true);
      void di(`/mua-hang/${p.id}`, { replace: true, state: DA_LUU });
    },
  });
  const dong = f.gt.dong as DongNhan[];
  const { tra } = f.gt;
  const tinh = cho.map((g, i) => {
    const x = dong[i];
    const [nhan, loi, gia] = [x?.thucNhan ?? 0, x?.loi ?? 0, x?.donGia ?? 0];
    const vao = Math.max(0, nhan - loi);
    const hangDoi = Math.min(vao, g.choDoi);
    return { g, nhan, loi, vao, hangDoi, sai: nhan > g.choGiao || nhan < 0 || loi > nhan, tien: thanhTien(vao - hangDoi, gia, g.giam), tienLoi: thanhTien(loi, gia, g.giam), theoPhieu: thanhTien(Math.max(0, g.choGiao - g.choDoi), g.donGia, g.giam) };
  });
  const vanChuyen = lanDau ? p.vanChuyen : 0;
  const tong = cong(tinh, (t) => t.tien) + vanChuyen;
  const sai = tinh.filter((t) => t.sai);
  const coLoi = tinh.some((t) => t.loi > 0);
  const quy = dm.quy.find((q) => q.id === tra.cach);
  const o = (i: number, cot: string, ten: string) => ({ f, o: `dong.${i}.${cot}`, nhan: `${cho[i]?.ma}, ${ten}`, anNhan: true });
  const gopY = tinh.flatMap(({ g, vao }, i) => {
    const ra: { k: 'canhBao' | 'tot'; cau: string }[] = [];
    const gia = dong[i]?.donGia ?? 0;
    const truoc = g.giaVonCu === null ? null : thanhTien(g.heSo, g.giaVonCu);
    if (truoc !== null && gia > truoc) ra.push({ k: 'canhBao', cau: `${g.ten} tăng ${dinhDangTien(gia - truoc)}, từ ${dinhDangSo(truoc)} lên ${dinhDangTien(gia)}. Nên xem lại giá bán đang là ${dinhDangTien(g.giaBan)}.` });
    if (truoc !== null && gia < truoc) ra.push({ k: 'tot', cau: `${g.ten} giảm ${dinhDangTien(truoc - gia)}, từ ${dinhDangSo(truoc)} xuống ${dinhDangTien(gia)}.` });
    if (g.dangCho > 0 && vao > 0) ra.push({ k: 'tot', cau: `Có ${dinhDangSoLuong(g.dangCho)} ${thuongDau(g.ten)} đang giữ cho xe chờ sửa.` });
    return ra;
  });
  const luuTam = async () => {
    const kq = await gui<{ id: number }>('/nhap/luu', { id: maNhap.current, loai: `nhan_hang_${p.id}`, ten: `Nhận hàng ${p.so}, ${d.ncc.ten}`, duLieu: { form: { ...f.gt, tepIds: [] }, tep } });
    if (kq) {
      maNhap.current = kq.id;
      f.daCat();
      notification.success({ title: 'Đã lưu tạm', description: 'Mở lại màn này là thấy. Kho chưa thay đổi.' });
    }
    return kq;
  };
  return (
    <Trang duong={[<Link key="m" to="/mua-hang">Mua hàng</Link>, <Link key="p" to={`/mua-hang/${p.id}`}>{p.so}</Link>]} ten={`Nhận hàng ${p.so}`} phu={`${d.ncc.ten}, đặt ngày ${dinhDangNgay(p.ngayDat)}`}
      nut={<><Button onClick={() => void di(`/mua-hang/${p.id}`)}>Hủy</Button><Button onClick={() => void luuTam()}>Lưu tạm</Button><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Xác nhận nhập kho</Button></>}>
      <Vung><Steps size="small" current={1} items={[{ title: 'Đặt hàng' }, { title: 'Nhận hàng' }, { title: 'Nhập kho' }, { title: 'Trả tiền' }]} /></Vung>
      <KhungLoi f={f} />
      <Vung>
        <Luoi cot={4}>
          <O f={f} o="ngay" nhan="Ngày nhận" batBuoc kieu="ngay" />
          <O f={f} o="nguoiNhanId" nhan="Người nhận" batBuoc kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} phai={!dm.nhanVien.length && <Button type="link" size="small" style={{ padding: 0 }} onClick={() => datThemNguoi(true)}>Thêm nhân viên</Button>} />
          <O f={f} o="nguoiGiao" nhan="Người giao" cho={`Ví dụ: xe ${d.ncc.ten}`} />
          <div>
            <label htmlFor="anh-giao" style={{ display: 'block', height: 22, marginBottom: 6 }}>Ảnh phiếu giao</label>
            <TaiTep id="anh-giao" ds={tep} doi={datTep} />
          </div>
        </Luoi>
      </Vung>
      <Vung ten="Đếm hàng">
        <BangNhap f={f}
          cot={[
            { ten: 'Hàng', rong: 200, o: (i) => <div style={{ lineHeight: '20px', paddingTop: 6 }}><b>{cho[i]?.ma}, {thuongDau(cho[i]?.ten ?? '')}</b></div> },
            { ten: d.lanNhan.length ? 'Chờ giao' : 'Đặt', rong: 70, phai: true, o: (i) => dinhDangSoLuong(cho[i]?.choGiao ?? 0) },
            { ten: 'Thực nhận', rong: 110, phai: true, o: (i) => <O {...o(i, 'thucNhan', 'thực nhận')} kieu="sl" hauTo={cho[i]?.dvt.toLowerCase()} /> },
            { ten: 'Hàng lỗi', rong: 80, phai: true, o: (i) => <O {...o(i, 'loi', 'hàng lỗi')} kieu="sl" /> },
            { ten: 'Lỗi gì', rong: 150, o: (i) => <O {...o(i, 'loiGi', 'lỗi gì')} khoa={!(dong[i]?.loi ?? 0)} /> },
            { ten: 'Vào kho', rong: 70, phai: true, o: (i) => <b>{tinh[i] && !tinh[i].sai ? dinhDangSoLuong(tinh[i].vao) : ''}</b> },
            { ten: 'Giá vốn cũ', rong: 90, phai: true, o: (i) => { const g = cho[i]; return !g ? '' : g.giaVonCu === null ? 'Hàng mới' : dinhDangSo(thanhTien(g.heSo, g.giaVonCu)); } },
            { ten: 'Giá nhập', rong: 130, phai: true, o: (i) => <O {...o(i, 'donGia', 'giá nhập')} kieu="tien" hauTo="" /> },
            { ten: 'Thành tiền', rong: 110, phai: true, o: (i) => <b>{tinh[i] && !tinh[i].sai ? dinhDangSo(tinh[i].tien) : ''}</b> },
          ]} />
      </Vung>
      <HaiCot rong={380}
        trai={
          <>
            {coLoi && (
              <Vung ten="Hàng lỗi xử lý thế nào">
                <Radio.Group value={f.gt.xuLyLoi} onChange={(e) => f.dat({ xuLyLoi: e.target.value })} options={[{ value: 'doi', label: 'Chờ đổi cái khác' }, { value: 'tra', label: 'Trả lại và trừ nợ' }]} />
                <Typography.Paragraph type="secondary" style={{ margin: '8px 0 0' }}>{f.gt.xuLyLoi === 'tra' ? 'Hàng lỗi bỏ khỏi phiếu, không tính tiền và không chờ nữa.' : 'Hàng lỗi chưa tính tiền. Phiếu vẫn Chờ giao đến khi nhận cái khác.'}</Typography.Paragraph>
              </Vung>
            )}
            {gopY.length > 0 && <Vung ten="So với lần mua trước">{gopY.map((g) => <Cau key={g.cau} k={g.k}>{g.cau}</Cau>)}</Vung>}
          </>
        }
        phai={
          <Vung ten="Thanh toán">
            <Flex vertical gap={12}>
              <Radio.Group value={tra.kieu} options={[{ value: 'tra_ngay', label: 'Trả ngay' }, { value: 'mot_phan', label: 'Trả một phần' }, { value: 'ghi_no', label: 'Ghi nợ' }]}
                onChange={(e) => f.dat({ tra: { ...tra, kieu: e.target.value, cach: e.target.value === 'ghi_no' ? null : (tra.cach ?? null) } })} />
              {tra.kieu !== 'ghi_no' && <O f={f} o="tra.cach" nhan="Trả từ" batBuoc kieu="chon" luaChon={chonCachTra(dm, d.traTruoc, false)} />}
              {tra.kieu === 'mot_phan' && <O f={f} o="tra.soTien" nhan="Số tiền trả" batBuoc kieu="tien" />}
              {tra.kieu !== 'ghi_no' && quy?.loai === 'ngan_hang' && <O f={f} o="tra.maGiaoDich" nhan="Mã giao dịch" batBuoc chuan={(s) => s.toUpperCase().replace(/\s/g, '')} />}
              {tra.kieu !== 'tra_ngay' && <O f={f} o="tra.hanTra" nhan="Hạn trả" batBuoc kieu="ngay" />}
              <div>
                <Dong a={lanDau ? 'Theo phiếu mua' : 'Phần còn chờ giao'} tien={cong(tinh, (t) => t.theoPhieu) + vanChuyen} />
                {coLoi && <Dong a="Hàng lỗi chưa tính tiền" tien={-cong(tinh, (t) => t.tienLoi)} />}
                {vanChuyen > 0 && <Dong a="Trong đó vận chuyển" tien={vanChuyen} />}
                {sai.length ? <Cau>{`Sửa số thực nhận ${sai.map((t) => t.g.ma).join(', ')} để ra số tiền phải trả`}</Cau> : <Dong a="Tổng tiền phiếu nhập" tien={tong} dam />}
                {!sai.length && tra.kieu !== 'tra_ngay' && <Dong a={`Nợ ${d.ncc.ten} sau khi nhận`} tien={d.noNcc + tong - (tra.kieu === 'mot_phan' ? (tra.soTien ?? 0) : 0)} mau={MAU.cam} />}
              </div>
            </Flex>
          </Vung>
        } />
      {themNguoi && <FormNhanVien dong={() => datThemNguoi(false)} xong={(kq) => f.datO('nguoiNhanId', kq.id)} />}
      <RoiTrang chan={f.daDoi && !xong} luuNhap={luuTam} ke={`Số đếm của ${p.so} chưa lưu.`} />
    </Trang>
  );
}

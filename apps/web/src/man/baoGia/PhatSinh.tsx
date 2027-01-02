import { CAU_BAN, congNgay, dinhDangTien, gioCua, lucTu, ngayCua, ngayGioCua, type QtPhatSinh, taoQtPhatSinh, thuongDau, tongBan } from '@garapro/core';
import { App, Button, Flex, Result, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { Tep } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonNhanVien, type DanhMuc, useDanhMuc } from '../../chung/danhMuc.ts';
import { Cau, Dong, HaiCot, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { bayGio } from '../../chung/phien.tsx';
import { RoiTrang } from '../../chung/roiTrang.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { BangHangMuc, banCho, boDongTrong, boTrongTruoc, canhBaoGiaBan, cauDongSai, type ChiTietBg, type DongForm, dongSai, dongTinh, loiGia, useBaoGia, useGiaTruoc } from './chung.tsx';
import { NganGui } from './hopKhach.tsx';
import { HopChonPhuTung, HopThemCong } from './hopThem.tsx';

export function PhatSinh() {
  const { id } = useParams();
  const { data: d, error } = useBaoGia(id);
  const { data: dm } = useDanhMuc();
  const [gui, datGui] = useState(false);
  const di = useNavigate();
  if (error) return <Result status="404" title={error.message} />;
  if (!d || !dm) return null;
  const cho = banCho(d);
  if (gui && cho) return <NganGui d={d} ban={cho} dong={() => void di(`/bao-gia/${d.id}`, { replace: true })} />;
  if (gui) return null;
  if (cho || d.donBan || d.baoGia.trangThai !== 'da_duyet')
    return <Result status="info" title={cho ? CAU_BAN.phatSinhCho : d.donBan ? `Đã có đơn ${d.donBan.so}. Lập báo giá mới cho việc thêm.` : 'Khách chưa duyệt báo giá này'} extra={<Link to={`/bao-gia/${d.id}`}><Button type="primary">Mở báo giá {d.so}</Button></Link>} />;
  return <Form d={d} dm={dm} xong={() => datGui(true)} />;
}

/** Đề xuất giờ hẹn mới: sau giờ hẹn cũ 2 giờ, không quá 17:00, chậm nhất là chiều hôm sau. */
function henMoi(henCu: string): string {
  const moc = Math.max(lucTu(henCu), bayGio()) + 2 * 3_600_000;
  const ngay = ngayCua(moc);
  return gioCua(moc) > '17:30' || gioCua(moc) < '07:30' ? `${gioCua(moc) < '07:30' ? ngay : congNgay(ngay, 1)}T10:00` : ngayGioCua(moc);
}

function Form({ d, dm, xong }: { d: ChiTietBg; dm: DanhMuc; xong: () => void }) {
  const di = useNavigate();
  const { notification } = App.useApp();
  const gia = useGiaTruoc();
  const [mo, datMo] = useState<'cong' | 'phu-tung' | null>(null);
  const [tep, datTep] = useState<Tep[]>([]);
  const [roi, datRoi] = useState(false);
  const schema = useMemo(() => boTrongTruoc(taoQtPhatSinh(dm.donVi)), [dm.donVi]);
  const f = useBieuMau<typeof QtPhatSinh, { id: number; banId: number; them: number; tong: number }>({
    schema,
    dau: { id: d.id, dong: [] as never, nguoiPhatHienId: null as never, henXong: henMoi(d.henXong), moTa: '', tepIds: [] },
    duong: '/bao-gia/phat-sinh',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, dong: boDongTrong(gt.dong as DongForm[]), tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => ({
      ...loiGia(dm, gia, boDongTrong(gt.dong as DongForm[])),
      henXong: Boolean(gt.henXong && lucTu(gt.henXong) < bayGio() + 3_600_000) && CAU_BAN.phatSinhGio,
    }),
    canhBaoThem: (gt) => canhBaoGiaBan(dm, gia, gt.dong as DongForm[], 0, 0),
    xong: (kq) => {
      notification.success({ title: `Đã lưu phát sinh ${dinhDangTien(kq.them)}`, description: 'Gửi khách, chờ đồng ý rồi mới làm.' });
      datRoi(true);
      setTimeout(xong);
    },
  });
  const dong = f.gt.dong as DongForm[];
  const laBh = d.loaiKhach === 'bao_hiem';
  const them = (ds: DongForm[]) => f.dat({ dong: [...boDongTrong(dong), ...ds.map((x) => ({ ...x, aiTra: laBh ? null : 'khach' }))] as never });
  const phatSinh = tongBan(dongTinh(dong)).tong;
  const sai = dongSai(f, dong);
  const ve = dong.filter((x) => x.ten).map((x) => thuongDau(x.ten)).join(', ');
  return (
    <Trang duong={[<Link key="b" to="/bao-gia">Báo giá</Link>, <Link key="c" to={`/bao-gia/${d.id}`}>{d.so}</Link>]} ten={`Báo phát sinh cho ${d.so}`} phu={`${d.khach}, ${d.dongXe}, ${d.bienSo}. Khách đã duyệt ${dinhDangTien(d.tong)}`}
      nut={<><Button onClick={() => void di(`/bao-gia/${d.id}`)}>Hủy</Button><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Gửi khách duyệt phát sinh</Button></>}>
      <KhungLoi f={f} lam="gửi" />
      <Vung ten="Hạng mục phát sinh" phai={<Flex gap={8} wrap><Button onClick={() => datMo('cong')}>Thêm công thợ</Button><Button onClick={() => datMo('phu-tung')}>Thêm phụ tùng</Button></Flex>}>
        <BangHangMuc f={f} dm={dm} baoHiem={laBh} />
        {!dong.length && !f.loi.dong && <Typography.Text type="secondary">Thêm việc hoặc phụ tùng khách cần duyệt thêm.</Typography.Text>}
      </Vung>
      <HaiCot rong={380}
        trai={
          <Vung ten="Vì sao phát sinh">
            <Luoi>
              <O f={f} o="nguoiPhatHienId" nhan="Người phát hiện" batBuoc kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} />
              <O f={f} o="henXong" nhan="Giờ hẹn mới" batBuoc kieu="ngayGio" />
              <O f={f} o="moTa" nhan="Mô tả cho khách" batBuoc kieu="dai" rong={2} />
              <O f={f} o="tepIds" nhan="Ảnh chỗ hỏng, không bắt buộc" rong={2} con={(p) => <TaiTep anhXe id={p.id} ds={tep} nhanFile="image/*" doi={(ds) => { datTep(ds); f.dat({ tepIds: ds.map((t) => t.id) }); }} />} />
            </Luoi>
          </Vung>
        }
        phai={
          <>
            <Vung ten="Tổng sau phát sinh">
              <Dong a="Đã duyệt" tien={d.tong} />
              {sai.length ? <Cau>{cauDongSai(sai)}</Cau> : <><Dong a="Phát sinh" tien={phatSinh} /><Dong a="Tổng mới" tien={d.tong + phatSinh} dam mau={MAU.lam} /></>}
            </Vung>
            <Vung ten="Nếu khách không đồng ý">
              <Flex vertical gap={6}><span>Gara làm tiếp phần đã duyệt.</span><span>In câu "Khách đã được báo về {ve || 'phần phát sinh'}" vào phiếu giao xe.</span></Flex>
            </Vung>
          </>
        } />
      {mo === 'cong' && <HopThemCong dm={dm} dong={() => datMo(null)} them={(x) => them([x])} />}
      {mo === 'phu-tung' && <HopChonPhuTung dm={dm} dongXe={d.dongXe} dong={() => datMo(null)} them={them} />}
      <RoiTrang chan={f.daDoi && !roi} />
    </Trang>
  );
}

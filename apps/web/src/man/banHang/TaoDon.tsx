import { CAU_BAN, chamSoLe, dinhDangNgay, dinhDangSo, dinhDangSoLuong, dinhDangTien, laSoTron, LOAI_KHACH, QtDonTuBaoGia, thanhTien, thuongDau, TRANG_THAI_VIEC, VI_SAO_KHOA } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Descriptions, Flex, Input, Modal, Result, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { type BanNhap, useBanNhap, useLuuNhap } from '../../chung/banNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { Bang, BienSo, cotTien, Dong, HaiCot, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { TheNhac } from '../tiepNhan/chung.tsx';
import type { DongXem, MonThieu, XemTruoc } from './chung.tsx';

export function TaoDon() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const maNhap = q.get('nhap');
  const { data: x, error } = useQuery({ queryKey: ['don-ban', 'xem-truoc', id], queryFn: () => lay<XemTruoc>(`/don-ban/xem-truoc?baoGiaId=${id}`) });
  const { data: nhap } = useBanNhap('don_ban', Boolean(maNhap));
  const { data: soTiep } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  if (error) return <Result status="info" title={VI_SAO_KHOA.chuaDuyet} extra={<Link to={`/bao-gia/${id}`}><Button type="primary">Mở báo giá</Button></Link>} />;
  if (!x || !soTiep || (maNhap && !nhap)) return null;
  if (x.don || x.phatSinhCho) return <Result status="info" title={x.don ? `Báo giá này đã có đơn ${x.don.so}` : CAU_BAN.phatSinhCho} extra={<Link to={x.don ? `/ban-hang/${x.don.id}` : `/bao-gia/${id}`}><Button type="primary">{x.don ? `Mở đơn ${x.don.so}` : `Mở báo giá ${x.baoGia.so}`}</Button></Link>} />;
  return <Form key={x.baoGia.id} x={x} soTiep={soTiep.BH ?? ''} nhap={nhap?.find((n) => n.id === Number(maNhap))} />;
}

function Form({ x, soTiep, nhap }: { x: XemTruoc; soTiep: string; nhap?: BanNhap | undefined }) {
  const { homNay, nguoi } = usePhien();
  const di = useNavigate();
  const { notification } = App.useApp();
  const [thieu, datThieu] = useState(false);
  const [xong, datXong] = useState(false);
  const hang = x.dong.filter((d) => d.loai === 'hang_hoa');
  const cong = x.dong.filter((d) => d.loai === 'dich_vu');
  const f = useBieuMau<typeof QtDonTuBaoGia, { id: number; so: string; tong: number }>({
    schema: QtDonTuBaoGia,
    dau: { baoGiaId: x.baoGia.id, ngay: homNay, ghiChu: '', dong: hang.map((d) => ({ id: d.id, soLuong: d.soLuong })), ...nhap?.duLieu, nhapId: nhap?.id ?? null },
    duong: '/don-ban/tu-bao-gia',
    kiemThem: (gt) => ({
      ngay: gt.ngay > homNay && 'Ngày này chưa tới',
      ...Object.fromEntries(cong.map((d) => [`viec.${d.id}`, d.viec && d.viec.trangThai !== 'da_xong' && CAU_BAN.chuaXong])),
      ...Object.fromEntries(hang.map((d, i) => {
        const n = gt.dong?.[i]?.soLuong;
        const cau = typeof n !== 'number' ? undefined : n < 0 ? undefined : !chamSoLe('hang_hoa', d.dvt) && !laSoTron(n) ? `Tính theo ${d.dvt.toLowerCase()}, nhập số tròn` : n > d.soLuong ? CAU_BAN.chiDuyet(dinhDangSoLuong(d.soLuong), d.dvt) : n < d.soLuong ? CAU_BAN.duyetNhieuHon(dinhDangSoLuong(d.soLuong), d.dvt) : undefined;
        return [`dong.${i}.soLuong`, cau];
      })),
    }),
    xong: (kq) => {
      notification.success({ title: `Đã lưu đơn ${kq.so}, ${dinhDangTien(kq.tong)}`, description: hang.length ? 'Kho đã trừ hàng. Thu tiền hoặc ghi nợ để giao xe.' : 'Thu tiền hoặc ghi nợ để giao xe.' });
      datXong(true);
      void di(`/ban-hang/${kq.id}?thu=1`, { replace: true, state: DA_LUU });
    },
  });
  const luuNhap = useLuuNhap({ f, loai: 'don_ban', xong, ten: `Đơn bán từ ${x.baoGia.so}, xe ${x.xe.bienSo}`, duLieu: { baoGiaId: x.baoGia.id, ngay: f.gt.ngay, ghiChu: f.gt.ghiChu, dong: f.gt.dong } });
  const xuat = (d: DongXem) => f.gt.dong?.[hang.indexOf(d)]?.soLuong ?? 0;
  const tienXuat = (d: DongXem) => thanhTien(Math.max(0, xuat(d)), d.donGia, d.giam);
  const chenh = hang.reduce((t, d) => t + tienXuat(d) - d.thanhTien, 0);
  const lech = hang.filter((d) => xuat(d) !== d.soLuong);
  const chuaXong = cong.filter((d) => d.viec && d.viec.trangThai !== 'da_xong');
  const luu = () => {
    if (!Object.keys(f.moiLoi).length && x.thieu.length) datThieu(true);
    else void f.gui();
  };
  return (
    <Trang duong={[<Link key="b" to="/ban-hang">Bán hàng</Link>]} ten={`Tạo đơn bán ${soTiep}`} phu={`Lấy từ báo giá ${x.baoGia.so}, chỉ gồm hạng mục khách đã duyệt`}
      nut={
        <>
          <Button onClick={() => void di(`/bao-gia/${x.baoGia.id}`)}>Hủy</Button>
          <Button onClick={() => void luuNhap().then((kq) => { if (kq) { datXong(true); void di('/ban-hang', { state: DA_LUU }); } })}>Lưu nháp</Button>
          <Button type="primary" loading={f.dangGui} onClick={luu}>Lưu đơn và thu tiền</Button>
        </>
      }>
      <KhungLoi f={f} />
      <Vung>
        <Descriptions size="small" column={{ xs: 1, sm: 2, lg: 4 }} items={[
          { key: 'b', label: 'Biển số', children: <BienSo so={x.xe.bienSo} /> }, { key: 'k', label: 'Khách', children: x.congTy ? `${x.congTy}, ${x.chuXe.ten}` : x.chuXe.ten },
          { key: 'x', label: 'Xe', children: `${x.xe.dongXe}${x.xe.namSx ? ` ${x.xe.namSx}` : ''}` }, { key: 'l', label: 'Loại khách', children: LOAI_KHACH[x.baoGia.loaiKhach] },
        ]} />
        <Luoi cot={4} style={{ marginTop: 16 }}>
          <O f={f} o="baoGiaId" nhan="Báo giá" batBuoc con={(p) => <Input id={p.id} disabled value={x.baoGia.so} />} />
          <O f={f} o="ngay" nhan="Ngày bán" batBuoc kieu="ngay" />
          <O f={f} o="nguoiLap" nhan="Người lập" con={(p) => <Input id={p.id} disabled value={nguoi.ten} />} />
          <O f={f} o="ghiChu" nhan="Ghi chú" />
        </Luoi>
      </Vung>
      <HaiCot rong={360}
        trai={
          <>
            <Vung ten="Công thợ">
              <Bang<DongXem> dataSource={cong} locale={{ emptyText: 'Không có công thợ' }}
                columns={[
                  { title: 'Hạng mục', render: (_, d) => <>{d.ten}{d.phatSinh && <Typography.Text type="secondary"> (phát sinh)</Typography.Text>}</> },
                  { title: 'SL', align: 'right', render: (_, d) => dinhDangSoLuong(d.soLuong) }, { title: 'Đơn giá', align: 'right', render: (_, d) => dinhDangSo(d.donGia) }, { title: 'Thành tiền', align: 'right', render: (_, d) => dinhDangSo(d.thanhTien) },
                  { title: 'Thợ làm', render: (_, d) => d.viec?.tho ?? <span style={{ color: MAU.cam }}>Chưa ghi</span> },
                  { title: 'Kết quả', width: 230, render: (_, d) => <O f={f} o={`viec.${d.id}`} nhan={`${d.ten}, chưa xong`} anNhan con={(p) => <span id={p.id} tabIndex={-1} style={{ color: d.viec?.trangThai === 'da_xong' ? MAU.xanh : MAU.cam }}>{d.viec ? TRANG_THAI_VIEC[d.viec.trangThai] : 'Đã xong'}</span>} /> },
                ]} />
              {chuaXong.length > 0 && <Button style={{ marginTop: 12 }} onClick={() => void di(`/phan-cong?xe=${x.xe.bienSo}`)}>Mở Phân công việc</Button>}
            </Vung>
            <Vung ten="Phụ tùng xuất kho">
              <Bang<DongXem> scroll={{ x: 600 }} dataSource={hang} locale={{ emptyText: 'Không xuất phụ tùng' }}
                columns={[
                  { title: 'Hàng', render: (_, d) => <>{d.ma}, {thuongDau(d.ten)}{d.phatSinh && <Typography.Text type="secondary"> (phát sinh)</Typography.Text>}</> },
                  { title: 'Khách duyệt', align: 'right', render: (_, d) => dinhDangSoLuong(d.soLuong) },
                  { title: 'Xuất kho', align: 'right', width: 100, render: (_, d, i) => <O f={f} o={`dong.${i}.soLuong`} nhan={`${d.ma}, số lượng xuất`} anNhan kieu="sl" /> },
                  { title: 'Đơn giá', align: 'right', render: (_, d) => dinhDangSo(d.donGia) }, { title: 'Thành tiền', align: 'right', render: (_, d) => dinhDangSo(tienXuat(d)) },
                  { title: 'Tồn trước', align: 'right', render: (_, d) => dinhDangSoLuong(d.hang?.ton ?? 0) },
                  { title: 'Tồn sau', align: 'right', render: (_, d) => (d.thieu ? <b style={{ color: MAU.do }}>Thiếu {dinhDangSoLuong(d.thieu)}</b> : dinhDangSoLuong((d.hang?.ton ?? 0) - xuat(d))) },
                  cotTien('Giá vốn', (d) => d.giaVon),
                ]} />
            </Vung>
          </>
        }
        phai={
          <>
            <TheNhac ten={lech.length ? 'AI so với báo giá' : 'AI kiểm tra đơn'}>
              <Flex vertical gap={6}>
                {lech.length ? lech.map((d) => { const n = tienXuat(d) - d.thanhTien; return <span key={d.id}>Phụ tùng {n > 0 ? 'nhiều hơn' : 'ít hơn'} báo giá {dinhDangTien(Math.abs(n))} vì {thuongDau(d.ten)} xuất {dinhDangSoLuong(xuat(d))} {d.dvt.toLowerCase()}.</span>; }) : <span>Giá từng dòng khớp với báo giá khách đã duyệt.</span>}
                {hang.length > 0 && !x.thieu.length && <span>Phụ tùng đều đủ hàng.</span>}
                {x.thieu.map((t) => <span key={t.dongId} style={{ color: MAU.do }}>{t.ten} {t.dungDuoc <= 0 ? 'chưa có trong kho' : `chỉ còn ${dinhDangSoLuong(t.dungDuoc)}`}.</span>)}
                <span>Lãi trước tiền công thợ: <b>{dinhDangTien(x.laiTruocCong)}</b>, sau khi trừ giá vốn phụ tùng.</span>
              </Flex>
            </TheNhac>
            <Vung ten="Tổng đơn">
              <Dong a="Khách đã duyệt" tien={x.tien.tong} />
              {chenh !== 0 ? <><Dong a="Đơn đang nhập" tien={x.tien.tong + chenh} /><Dong a="Chênh" b={`${dinhDangTien(Math.abs(chenh))}, chưa lưu được`} mau={MAU.do} /></> : (
                <>
                  <Dong a="Công thợ" tien={x.tien.congTho} />
                  <Dong a="Phụ tùng" tien={x.tien.phuTung} />
                  {x.tien.chietKhau > 0 && <Dong a="Chiết khấu" tien={-x.tien.chietKhau} />}
                  <Dong a="Tổng đơn" tien={x.tien.tong} dam mau={MAU.lam} />
                  {x.chia && <><Dong a="Bảo hiểm trả" tien={x.chia.baoHiem} /><Dong a="Khách trả" tien={x.chia.khach} /></>}
                </>
              )}
            </Vung>
          </>
        } />
      {thieu && <HopThieuHang ds={x.thieu} suaDon={() => datThieu(false)} mua={(ncc) => void di(`/mua-hang/tao?bao-gia=${x.baoGia.id}${ncc ? `&ncc=${ncc}` : ''}`)} />}
      <RoiTrang chan={f.daDoi && !xong} ke={`Đơn từ báo giá ${x.baoGia.so} chưa lưu, kho và quỹ chưa thay đổi.`} luuNhap={luuNhap} />
    </Trang>
  );
}

function HopThieuHang({ ds, suaDon, mua }: { ds: MonThieu[]; suaDon: () => void; mua: (nccId: number | undefined) => void }) {
  return (
    <Modal open width={680} title="Không đủ hàng để xuất" onCancel={suaDon} mask={{ closable: false }}
      footer={<Flex gap={8} justify="flex-end"><Button onClick={suaDon}>Sửa đơn</Button><Button type="primary" onClick={() => mua(ds[0]?.ncc[0]?.nccId)}>Tạo phiếu mua hàng</Button></Flex>}>
      <Flex vertical gap={16}>
        {ds.map((t) => (
          <Flex key={t.dongId} vertical gap={8}>
            <span>{t.ten} ({t.ma}) còn {dinhDangSoLuong(t.dungDuoc)}{t.ton > t.dungDuoc ? ` (kho có ${dinhDangSoLuong(t.ton)}, xe khác giữ ${dinhDangSoLuong(t.ton - t.dungDuoc)})` : ''}, đơn cần {dinhDangSoLuong(t.can)}. Đơn chưa được lưu, kho và quỹ chưa thay đổi.</span>
            <Bang<MonThieu['ncc'][number]> rowKey="nccId" dataSource={t.ncc} locale={{ emptyText: 'Chưa mua món này của ai' }}
              columns={[{ title: 'Nhà cung cấp từng mua', dataIndex: 'ten' }, { title: 'Giá gần nhất', align: 'right', render: (_, n) => <>{dinhDangTien(n.donGia)}<Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>{dinhDangNgay(n.ngay)}</Typography.Text></> }, { title: 'Thời gian giao', render: (_, n) => (n.soNgay ? `Giao sau ${n.soNgay} ngày` : 'Giao trong ngày') }]} />
          </Flex>
        ))}
      </Flex>
    </Modal>
  );
}

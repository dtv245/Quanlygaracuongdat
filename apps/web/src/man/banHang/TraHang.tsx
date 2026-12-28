import { CACH_TRA_HANG, CAU_BAN, chamSoLe, dinhDangSo, dinhDangSoLuong, dinhDangTien, laSoTron, LY_DO_TRA_HANG, QtTraHang, thuongDau, TINH_TRANG_HANG_TRA } from '@garapro/core';
import { App, Button, Flex, Result, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { Tep } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonNcc, chonNhanVien, chonQuySoDu, type DanhMuc, tuBang, tuDs, useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, Cau, HaiCot, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { type ChiTietDon, type DongDon, quyThu, useDon } from './chung.tsx';

export function KhachTraHang() {
  const { id } = useParams();
  const { data: d, error } = useDon(id);
  const { data: dm } = useDanhMuc();
  if (error) return <Result status="404" title={error.message} />;
  if (!d || !dm) return null;
  if (d.trangThai === 'da_huy' || d.trangThai === 'cho_thu') return <Result status="info" title={d.trangThai === 'da_huy' ? `${d.so} đã hủy rồi` : 'Đơn này chưa thu tiền. Thu tiền trước, hoặc hủy đơn.'} extra={<Link to={`/ban-hang/${d.id}`}><Button type="primary">Mở đơn {d.so}</Button></Link>} />;
  return <Form key={d.id} d={d} dm={dm} />;
}

function Form({ d, dm }: { d: ChiTietDon; dm: DanhMuc }) {
  const { homNay, laChu } = usePhien();
  const di = useNavigate();
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>([]);
  const [xong, datXong] = useState(false);
  // Hàng hóa trước, tiền công sau: khách thường chỉ trả hàng.
  const ds = d.dong.toSorted((a, b) => Number(a.loai === 'dich_vu') - Number(b.loai === 'dich_vu'));
  const f = useBieuMau<typeof QtTraHang, { id: number; so: string; soTien: number; traMat: number; phieu: { id: number; so: string }[]; choDuyet?: number }>({
    schema: QtTraHang,
    dau: { donBanId: d.id, dong: ds.map((x) => ({ id: x.id, soLuong: 0, tinhTrang: null, laViec: x.loai === 'dich_vu' })), lyDo: null as never, cachXuLy: null as never, nccId: null, thoId: null, quyId: null, maGiaoDich: '', tepIds: [] },
    duong: '/don-ban/tra-hang',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) =>
      Object.fromEntries(ds.map((x, i) => {
        const n = gt.dong[i]?.soLuong ?? 0;
        const con = x.soLuong - x.daTra;
        const cau = n > x.soLuong ? CAU_BAN.donChiBan(dinhDangSoLuong(x.soLuong), x.dvt) : n > con ? `Đơn chỉ còn ${dinhDangSoLuong(con)} ${x.dvt.toLowerCase()} chưa trả` : n > 0 && !chamSoLe(x.loai, x.dvt) && !laSoTron(n) ? `Tính theo ${x.dvt.toLowerCase()}, nhập số tròn` : undefined;
        return [`dong.${i}.soLuong`, cau];
      })),
    xong: (kq) => {
      if (!kq.choDuyet) {
        const chi = kq.phieu.find((p) => p.so.startsWith('PC'));
        notification.success({ title: `Đã ghi phiếu trả hàng ${kq.so}`, description: kq.traMat ? `Hoàn khách ${dinhDangTien(kq.traMat)}.` : kq.soTien ? `Trừ nợ ${dinhDangTien(kq.soTien)}.` : 'Công nợ và quỹ không đổi.', btn: chi && <Button size="small" href={`/in/phieu/${chi.id}`} target="_blank">In phiếu chi</Button> });
      }
      datXong(true);
      void di(`/ban-hang/${d.id}`, { replace: true, state: DA_LUU });
    },
  });
  const gt = f.gt;
  const chon = ds.map((x, i) => ({ x, n: gt.dong[i]?.soLuong ?? 0, tt: gt.dong[i]?.tinhTrang ?? null })).filter((c) => c.n > 0);
  const coLoi = chon.some((c) => c.tt === 'loi');
  const doi = gt.cachXuLy === 'doi';
  const hangCua = (x: DongDon) => dm.matHang.find((m) => m.id === x.matHangId);
  const conSau = (c: (typeof chon)[number]) => { const m = hangCua(c.x); return m ? Math.max(0, m.ton - m.giu + (c.tt === 'dung_duoc' ? c.n : 0) - (doi ? c.n : 0)) : 0; };
  const quy = dm.quy.find((q) => q.id === gt.quyId);
  const ncc = dm.ncc.find((n) => n.id === gt.nccId);
  const conHan = chon.some((c) => c.x.baoHanhThang > 0 && (!d.baoHanh.length || d.baoHanh.some((b) => b.ten === c.x.ten && b.denNgay >= homNay)));
  const xem = f.xem as { soTien: number; traMat: number } | null;
  const hetHang = doi ? chon.filter((c) => c.x.matHangId && conSau(c) === 0) : [];
  return (
    <Trang duong={[<Link key="b" to="/ban-hang">Bán hàng</Link>, <Link key="d" to={`/ban-hang/${d.id}`}>{d.so}</Link>]} ten="Phiếu trả hàng" phu={`Từ đơn ${d.so}${conHan ? ', còn trong hạn bảo hành' : ''}`}
      nut={<><Button onClick={() => void di(`/ban-hang/${d.id}`)}>Hủy</Button><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Xác nhận trả hàng</Button></>}>
      <KhungLoi f={f} />
      <Vung ten="Chọn hàng khách trả">
        <Bang<DongDon> dataSource={ds}
          columns={[
            { title: 'Hàng trong đơn', render: (_, x) => <>{x.ma ? `${x.ma}, ${thuongDau(x.ten)}` : x.ten}{x.daTra > 0 && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>đã trả {dinhDangSoLuong(x.daTra)}</Typography.Text>}</> },
            { title: 'Đã mua', align: 'right', render: (_, x) => dinhDangSoLuong(x.soLuong) },
            { title: 'Trả lại', align: 'right', width: 150, render: (_, _x, i) => <O f={f} o={`dong.${i}.soLuong`} nhan={`Dòng ${i + 1}, số lượng trả`} anNhan kieu="sl" /> },
            { title: 'Tình trạng', width: 270, render: (_, x, i) => { if (x.loai === 'dich_vu') return <Typography.Text type="secondary">Tiền công</Typography.Text>; return (gt.dong[i]?.soLuong ?? 0) > 0 ? <O f={f} o={`dong.${i}.tinhTrang`} nhan={`Dòng ${i + 1}, tình trạng hàng`} anNhan kieu="chon" luaChon={tuBang(TINH_TRANG_HANG_TRA)} /> : <Typography.Text type="secondary">Không trả</Typography.Text>; } },
            { title: 'Đơn giá', align: 'right', render: (_, x) => <>{dinhDangSo(x.giaTra)}{x.giaTra !== x.donGia && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>đã trừ giảm giá</Typography.Text>}</> },
          ]} />
      </Vung>
      <HaiCot rong={380}
        trai={
          <Vung ten="Xử lý">
            <Luoi>
              <O f={f} o="lyDo" nhan="Lý do" batBuoc kieu="chon" luaChon={tuDs(LY_DO_TRA_HANG)} />
              <O f={f} o="cachXuLy" nhan="Cách xử lý" batBuoc kieu="chon" luaChon={tuBang(CACH_TRA_HANG)} />
              {coLoi && <O f={f} o="nccId" nhan="Hàng lỗi gửi trả" batBuoc kieu="chon" luaChon={chonNcc(dm.ncc)} />}
              <O f={f} o="thoId" nhan="Thợ làm lại" kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} chon={{ allowClear: true }} />
              {gt.cachXuLy === 'hoan_tien' && <O f={f} o="quyId" nhan="Trả từ quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(quyThu(dm))} />}
              {gt.cachXuLy === 'hoan_tien' && quy?.loai === 'ngan_hang' && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" />}
              <O f={f} o="tepIds" nhan="Ảnh hàng trả" rong={2} con={(p) => <TaiTep id={p.id} ds={tep} doi={datTep} />} />
            </Luoi>
          </Vung>
        }
        phai={
          <Vung ten="Sau khi xác nhận">
            <Flex vertical gap={8}>
              {!chon.length && <Typography.Text type="secondary">Nhập số khách trả lại để xem kho, quỹ và công nợ thay đổi thế nào.</Typography.Text>}
              {chon.filter((c) => c.x.matHangId).map((c) => (
                <Flex key={c.x.id} vertical gap={4}>
                  {doi && <span>Kho xuất {dinhDangSoLuong(c.n)} {thuongDau(c.x.ten)} mới, còn {dinhDangSoLuong(conSau(c))} {c.x.dvt.toLowerCase()}</span>}
                  {c.tt === 'dung_duoc' && <span>Kho nhập lại {dinhDangSoLuong(c.n)} {thuongDau(c.x.ten)}</span>}
                  {c.tt === 'loi' && <span>{c.x.ten} lỗi vào mục chờ trả nhà cung cấp{ncc ? ` ${ncc.ten}` : ''}</span>}
                  {c.tt === 'hong' && <span>{c.x.ten} hỏng, không vào kho</span>}
                </Flex>
              ))}
              {doi && <span>Công nợ và quỹ không đổi vì đổi hàng</span>}
              {xem && !doi && xem.soTien > 0 && (
                <>
                  <span>Tiền hàng trả lại <b>{dinhDangTien(xem.soTien)}</b></span>
                  {xem.soTien > xem.traMat && <span>Công nợ của khách giảm {dinhDangTien(xem.soTien - xem.traMat)}</span>}
                  {xem.traMat > 0 && <span>Quỹ {thuongDau(quy?.ten ?? '')} trừ {dinhDangTien(xem.traMat)}</span>}
                  {xem.traMat > 0 && !laChu && <span style={{ color: MAU.cam }}>Hoàn tiền cần chủ gara duyệt</span>}
                </>
              )}
              {hetHang.map((c) => <Cau key={c.x.id} k="canhBao">Hết {thuongDau(c.x.ten)} trong kho, nên tạo phiếu mua</Cau>)}
            </Flex>
          </Vung>
        } />
      <RoiTrang chan={f.daDoi && !xong} />
    </Trang>
  );
}

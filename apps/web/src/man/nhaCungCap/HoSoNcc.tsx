import { CACH_TRA_NCC, cong, dauThang, dinhDangDienThoai, dinhDangNgay, dinhDangSoLuong, dinhDangTien } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, DatePicker, Flex, Modal, Result, Table, Tabs, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { type Ncc, useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, cotTien, Dong, HaiCot, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { type PhieuTom, TheGiao, TheTra } from '../muaHang/chung.tsx';
import { FormTraNcc } from '../muaHang/form.tsx';
import { FormNcc, nganhHang } from './NhaCungCap.tsx';

type KhoanNcc = { khoanId: number; gocLoai: string; gocId: number; gocSo: string; ngay: string; hanTra: string | null; dienGiai: string; con: number; tong: number };
type HoSo = { ncc: Ncc; dangNo: number; no: KhoanNcc[]; hanGanNhat: KhoanNcc | null; muaThang: number; tenHang: { id: number; ten: string; ma: string }[] };
type Gia = { matHangId: number; ma: string; ten: string; dvt: string; donGia: number; giaTruoc: number | null; ngay: string; so: string; phieuId: number };
type TraHang = { id: number; so: string; ngay: string; phieu: string; phieuMuaId: number; ten: string; dvt: string; soLuong: number; lyDo: string; cachXuLy: keyof typeof CACH_TRA_NCC; soTien: number; trangThai: 'da_ghi' | 'da_huy' };
type LanTra = { id: number; ngay: string; so: string; goc: string; dienGiai: string; soTien: number };
type MuaCuaNcc = { phieu: PhieuTom[]; bangGia: Gia[]; traHang: TraHang[]; traTruoc: number; lanTra: LanTra[] };

export function HoSoNcc() {
  const { id } = useParams();
  const di = useNavigate();
  const { homNay } = usePhien();
  const { data, error } = useQuery({ queryKey: ['ncc', id], queryFn: () => lay<HoSo>(`/ncc/chi-tiet?id=${id}`) });
  const { data: mua } = useQuery({ queryKey: ['ncc', id, 'mua'], queryFn: () => lay<MuaCuaNcc>(`/ncc/mua-hang?id=${id}`) });
  const { data: dm } = useDanhMuc();
  const [mo, datMo] = useState<'sua' | 'tra' | 'in' | null>(null);
  if (error) return <Result status="404" title={error.message} extra={<Link to="/nha-cung-cap"><Button type="primary">Về danh sách nhà cung cấp</Button></Link>} />;
  if (!data) return null;
  const { ncc: n, dangNo, no, hanGanNhat: han, muaThang, tenHang } = data;
  const phieu = mua?.phieu ?? [];
  const soThang = phieu.filter((p) => p.trongThang && p.trangThai !== 'da_huy' && p.trangThai !== 'cho_giao').length;
  const phieuNo = (k: KhoanNcc) => (k.gocLoai === 'phieu_mua' ? <Link to={`/mua-hang/${k.gocId}`}>{k.gocSo}</Link> : k.gocSo);
  return (
    <Trang duong={[<Link key="n" to="/nha-cung-cap">Nhà cung cấp</Link>]} ten={n.ten} phu={[n.maSoThue && `Mã số thuế ${n.maSoThue}`, nganhHang(n).toLowerCase()].filter(Boolean).join(', ')}
      nut={
        <>
          <Button onClick={() => datMo('sua')}>Sửa hồ sơ</Button>
          <Button onClick={() => datMo('in')}>In đối chiếu</Button>
          <Button disabled={!dangNo} title={dangNo ? undefined : 'Không còn nợ nhà cung cấp này'} onClick={() => datMo('tra')}>Trả tiền</Button>
          <Button type="primary" disabled={!n.hoatDong} onClick={() => void di(`/mua-hang/tao?ncc=${n.id}`)}>Nhập hóa đơn</Button>
        </>
      }>
      <Luoi cot={4}>
        <The ten="Gara đang nợ" so={dinhDangTien(dangNo)} mau={dangNo ? MAU.do : undefined} phu={mua?.traTruoc ? `${no.length} phiếu, đang giữ ${dinhDangTien(mua.traTruoc)} trả trước` : `${no.length} phiếu`} />
        <The ten="Hạn gần nhất" so={han?.hanTra ? dinhDangNgay(han.hanTra) : 'Không có'} phu={han && `${han.gocSo}, ${dinhDangTien(han.con)}`} />
        <The ten={`Mua trong tháng ${Number(homNay.slice(5, 7))}`} so={dinhDangTien(muaThang)} phu={`${soThang} phiếu`} />
        <The ten="Hạn mức nợ" so={n.hanMucNo === null ? 'Không đặt' : dinhDangTien(n.hanMucNo)} phu={n.hanMucNo !== null && (n.hanMucNo >= dangNo ? `Còn mua nợ được ${dinhDangTien(n.hanMucNo - dangNo)}` : `Vượt ${dinhDangTien(dangNo - n.hanMucNo)}`)} />
      </Luoi>
      <HaiCot
        trai={
          <Card styles={{ body: { paddingTop: 8 } }}>
            <Tabs items={[
              {
                key: 'hoa-don', label: 'Hóa đơn',
                children: <Bang<PhieuTom> loading={!mua} dataSource={phieu} rowClassName={(p) => (p.trangThai === 'da_huy' ? 'da-huy' : '')} locale={{ emptyText: 'Chưa mua lần nào' }}
                  columns={[
                    { title: 'Ngày', render: (_, p) => dinhDangNgay(p.ngayDat) },
                    { title: 'Số hóa đơn', render: (_, p) => p.soHoaDon ?? <Typography.Text type="secondary">Không có</Typography.Text> },
                    { title: 'Phiếu mua', render: (_, p) => <Link to={`/mua-hang/${p.id}`}>{p.so}</Link> },
                    cotTien('Tổng tiền', (p) => p.tong),
                    { title: 'Thanh toán', render: (_, p) => (p.trangThai === 'da_nhap' ? <TheTra p={p} /> : <TheGiao t={p.trangThai} />) },
                  ]} />,
              },
              {
                key: 'gia', label: 'Bảng giá',
                children: <Bang<Gia> rowKey={(g) => `${g.matHangId}-${g.dvt}`} loading={!mua} dataSource={mua?.bangGia ?? []} locale={{ emptyText: 'Chưa mua món nào của nhà cung cấp này' }}
                  columns={[
                    { title: 'Mã hàng', render: (_, g) => <Link to={`/kho?the=${g.matHangId}`}>{g.ma}</Link> },
                    { title: 'Tên hàng', dataIndex: 'ten' },
                    { title: 'ĐVT', dataIndex: 'dvt' },
                    cotTien('Giá mua gần nhất', (g) => g.donGia),
                    { title: 'So với lần trước', align: 'right', render: (_, g) => (g.giaTruoc === null ? 'Mua lần đầu' : g.donGia === g.giaTruoc ? 'Không đổi' : <span style={{ color: g.donGia > g.giaTruoc ? MAU.cam : MAU.xanh }}>{g.donGia > g.giaTruoc ? 'Tăng' : 'Giảm'} {dinhDangTien(Math.abs(g.donGia - g.giaTruoc))}</span>) },
                    { title: 'Ngày mua', render: (_, g) => <span>{dinhDangNgay(g.ngay)}, <Link to={`/mua-hang/${g.phieuId}`}>{g.so}</Link></span> },
                  ]} />,
              },
              {
                key: 'no', label: 'Công nợ',
                children: (
                  <Flex vertical gap={16}>
                    <Bang<KhoanNcc> rowKey="khoanId" dataSource={no} locale={{ emptyText: 'Gara không nợ nhà cung cấp này' }}
                      columns={[{ title: 'Ngày', render: (_, k) => dinhDangNgay(k.ngay) }, { title: 'Phiếu', render: (_, k) => phieuNo(k) }, { title: 'Nội dung', render: (_, k) => <div style={{ maxWidth: 300 }}>{k.dienGiai}</div> }, { title: 'Hạn trả', render: (_, k) => k.hanTra && dinhDangNgay(k.hanTra) }, cotTien('Tổng tiền', (k) => k.tong), cotTien('Còn nợ', (k) => k.con)]}
                      summary={() => (no.length > 1 ? <Table.Summary.Row><Table.Summary.Cell index={0} colSpan={5}><b>Tổng cộng</b></Table.Summary.Cell><Table.Summary.Cell index={5} align="right"><b style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(cong(no, (k) => k.con))}</b></Table.Summary.Cell></Table.Summary.Row> : null)} />
                    {(mua?.lanTra.length ?? 0) > 0 && (
                      <div>
                        <Typography.Title level={5}>Các lần đã trả</Typography.Title>
                        <Bang<LanTra> dataSource={mua?.lanTra ?? []} columns={[{ title: 'Ngày', render: (_, l) => dinhDangNgay(l.ngay) }, { title: 'Chứng từ', dataIndex: 'so' }, { title: 'Trả cho phiếu', dataIndex: 'goc' }, { title: 'Nội dung', render: (_, l) => <div style={{ maxWidth: 300 }}>{l.dienGiai}</div> }, cotTien('Số tiền', (l) => l.soTien)]} />
                      </div>
                    )}
                  </Flex>
                ),
              },
              {
                key: 'tra-hang', label: 'Trả hàng',
                children: <Bang<TraHang> loading={!mua} dataSource={mua?.traHang ?? []} rowClassName={(t) => (t.trangThai === 'da_huy' ? 'da-huy' : '')} locale={{ emptyText: 'Chưa trả hàng lần nào' }}
                  columns={[{ title: 'Ngày', render: (_, t) => dinhDangNgay(t.ngay) }, { title: 'Phiếu trả', dataIndex: 'so' }, { title: 'Phiếu mua', render: (_, t) => <Link to={`/mua-hang/${t.phieuMuaId}`}>{t.phieu}</Link> }, { title: 'Hàng', render: (_, t) => `${t.ten}, ${dinhDangSoLuong(t.soLuong)} ${t.dvt.toLowerCase()}` }, { title: 'Lý do', dataIndex: 'lyDo' }, { title: 'Cách xử lý', render: (_, t) => CACH_TRA_NCC[t.cachXuLy] }, cotTien('Số tiền', (t) => (t.cachXuLy === 'doi' ? null : t.soTien))]} />,
              },
            ]} />
          </Card>
        }
        phai={
          <>
            <Vung ten="Tên hàng trên hóa đơn và mã trong kho">
              <Flex vertical gap={8}>
                {tenHang.map((t) => <Flex key={t.id} justify="space-between" gap={12}><Typography.Text>{t.ten}</Typography.Text><Tag style={{ margin: 0 }}>{t.ma}</Tag></Flex>)}
                <Typography.Text type="secondary">{tenHang.length ? 'Lần nhập hóa đơn sau, phần mềm dùng bảng này để tự ghép mã.' : 'Chưa có. Khi nhập hóa đơn, phần mềm tự nhớ tên hàng và mã.'}</Typography.Text>
              </Flex>
            </Vung>
            <Vung ten="Thanh toán">
              <Dong a="Cho nợ" b={`${n.soNgayNo} ngày`} />
              <Dong a="Tài khoản nhận" b={n.nganHang ? `${n.nganHang}, ${n.soTaiKhoan}` : 'Chưa có'} />
              <Dong a="Điện thoại" b={dinhDangDienThoai(n.dienThoai)} />
            </Vung>
          </>
        }
      />
      {mo === 'sua' && <FormNcc cu={n} dong={() => datMo(null)} />}
      {mo === 'tra' && dm && <FormTraNcc dm={dm} ncc={n} no={no} dong={() => datMo(null)} />}
      {mo === 'in' && <HopDoiChieu id={n.id} homNay={homNay} dong={() => datMo(null)} />}
    </Trang>
  );
}

function HopDoiChieu({ id, homNay, dong }: { id: number; homNay: string; dong: () => void }) {
  const [tu, datTu] = useState(dauThang(homNay.slice(0, 7)));
  const [den, datDen] = useState(homNay);
  return (
    <Modal open width={480} title="In đối chiếu công nợ" onCancel={dong}
      footer={<Flex gap={8} justify="flex-end"><Button onClick={dong}>Hủy</Button><Button type="primary" href={`/in/doi-chieu/${id}?tu=${tu}&den=${den}`} target="_blank" onClick={dong}>Mở bản in</Button></Flex>}>
      <Flex vertical gap={8}>
        <label htmlFor="ky-doi-chieu">Khoảng ngày cần đối chiếu</label>
        <DatePicker.RangePicker id="ky-doi-chieu" format="DD/MM/YYYY" allowClear={false} value={[dayjs(tu), dayjs(den)]} onChange={(k) => { if (k?.[0] && k[1]) { datTu(k[0].format('YYYY-MM-DD')); datDen(k[1].format('YYYY-MM-DD')); } }} />
      </Flex>
    </Modal>
  );
}

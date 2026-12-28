import { CAU, chiSo, cong, dinhDangDienThoai, dinhDangNgay, dinhDangTien, khopTim, NGAN_HANG, NHOM_HANG, QtNcc } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Flex, Input, Result, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { type Ncc, tuDs, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Dong, HaiCot, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { useXoa } from '../../chung/xoa.tsx';
import { Trang } from '../../khung/Trang.tsx';

type NccDs = Ncc & { dangNo: number; soPhieuNo: number; hanGanNhat: string | null };

export function FormNcc({ cu, dong, xong }: { cu?: Ncc; dong: () => void; xong?: (kq: { id: number }) => void }) {
  const { data: dm } = useDanhMuc();
  const { notification } = App.useApp();
  const trung = (mst: unknown) => (typeof mst === 'string' && chiSo(mst) ? dm?.ncc.find((n) => n.id !== cu?.id && n.maSoThue === chiSo(mst)) : undefined);
  const f = useBieuMau<typeof QtNcc, { id: number }>({
    schema: QtNcc,
    dau: {
      id: cu?.id ?? null, ten: cu?.ten ?? '', maSoThue: cu?.maSoThue ?? '', dienThoai: dinhDangDienThoai(cu?.dienThoai), email: cu?.email ?? '', nhomHang: cu?.nhomHang ?? [], soNgayNo: cu?.soNgayNo ?? 30, hanMucNo: cu?.hanMucNo ?? null,
      nganHang: cu?.nganHang ?? null, soTaiKhoan: cu?.soTaiKhoan ?? '', hoatDong: cu?.hoatDong ?? true,
    },
    duong: '/ncc/luu',
    kiemThem: (gt) => {
      const n = trung(gt.maSoThue);
      return { maSoThue: n && CAU.trungMst(n.ten) };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu nhà cung cấp ${dl.ten}` });
      xong?.(kq);
      dong();
    },
  });
  const mst = chiSo(f.gt.maSoThue ?? '');
  return (
    <HopForm f={f} ten={cu ? `Sửa ${cu.ten}` : 'Nhà cung cấp'} nut="Lưu nhà cung cấp" dong={dong}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên nhà cung cấp" batBuoc rong={2} />
        <O f={f} o="maSoThue" nhan="Mã số thuế" tot={mst !== '' && !f.moiLoi.maSoThue && 'Chưa có ai dùng mã này'} />
        <O f={f} o="dienThoai" nhan="Điện thoại" batBuoc />
        <O f={f} o="email" nhan="Email nhận hóa đơn" />
        <O f={f} o="nhomHang" nhan="Nhóm hàng" batBuoc kieu="chonNhieu" luaChon={tuDs(NHOM_HANG)} />
        <O f={f} o="soNgayNo" nhan="Số ngày cho nợ" batBuoc kieu="so" hauTo="ngày" />
        <O f={f} o="hanMucNo" nhan="Hạn mức nợ" kieu="tien" />
        <O f={f} o="nganHang" nhan="Ngân hàng" kieu="chon" luaChon={tuDs(Object.keys(NGAN_HANG))} chon={{ allowClear: true }} />
        <O f={f} o="soTaiKhoan" nhan="Số tài khoản" batBuoc={Boolean(f.gt.nganHang)} />
      </Luoi>
    </HopForm>
  );
}

const nganhHang = (n: Ncc) => n.nhomHang.join(', ');

export function NhaCungCap() {
  const { data } = useQuery({ queryKey: ['ncc'], queryFn: () => lay<NccDs[]>('/ncc') });
  const [tim, datTim] = useState('');
  const [sua, datSua] = useState<Ncc | 'moi' | null>(null);
  const [xoa, popup] = useXoa();
  const gui = useGui();
  const di = useNavigate();
  const doiDung = (n: Ncc, hoatDong: boolean) => gui('/ncc/luu', { ...n, hoatDong });
  return (
    <Trang ten="Nhà cung cấp" nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm nhà cung cấp</Button>}>
      <Card>
        <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm tên, mã số thuế, số điện thoại" aria-label="Tìm nhà cung cấp" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
        <Bang<NccDs>
          loading={!data}
          dataSource={(data ?? []).filter((n) => khopTim([n.ten, n.maSoThue, n.dienThoai, ...n.nhomHang].join(' '), tim))}
          locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có nhà cung cấp nào' }}
          columns={[
            { title: 'Nhà cung cấp', render: (_, n) => <Flex vertical><Link to={`/nha-cung-cap/${n.id}`}><b>{n.ten}</b></Link><Typography.Text type="secondary" style={{ fontSize: 13 }}>{nganhHang(n)}</Typography.Text></Flex> },
            { title: 'Mã số thuế', dataIndex: 'maSoThue' },
            { title: 'Điện thoại', render: (_, n) => dinhDangDienThoai(n.dienThoai) },
            { title: 'Cho nợ', render: (_, n) => `${n.soNgayNo} ngày` },
            cotTien<NccDs>('Gara đang nợ', (n) => n.dangNo, (n) => (n.dangNo ? MAU.do : MAU.xam)),
            { title: 'Hạn gần nhất', render: (_, n) => n.hanGanNhat && dinhDangNgay(n.hanGanNhat) },
            {
              title: '', align: 'right',
              render: (_, n) => (
                <Flex gap={8} justify="flex-end" align="center">
                  {!n.hoatDong && <Tag>Ngừng dùng</Tag>}
                  {!n.hoatDong && <Button size="small" onClick={() => void doiDung(n, true)}>Dùng lại</Button>}
                  <Button size="small" onClick={() => datSua(n)}>Sửa</Button>
                  <Button size="small" onClick={() => xoa({ duong: '/ncc/xoa', id: n.id, ten: n.ten, nut: 'Xóa nhà cung cấp', ngungDung: n.hoatDong ? () => doiDung(n, false) : undefined, nutKhac: n.dangNo ? { ten: 'Xem công nợ', lam: () => void di('/cong-no') } : undefined })}>Xóa</Button>
                </Flex>
              ),
            },
          ]}
        />
      </Card>
      {sua && <FormNcc cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
      {popup}
    </Trang>
  );
}

type KhoanNcc = { khoanId: number; gocSo: string; ngay: string; hanTra: string | null; dienGiai: string; con: number; tong: number };
type HoSo = { ncc: Ncc; dangNo: number; no: KhoanNcc[]; hanGanNhat: KhoanNcc | null; muaThang: number; tenHang: { id: number; ten: string; ma: string }[] };

export function HoSoNcc() {
  const { id } = useParams();
  const { data, error } = useQuery({ queryKey: ['ncc', id], queryFn: () => lay<HoSo>(`/ncc/chi-tiet?id=${id}`) });
  const [sua, datSua] = useState(false);
  if (error) return <Result status="404" title={error.message} extra={<Link to="/nha-cung-cap"><Button type="primary">Về danh sách nhà cung cấp</Button></Link>} />;
  if (!data) return null;
  const { ncc: n, dangNo, no, hanGanNhat: han, muaThang, tenHang } = data;
  return (
    <Trang duong={[<Link key="n" to="/nha-cung-cap">Nhà cung cấp</Link>]} ten={n.ten} phu={[n.maSoThue && `Mã số thuế ${n.maSoThue}`, nganhHang(n).toLowerCase()].filter(Boolean).join(', ')} nut={<Button onClick={() => datSua(true)}>Sửa hồ sơ</Button>}>
      <Luoi cot={4}>
        <The ten="Gara đang nợ" so={dinhDangTien(dangNo)} mau={dangNo ? MAU.do : undefined} phu={`${no.length} phiếu`} />
        <The ten="Hạn gần nhất" so={han?.hanTra ? dinhDangNgay(han.hanTra) : 'Không có'} phu={han && `${han.gocSo}, ${dinhDangTien(han.con)}`} />
        <The ten="Mua trong tháng này" so={dinhDangTien(muaThang)} />
        <The ten="Hạn mức nợ" so={n.hanMucNo === null ? 'Không đặt' : dinhDangTien(n.hanMucNo)} phu={n.hanMucNo !== null && (n.hanMucNo >= dangNo ? `Còn mua nợ được ${dinhDangTien(n.hanMucNo - dangNo)}` : `Vượt ${dinhDangTien(dangNo - n.hanMucNo)}`)} />
      </Luoi>
      <HaiCot
        trai={
          <Card styles={{ body: { paddingTop: 8 } }}>
            <Tabs items={[{
              key: 'no', label: 'Công nợ',
              children: <Bang<KhoanNcc> rowKey="khoanId" dataSource={no} locale={{ emptyText: 'Gara không nợ nhà cung cấp này' }} columns={[{ title: 'Ngày', render: (_, k) => dinhDangNgay(k.ngay) }, { title: 'Phiếu', dataIndex: 'gocSo' }, { title: 'Nội dung', dataIndex: 'dienGiai' }, { title: 'Hạn trả', render: (_, k) => k.hanTra && dinhDangNgay(k.hanTra) }, cotTien('Tổng tiền', (k) => k.tong), cotTien('Còn nợ', (k) => k.con)]} summary={() => (no.length > 1 ? <Tong cot={5} so={cong(no, (k) => k.con)} /> : null)} />,
            }]} />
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
      {sua && <FormNcc cu={n} dong={() => datSua(false)} />}
    </Trang>
  );
}

const Tong = ({ cot, so }: { cot: number; so: number }) => (
  <tr><td colSpan={cot} style={{ padding: 12, fontWeight: 600 }}>Tổng cộng</td><td style={{ padding: 12, fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap' }}>{dinhDangTien(so)}</td></tr>
);

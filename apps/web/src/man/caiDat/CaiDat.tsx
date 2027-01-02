import { dinhDangLuc, QtGuiThu, QtQuyTac, QtSuaTaiKhoan, QtTaiKhoan, type QuyTac, TEN_VAI_TRO, thangCua, type ThongTinGara, type VaiTro } from '@garapro/core';
import { PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Flex, Input, Select, Switch, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { hoi, lay } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { Bang, Dong, HaiCot, Luoi, Vung } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { OThang } from '../../chung/oNgay.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { CaiDatChotSo } from './ChotSo.tsx';
import { DuLieuCu } from './ChuyenHtml.tsx';
import { CaiDatDonVi } from './DonVi.tsx';
import { BangGiaCong, GoiMauDs } from './GiaCong.tsx';
import { CaiDatSaoLuu } from './SaoLuuTuDong.tsx';
import { FormGara } from './ThongTinGara.tsx';
import { CaiDatAi } from './TroLyAi.tsx';
import { HopMatKhauSoDu, useMatKhauSoDu } from '../../chung/matKhau6So.tsx';

const { Text } = Typography;

type DuLieu = { gara: ThongTinGara | null; quyTac: QuyTac; soTiepTheo: { loai: string; ten: string; so: string }[]; guiThu: { gmail: string } | null };
export const useCaiDat = () => useQuery({ queryKey: ['cai-dat'], queryFn: () => lay<DuLieu>('/cai-dat') });

const MUC = [
  { key: 'quy-tac', label: 'Quy tắc' },
  { key: 'gara', label: 'Thông tin gara' },
  { key: 'don-vi', label: 'Đơn vị tính' },
  { key: 'gia-cong', label: 'Bảng giá công' },
  { key: 'goi-mau', label: 'Gói mẫu' },
  { key: 'nguoi-dung', label: 'Người dùng và quyền' },
  { key: 'chot-so', label: 'Chốt sổ' },
  { key: 'ai', label: 'Trợ lý AI' },
  { key: 'gmail', label: 'Gmail gửi mã' },
  { key: 'sao-luu', label: 'Sao lưu' },
  { key: 'du-lieu-cu', label: 'Dữ liệu bản cũ' },
  { key: 'nhat-ky', label: 'Nhật ký thay đổi' },
];

export function CaiDat() {
  const { muc = 'quy-tac' } = useParams();
  const di = useNavigate();
  const { data } = useCaiDat();
  const { laChu } = usePhien();
  return (
    <Trang ten="Cài đặt" phu={laChu || ['don-vi', 'gia-cong', 'goi-mau', 'chot-so', 'sao-luu', 'du-lieu-cu'].includes(muc) ? undefined : 'Bạn xem được. Chỉ chủ gara sửa được cài đặt.'}>
      <Tabs activeKey={muc} onChange={(k) => void di(`/cai-dat/${k}`)} items={MUC} style={{ marginBottom: -16 }} />
      {data && muc === 'quy-tac' && <FormQuyTac key={JSON.stringify(data.quyTac)} d={data} />}
      {data && muc === 'gara' && <Vung ten="Thông tin gara, in trên mọi phiếu"><FormGara cu={data.gara} khoa={!laChu} /></Vung>}
      {muc === 'don-vi' && <CaiDatDonVi />}
      {muc === 'gia-cong' && <BangGiaCong />}
      {muc === 'goi-mau' && <GoiMauDs />}
      {muc === 'nguoi-dung' && <NguoiDung />}
      {muc === 'chot-so' && <CaiDatChotSo />}
      {muc === 'ai' && <CaiDatAi />}
      {data && muc === 'gmail' && <FormGmail d={data} />}
      {muc === 'sao-luu' && <CaiDatSaoLuu />}
      {muc === 'du-lieu-cu' && <DuLieuCu />}
      {muc === 'nhat-ky' && <NhatKy />}
    </Trang>
  );
}

const NGAY_TRONG_TUAN = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'].map((label, value) => ({ value, label }));

function FormQuyTac({ d }: { d: DuLieu }) {
  const { laChu } = usePhien();
  const { notification } = App.useApp();
  const { data: mkSoDu } = useMatKhauSoDu();
  const [moPin, datMoPin] = useState(false);
  const f = useBieuMau({ schema: QtQuyTac, dau: d.quyTac, duong: '/cai-dat/quy-tac', xong: () => notification.success({ title: 'Đã lưu cài đặt' }) });
  const c = { f, khoa: !laChu };
  return (
    <Flex vertical gap={16}>
      <KhungLoi f={f} />
      <HaiCot
        trai={
          <>
            <Vung ten="Cách tính lương">
              <Luoi>
                <O {...c} o="congDuThang" nhan="Đủ lương tháng khi đi làm đủ" batBuoc kieu="sl" hauTo="công" />
                <O {...c} o="congNuaNgay" nhan="Nửa ngày tính là" batBuoc kieu="sl" hauTo="công" goiY="Làm chủ nhật thì nhân 1,5" />
              </Luoi>
            </Vung>
            <Vung ten="Ngưỡng cảnh báo">
              <Luoi>
                <O {...c} o="lechGiaNhap" nhan="Giá nhập lệch lần trước" kieu="pt" />
                <O {...c} o="nhacNoTruoc" nhan="Nhắc nợ trước hạn" kieu="so" hauTo="ngày" />
                <O {...c} o="ngayNghi" nhan="Ngày nghỉ trong tuần" kieu="chonNhieu" luaChon={NGAY_TRONG_TUAN} cho="Không nghỉ ngày nào" />
                <O {...c} o="heSoGiaBan" nhan="Giá bán gợi ý" kieu="sl" hauTo="lần giá vốn" />
                <O {...c} o="lechHoaDon" nhan="Tiền nhập lệch hóa đơn tối đa" kieu="tien" />
                <O {...c} o="phiThe" nhan="Phí quẹt thẻ" kieu="pt" />
              </Luoi>
            </Vung>
            {laChu && <Flex justify="flex-end"><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu cài đặt</Button></Flex>}
          </>
        }
        phai={
          <>
            <Vung
              ten="Mật khẩu 6 số"
              phai={laChu && mkSoDu && <Button size="small" type={mkSoDu.daDat ? 'default' : 'primary'} onClick={() => datMoPin(true)}>{mkSoDu.daDat ? 'Đổi mật khẩu 6 số' : 'Đặt mật khẩu 6 số'}</Button>}
            >
              <Dong a="Tình trạng" b={mkSoDu?.daDat ? `Đã đặt lúc ${dinhDangLuc(mkSoDu.luc ?? 0)}` : 'Chưa đặt'} />
              <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>Phải nhập khi sửa số dư quỹ tiền, đổi giờ xe vào, đổi ngày thu tiền và nhập thẳng vào kho. Chỉ chủ gara đặt hoặc đổi được.</Text>
            </Vung>
            <Vung ten="Số chứng từ">
              <Bang size="small" rowKey="loai" dataSource={d.soTiepTheo} columns={[{ title: 'Loại', dataIndex: 'ten' }, { title: 'Số tiếp theo', dataIndex: 'so' }]} />
              <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>Số tăng liên tục, không dùng lại số đã hủy.</Text>
            </Vung>
          </>
        }
      />
      {moPin && mkSoDu && <HopMatKhauSoDu daDat={mkSoDu.daDat} dong={() => datMoPin(false)} />}
    </Flex>
  );
}

function FormGmail({ d }: { d: DuLieu }) {
  const { laChu } = usePhien();
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtGuiThu,
    dau: { gmail: d.guiThu?.gmail ?? '', matKhauUngDung: '' },
    duong: '/cai-dat/gui-thu',
    xong: () => { f.dat({ matKhauUngDung: '' }); notification.success({ title: 'Đã lưu Gmail gửi mã' }); },
  });
  return (
    <Vung ten="Gmail dùng để gửi mã khi quên mật khẩu">
      <Flex vertical gap={16}>
        <KhungLoi f={f} />
        <Luoi>
          <O f={f} o="gmail" nhan="Gmail gửi mã" batBuoc khoa={!laChu} />
          <O f={f} o="matKhauUngDung" nhan="Mật khẩu ứng dụng" kieu="matKhau" khoa={!laChu} goiY={d.guiThu ? 'Đã lưu. Để trống là giữ nguyên.' : 'Gmail này phải bật xác minh 2 bước, rồi tạo mật khẩu ứng dụng 16 chữ cái.'} />
        </Luoi>
        {laChu && <Flex justify="flex-end"><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu Gmail</Button></Flex>}
      </Flex>
    </Vung>
  );
}

// ---------- Người dùng và quyền
type NguoiDung = { id: number; ten: string; vaiTro: VaiTro; tenDangNhap: string; gmail: string | null; gmailChe: string | null; hoatDong: boolean };
export const useNguoiDung = () => useQuery({ queryKey: ['nguoi-dung'], queryFn: () => lay<NguoiDung[]>('/nguoi-dung') });

const DUOC = 'Được làm';
const QUYEN: [string, string, string][] = [
  ['Tiếp nhận xe, chụp hóa đơn', DUOC, DUOC],
  ['Lập báo giá, bán hàng', DUOC, DUOC],
  ['Xác nhận hóa đơn, nhập kho', DUOC, DUOC],
  ['Xem giá vốn, lãi lỗ', DUOC, 'Chỉ xem'],
  ['Thu tiền, chi tiền', DUOC, DUOC],
  ['Hủy phiếu đã ghi sổ', DUOC, 'Chờ duyệt'],
  ['Hoàn tiền cho khách', DUOC, 'Chờ duyệt'],
  ['Bán dưới giá vốn', DUOC, 'Chờ duyệt'],
  ['Duyệt kiểm kê', DUOC, 'Chờ duyệt'],
  ['Chấm công, tính lương', DUOC, DUOC],
  ['Chốt sổ, mở khóa sổ đã chốt', 'Chỉ xem', DUOC],
  ['Đặt, đổi mật khẩu 6 số', DUOC, 'Không'],
  ['Tạo tài khoản, khôi phục dữ liệu', DUOC, 'Không'],
];
const theQuyen = (t: string) => (t === 'Không' ? <Text type="secondary">{t}</Text> : <Tag color={{ [DUOC]: 'green', 'Chỉ xem': 'blue', 'Chờ duyệt': 'gold' }[t]}>{t}</Tag>);

function NguoiDung() {
  const { data } = useNguoiDung();
  const { laChu } = usePhien();
  const [sua, datSua] = useState<NguoiDung | 'moi' | null>(null);
  return (
    <Flex vertical gap={16}>
      <Vung ten="Quyền theo vai trò">
        <Bang rowKey={(d) => d[0]} dataSource={QUYEN} columns={[{ title: 'Việc', render: (_, d) => d[0] }, { title: 'Chủ gara', render: (_, d) => theQuyen(d[1]) }, { title: 'Kế toán', render: (_, d) => theQuyen(d[2]) }]} />
      </Vung>
      <Vung ten="Tài khoản" phai={laChu && <Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Tạo tài khoản</Button>}>
        <Bang dataSource={data ?? []} columns={[
          { title: 'Người dùng', dataIndex: 'ten' },
          { title: 'Vai trò', render: (_, d) => TEN_VAI_TRO[d.vaiTro] },
          { title: 'Tên đăng nhập', dataIndex: 'tenDangNhap' },
          { title: 'Gmail nhận mã', dataIndex: 'gmailChe' },
          { title: 'Trạng thái', render: (_, d) => (d.hoatDong ? <Tag color="green">Đang dùng</Tag> : <Tag>Ngừng dùng</Tag>) },
          { title: '', align: 'right', render: (_, d) => laChu && <Button type="link" onClick={() => datSua(d)}>Sửa</Button> },
        ]} />
      </Vung>
      {sua === 'moi' && <HopTaoTaiKhoan dong={() => datSua(null)} />}
      {sua && sua !== 'moi' && <HopSuaTaiKhoan cu={sua} dong={() => datSua(null)} />}
    </Flex>
  );
}

const VAI_TRO = Object.entries(TEN_VAI_TRO).map(([value, label]) => ({ value, label }));

function HopTaoTaiKhoan({ dong }: { dong: () => void }) {
  const f = useBieuMau({
    schema: QtTaiKhoan,
    // oxlint-disable-next-line typescript/no-explicit-any -- ô chọn để trống lúc đầu
    dau: { ten: '', vaiTro: null as any, tenDangNhap: '', gmail: '', matKhau: '', nhapLai: '' },
    duong: '/nguoi-dung/tao',
    xong: dong,
  });
  return (
    <HopForm f={f} ten="Tài khoản đăng nhập" nut="Tạo tài khoản" dong={dong}>
      <Luoi>
        <O f={f} o="ten" nhan="Người dùng" batBuoc />
        <O f={f} o="vaiTro" nhan="Vai trò" batBuoc kieu="chon" luaChon={VAI_TRO} />
        <O f={f} o="tenDangNhap" nhan="Tên đăng nhập" batBuoc />
        <O f={f} o="gmail" nhan="Gmail" batBuoc />
        <O f={f} o="matKhau" nhan="Mật khẩu" batBuoc kieu="matKhau" />
        <O f={f} o="nhapLai" nhan="Nhập lại mật khẩu" batBuoc kieu="matKhau" />
      </Luoi>
    </HopForm>
  );
}

function HopSuaTaiKhoan({ cu, dong }: { cu: NguoiDung; dong: () => void }) {
  const f = useBieuMau({ schema: QtSuaTaiKhoan, dau: { id: cu.id, ten: cu.ten, tenDangNhap: cu.tenDangNhap, gmail: cu.gmail ?? '', hoatDong: cu.hoatDong }, duong: '/nguoi-dung/sua', xong: dong });
  return (
    <HopForm f={f} ten={`Sửa tài khoản ${TEN_VAI_TRO[cu.vaiTro].toLowerCase()}`} nut="Lưu tài khoản" dong={dong}>
      <Luoi>
        <O f={f} o="ten" nhan="Người dùng" batBuoc />
        <O f={f} o="tenDangNhap" nhan="Tên đăng nhập" batBuoc />
        <O f={f} o="gmail" nhan="Gmail" batBuoc goiY="Đổi kế toán thì đổi Gmail ở đây trước, rồi người mới bấm Quên mật khẩu để đặt mật khẩu." />
        <O f={f} o="hoatDong" nhan="Đang dùng" con={({ id, value, onChange }) => <Switch id={id} checked={value} onChange={onChange} />} goiY="Tắt thì tài khoản này không đăng nhập được nữa" />
      </Luoi>
    </HopForm>
  );
}

// ---------- Nhật ký
type DongNhatKy = { id: number; luc: number; nguoi: string; viec: string; truocSau: string | null; lyDo: string | null };

function NhatKy() {
  const { homNay } = usePhien();
  const [tim, datTim] = useState('');
  const [nguoiId, datNguoiId] = useState<number>();
  const [thang, datThang] = useState(thangCua(homNay));
  const [trang, datTrang] = useState(1);
  const { data: nguoi } = useNguoiDung();
  const duong = hoi('/nhat-ky', { tim, nguoiId, thang, trang });
  const { data, isFetching } = useQuery({ queryKey: ['nhat-ky', duong], queryFn: () => lay<{ tong: number; dong: DongNhatKy[] }>(duong), placeholderData: (cu) => cu });
  return (
    <Card title="Nhật ký thay đổi" extra={<Text type="secondary">Không ai sửa hay xóa được nhật ký, kể cả chủ gara</Text>}>
      <Flex vertical gap={16}>
        <Flex gap={12} wrap>
          <Input.Search allowClear placeholder="Tìm mã phiếu, biển số" style={{ width: 260 }} onSearch={(v) => { datTim(v); datTrang(1); }} />
          <Select allowClear placeholder="Mọi người" style={{ width: 180 }} value={nguoiId} onChange={(v) => { datNguoiId(v); datTrang(1); }} options={(nguoi ?? []).map((n) => ({ value: n.id, label: n.ten }))} />
          <OThang allowClear={false} giaTri={thang} doi={(v) => { if (v) datThang(v); datTrang(1); }} />
        </Flex>
        <Bang loading={isFetching} dataSource={data?.dong ?? []} pagination={{ current: trang, pageSize: 50, total: data?.tong ?? 0, onChange: datTrang, showSizeChanger: false, hideOnSinglePage: true }} columns={[
          { title: 'Lúc', render: (_, d) => <span style={{ whiteSpace: 'nowrap' }}>{dinhDangLuc(d.luc)}</span> },
          { title: 'Ai', dataIndex: 'nguoi' },
          { title: 'Làm gì', dataIndex: 'viec' },
          { title: 'Trước và sau', dataIndex: 'truocSau' },
          { title: 'Lý do', render: (_, d) => d.lyDo ?? <Text type="secondary">Không cần</Text> },
        ]} />
      </Flex>
    </Card>
  );
}

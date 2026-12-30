import { boDau, dinhDangDienThoai, dinhDangNgay, dinhDangNgayNgan, dinhDangSo, dinhDangSoLuong, dinhDangTien, LOAI_NGU_CANH, type LoaiNguCanh, type NguCanhGui, thangCua, TRANG_THAI_BG, TRANG_THAI_DON, type TrangThaiBg, type TrangThaiDon } from '@garapro/core';
import { CarOutlined, CloseOutlined, FileTextOutlined, ShoppingOutlined, UserOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Flex, Input, Modal, Skeleton, Tag, Typography } from 'antd';
import { type ReactNode, useEffect, useState } from 'react';
import { hoi, lay } from '../../chung/api.ts';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { BienSo, Cau, Dong, MAU } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { cauLoi, truyNguCanh, useCuoc } from './cuoc.tsx';
import type { NguCanhChon } from './kieu.ts';

const { Text } = Typography;
const HINH: Record<LoaiNguCanh, ReactNode> = { xe: <CarOutlined aria-hidden />, khach: <UserOutlined aria-hidden />, bao_gia: <FileTextOutlined aria-hidden />, don_ban: <ShoppingOutlined aria-hidden /> };
const LOAI = Object.keys(LOAI_NGU_CANH) as LoaiNguCanh[];
const TIM: Record<LoaiNguCanh, string> = { xe: 'Tìm biển số, loại xe, chủ xe', khach: 'Tìm tên khách, số điện thoại', bao_gia: 'Tìm mã báo giá, biển số, tên khách', don_ban: 'Tìm mã đơn, biển số, tên khách' };

type LuaChon = NguCanhChon & { phu: string };
type PhieuDs = { id: number; so: string; ngay: string; khach: string; bienSo: string | null; tong: number; trangThai: string };
/** Danh sách để chọn. Khách và xe lấy từ danh mục, phiếu lấy của tháng này cộng kết quả tìm theo mã phiếu. */
function useDanhSach(loai: LoaiNguCanh, tim: string): LuaChon[] | undefined {
  const { homNay } = usePhien();
  const { data: dm } = useDanhMuc();
  const laPhieu = loai === 'bao_gia' || loai === 'don_ban';
  const duong = loai === 'bao_gia' ? '/bao-gia' : '/don-ban';
  const { data: thang } = useQuery({ queryKey: [duong.slice(1), thangCua(homNay)], queryFn: () => lay<{ ds: PhieuDs[] }>(hoi(duong, { thang: thangCua(homNay) })), enabled: laPhieu });
  const { data: tra } = useQuery({ queryKey: ['tim', tim], queryFn: () => lay<{ loai: string; ten: string; phu: string; duong: string }[]>(hoi('/tim', { q: tim })), enabled: laPhieu && tim.length >= 2 });
  const gon = (s: string) => boDau(s).replace(/[.\s-]/g, '');
  const khop = (...s: (string | null | undefined)[]) => gon(s.filter(Boolean).join(' ')).includes(gon(tim));
  if (loai === 'xe') {
    return dm?.xe.map((x) => ({ x, chu: dm.khach.find((k) => k.id === x.khachId)?.ten ?? '' })).filter(({ x, chu }) => khop(x.bienSo, x.dongXe, chu)).map(({ x, chu }) => ({ loai, id: x.id, ten: `${x.bienSo}, ${x.dongXe}`, phu: chu }));
  }
  if (loai === 'khach') return dm?.khach.filter((k) => khop(k.ten, k.dienThoai)).map((k) => ({ loai, id: k.id, ten: k.ten, phu: dinhDangDienThoai(k.dienThoai) }));
  if (!thang) return undefined;
  const tt = (t: string) => (loai === 'bao_gia' ? TRANG_THAI_BG[t as TrangThaiBg] : TRANG_THAI_DON[t as TrangThaiDon]);
  const ds = thang.ds.filter((p) => khop(p.so, p.bienSo, p.khach)).map((p) => ({ loai, id: p.id, ten: [p.so, p.bienSo && `xe ${p.bienSo}`].filter(Boolean).join(', '), phu: `${p.khach}, ${dinhDangTien(p.tong)}, ${tt(p.trangThai)?.toLowerCase()}` }));
  const cu = (tim.length >= 2 ? (tra ?? []) : []).filter((k) => k.loai === LOAI_NGU_CANH[loai]).map((k) => ({ loai, id: Number(k.duong.split('/').at(-1)), ten: k.ten, phu: k.phu })).filter((k) => !ds.some((d) => d.id === k.id));
  return [...ds, ...cu];
}

export function HopChonNguCanh({ loai, chon, dong }: { loai: LoaiNguCanh; chon: (n: NguCanhChon) => void; dong: () => void }) {
  const [go, datGo] = useState('');
  const [tim, datTim] = useState('');
  useEffect(() => { const h = setTimeout(() => datTim(go.trim()), 200); return () => clearTimeout(h); }, [go]);
  const ds = useDanhSach(loai, tim);
  return (
    <Modal open width={520} footer={null} title={`Chọn ${LOAI_NGU_CANH[loai].toLowerCase()}`} onCancel={dong}>
      <Input autoFocus allowClear aria-label={TIM[loai]} placeholder={TIM[loai]} value={go} onChange={(e) => datGo(e.target.value)} />
      <div className="tl-chon">
        {!ds && <Skeleton active title={false} paragraph={{ rows: 4 }} />}
        {ds?.length === 0 && <Text type="secondary" style={{ display: 'block', padding: '16px 4px' }}>{tim ? `Không tìm thấy "${tim}"` : 'Chưa có dòng nào để chọn'}</Text>}
        {ds?.slice(0, 30).map((d) => <button key={d.id} type="button" onClick={() => { chon({ loai: d.loai, id: d.id, ten: d.ten }); dong(); }}><Text strong>{d.ten}</Text><Text type="secondary" style={{ fontSize: 13 }}>{d.phu}</Text></button>)}
        {ds && ds.length > 30 && <Text type="secondary" style={{ display: 'block', padding: '8px 4px' }}>Còn {ds.length - 30} dòng nữa, gõ thêm để lọc.</Text>}
      </div>
    </Modal>
  );
}

const The = ({ ten, hinh, children, nut }: { ten: string; hinh: ReactNode; children: ReactNode; nut?: ReactNode }) => (
  <section className="tl-the" aria-label={ten}><Flex justify="space-between" align="center" gap={8}><Flex gap={8} align="center"><span className="tl-hinh">{hinh}</span><Text strong>{ten}</Text></Flex>{nut}</Flex><div>{children}</div></section>
);
const CHUA_CO = <Text type="secondary">Chưa có</Text>;

/** Bên phải: khách, xe, phiếu đang hỏi. Lấy từ đúng phần máy chủ đưa cho AI, nên thấy gì ở đây thì AI biết chừng đó. */
export function KhungNguCanh({ nut, den, goiY }: { nut?: ReactNode; den: (duong: string) => void; /** Khách, xe, phiếu của màn vừa xem. */ goiY: NguCanhGui | null }) {
  const { cuoc, datNguCanh } = useCuoc();
  const [chon, datChon] = useState<LoaiNguCanh | null>(null);
  const n = cuoc.nguCanh;
  const { data, error } = useQuery({ ...truyNguCanh(n ?? { loai: 'xe', id: 0 }), enabled: Boolean(n) });
  const d = n ? data : undefined;
  return (
    <Flex vertical className="tl-ben-trong">
      <Flex align="center" justify="space-between" gap={8} style={{ padding: '14px 12px 10px 16px', minHeight: 32 }}><Text strong>Đang hỏi về</Text>{nut}</Flex>
      <Flex vertical gap={12} className="tl-ds" style={{ padding: '0 12px 16px' }}>
        <div className="tl-luoi-chon">{LOAI.map((l) => <Button key={l} size="small" icon={HINH[l]} onClick={() => datChon(l)}>Chọn {LOAI_NGU_CANH[l].toLowerCase()}</Button>)}</div>
        {goiY && (goiY.loai !== n?.loai || goiY.id !== n.id) && <NutGoiY g={goiY} />}
        {!n && <Text type="secondary">Chọn khách, xe hoặc phiếu thì AI trả lời đúng cho xe đó. Không chọn cũng hỏi được.</Text>}
        {n && <Flex align="center" justify="space-between" gap={8} className="tl-dang-chon"><Flex gap={8} style={{ minWidth: 0 }}>{HINH[n.loai]}<Text ellipsis>{n.ten}</Text></Flex><Button type="text" size="small" icon={<CloseOutlined aria-hidden />} aria-label={`Bỏ chọn ${n.ten}`} onClick={() => datNguCanh(null)} /></Flex>}
        {n && error && <Cau>{cauLoi(error)}. Bỏ chọn rồi chọn lại.</Cau>}
        {n && !d && !error && <Skeleton active title={false} paragraph={{ rows: 6 }} />}
        {d?.khach && (
          <The ten="Khách" hinh={HINH.khach} nut={<Button type="link" size="small" onClick={() => den(`/cong-no/khach/${d.khach?.id}`)}>Mở</Button>}>
            <Dong a="Tên" b={<span style={{ whiteSpace: 'normal' }}>{d.khach.ten}</span>} />
            <Dong a="Điện thoại" b={d.khach.dienThoai ? dinhDangDienThoai(d.khach.dienThoai) : CHUA_CO} />
            <Dong a="Loại khách" b={d.khach.loai} />
            <Dong a="Đang nợ" tien={d.khach.dangNo} {...(d.khach.dangNo > 0 ? { mau: MAU.do } : {})} />
          </The>
        )}
        {d?.xe && (
          <The ten="Xe" hinh={HINH.xe} nut={<Button type="link" size="small" onClick={() => den(`/khach-xe/xe/${d.xe?.id}`)}>Mở</Button>}>
            <Dong a="Biển số" b={<BienSo so={d.xe.bienSo} />} />
            <Dong a="Loại xe" b={<span style={{ whiteSpace: 'normal' }}>{d.xe.dongXe}</span>} />
            <Dong a="Số khung" b={d.xe.soKhung ? <span style={{ whiteSpace: 'normal', wordBreak: 'break-all' }}>{d.xe.soKhung}</span> : CHUA_CO} />
            <Dong a="Số km" b={d.xe.soKm === null ? CHUA_CO : dinhDangSo(d.xe.soKm)} />
          </The>
        )}
        {d && n?.loai === 'khach' && !d.xe && (d.khach?.soXe ?? 0) > 1 && <Text type="secondary">Khách này có {d.khach?.soXe} xe. Chọn đúng xe để AI không lẫn.</Text>}
        {d?.phieu && (
          <The ten={d.phieu.loai === 'don_ban' ? 'Đơn bán' : d.phieu.loai === 'bao_gia' ? 'Báo giá' : 'Phiếu nhận xe'} hinh={HINH.bao_gia} nut={<Button type="link" size="small" onClick={() => den(d.phieu?.duong ?? '/')}>Mở</Button>}>
            <Dong a="Mã phiếu" b={d.phieu.so} />
            {d.phieu.nhan && d.phieu.loai !== 'tiep_nhan' && <Dong a="Nhận xe" b={`${d.phieu.nhan.so}, ${dinhDangNgayNgan(d.phieu.nhan.ngay)}`} />}
            <Dong a="Ngày" b={dinhDangNgay(d.phieu.ngay)} />
            <Dong a="Tình trạng" b={<Tag style={{ margin: 0 }}>{d.phieu.trangThai}</Tag>} />
            {d.phieu.hangMuc.length > 0 && <ul className="tl-hang-muc">{d.phieu.hangMuc.slice(0, 8).map((h, i) => <li key={`${h.ten}${i}`}><span>{h.ten}{h.dvt && <Text type="secondary">, {dinhDangSoLuong(h.soLuong)} {h.dvt.toLowerCase()}</Text>}</span>{h.tien !== null && <span>{dinhDangTien(h.tien)}</span>}</li>)}</ul>}
            {d.phieu.hangMuc.length > 8 && <Text type="secondary" style={{ fontSize: 13 }}>và {d.phieu.hangMuc.length - 8} hạng mục nữa</Text>}
            {d.phieu.tong !== null && <Dong a="Tổng tiền" tien={d.phieu.tong} dam />}
            {d.phieu.conNo !== null && <Dong a="Còn phải thu" tien={d.phieu.conNo} {...(d.phieu.conNo > 0 ? { mau: MAU.do } : {})} />}
          </The>
        )}
        {d?.xe && !d.phieu && <Text type="secondary">Xe này đang không có phiếu nào làm dở.</Text>}
        {d && d.lichSu.length > 0 && (
          <The ten="Các lần sửa gần đây" hinh={<CarOutlined aria-hidden />}>
            {d.lichSu.map((l) => <button key={l.id} type="button" className="tl-lan-sua" onClick={() => den(`/ban-hang/${l.id}`)}><Flex justify="space-between" gap={8}><Text>{l.so}, {dinhDangNgayNgan(l.ngay)}</Text><Text>{dinhDangTien(l.tong)}</Text></Flex><Text type="secondary" ellipsis style={{ fontSize: 13 }}>{l.viec.join(', ')}</Text></button>)}
          </The>
        )}
      </Flex>
      {chon && <HopChonNguCanh loai={chon} dong={() => datChon(null)} chon={datNguCanh} />}
    </Flex>
  );
}

/** Mời hỏi về xe, khách, phiếu của màn đang xem. Chỉ gắn khi người dùng bấm, phần mềm không tự gắn để không nhầm khách. */
export function NutGoiY({ g }: { g: NguCanhGui }) {
  const { datNguCanh } = useCuoc();
  const { data } = useQuery(truyNguCanh(g));
  return data ? <Button size="small" type="dashed" icon={HINH[g.loai]} style={{ maxWidth: '100%', overflow: 'hidden', alignSelf: 'flex-start' }} onClick={() => datNguCanh({ ...g, ten: data.ten })}>Hỏi về {data.ten}</Button> : null;
}

import {
  AccountBookOutlined, BarChartOutlined, CarOutlined, FileTextOutlined, InboxOutlined, RightOutlined, ScheduleOutlined, TeamOutlined, ToolOutlined, WalletOutlined,
} from '@ant-design/icons';
import { Button, Flex, Tag, Typography } from 'antd';
import { type ComponentType, memo, useState } from 'react';
import { BienSo } from '../../chung/hienThi.tsx';
import { type BangSl, khungSoLieu, type KhungSl } from './khungSoLieu.ts';
import type { DuLieuHam } from './kieu.ts';
import { lienTien } from './VanBan.tsx';

const { Text } = Typography;
const HINH: Record<string, ComponentType> = {
  khach_con_no: AccountBookOutlined, gara_no_nha_cung_cap: AccountBookOutlined, doanh_thu: BarChartOutlined, lai_lo: BarChartOutlined, bao_cao_thu_chi: BarChartOutlined, don_ban: FileTextOutlined, bao_gia: FileTextOutlined,
  so_quy: WalletOutlined, thu_chi: WalletOutlined, ton_kho: InboxOutlined, lich_su_kho: InboxOutlined, bang_gia_cong: ToolOutlined, xe_trong_gara: CarOutlined, tim_xe_khach: CarOutlined, cham_cong: TeamOutlined, bang_luong: TeamOutlined, viec_can_lam: ScheduleOutlined,
};
const DONG_DAU = 5;

function BangSoLieu({ b }: { b: BangSl }) {
  const [het, datHet] = useState(false);
  const dong = het ? b.dong : b.dong.slice(0, DONG_DAU);
  return (
    <div>
      {b.ten && <Text type="secondary" style={{ fontSize: 13 }}>{b.ten}</Text>}
      <div className="tl-cuon-ngang">
        <table>
          <thead><tr>{b.cot.map((c) => <th key={c.o} className={c.phai ? 'phai' : undefined}>{c.ten}</th>)}</tr></thead>
          {/* oxlint-disable-next-line react/no-array-index-key -- các dòng chụp lại từ sổ lúc hỏi, không đổi thứ tự */}
          <tbody>{dong.map((d, i) => <tr key={i}>{b.cot.map((c) => <td key={c.o} className={`${c.phai ? 'phai' : ''}${c.dam ? ' dam' : ''}`}>{d[c.o] === 'Sắp hết' ? <Tag color="orange" style={{ margin: 0 }}>Sắp hết</Tag> : lienTien(d[c.o] ?? '')}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {b.dong.length > DONG_DAU && <Button type="link" size="small" style={{ paddingInline: 0 }} onClick={() => datHet(!het)}>{het ? 'Thu gọn' : `Xem cả ${b.dong.length} dòng`}</Button>}
      {b.tong > b.dong.length && <Text type="secondary" style={{ display: 'block', fontSize: 13 }}>Đang có {b.dong.length} trong {b.tong} dòng của sổ. Mở màn bên dưới để xem đủ.</Text>}
    </div>
  );
}

function Khung({ k, Hinh, den, nguon }: { k: KhungSl; Hinh: ComponentType; den: (duong: string) => void; nguon: DuLieuHam['nguon'] }) {
  const trong = !k.bang.length && !k.viec?.length && k.trong;
  return (
    <section className="tl-the" aria-label={k.ten}>
      <Flex justify="space-between" align="center" gap={8}>
        <Flex gap={8} align="center" style={{ minWidth: 0 }}><span className="tl-hinh"><Hinh /></span><Text strong ellipsis>{k.ten}</Text><BienSo so={k.bienSo} /></Flex>
        <Button type="text" size="small" aria-label={`Mở màn ${nguon.ten} từ bảng ${k.ten}`} onClick={() => den(nguon.duong)}>Mở màn<RightOutlined aria-hidden style={{ fontSize: 11 }} /></Button>
      </Flex>
      {k.phu && <Text type="secondary" style={{ fontSize: 13 }}>{k.phu}</Text>}
      {k.so.length > 0 && <div className="tl-so">{k.so.map((s) => <div key={s.ten}><Text type="secondary" style={{ fontSize: 13 }}>{s.ten}</Text><b className={s.chinh ? 'chinh' : undefined}>{lienTien(s.gt)}</b></div>)}</div>}
      {k.viec && k.viec.length > 0 && <ul style={{ margin: 0, paddingLeft: 20 }}>{k.viec.map((v) => <li key={v}>{lienTien(v)}</li>)}</ul>}
      {/* oxlint-disable-next-line react/no-array-index-key -- số bảng của một khung không đổi */}
      {k.bang.map((b, i) => <BangSoLieu key={i} b={b} />)}
      {trong && <Text type="secondary">{trong}</Text>}
      {k.ghiChu && !k.bang.some((b) => b.tong > b.dong.length) && <Text type="secondary" style={{ fontSize: 13 }}>{k.ghiChu}</Text>}
    </section>
  );
}

/** Bảng và số lấy thẳng từ sổ, không lấy từ chữ AI viết. */
export const TheSoLieu = memo(({ ds, den }: { ds: readonly DuLieuHam[]; den: (duong: string) => void }) => {
  const [het, datHet] = useState(false);
  const cac = ds.flatMap((d) => khungSoLieu(d).map((k) => ({ d, k })));
  const hien = het ? cac : cac.slice(0, 4);
  return (
    <>
      {/* oxlint-disable-next-line react/no-array-index-key -- khung của một câu trả lời không đổi thứ tự */}
      {hien.map(({ d, k }, i) => <Khung key={i} k={k} nguon={d.nguon} Hinh={HINH[d.ten] ?? FileTextOutlined} den={den} />)}
      {cac.length > hien.length && <Button size="small" style={{ alignSelf: 'flex-start' }} onClick={() => datHet(true)}>Xem thêm {cac.length - hien.length} bảng</Button>}
    </>
  );
});
TheSoLieu.displayName = 'TheSoLieu';

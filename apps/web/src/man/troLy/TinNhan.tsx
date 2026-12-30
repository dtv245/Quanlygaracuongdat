import { CAU_TRO_LY, gioCua } from '@garapro/core';
import { CarOutlined, CheckCircleFilled, CopyOutlined, DislikeFilled, DislikeOutlined, LikeFilled, LikeOutlined, LoadingOutlined, ReloadOutlined, RobotOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, App, Button, Flex, Tooltip, Typography } from 'antd';
import { memo, useEffect, useState } from 'react';
import { hoi, lay } from '../../chung/api.ts';
import { chepChu } from '../../chung/chep.ts';
import { Cau } from '../../chung/hienThi.tsx';
import type { NguonAi } from '../../chung/oAi.tsx';
import { XemTep } from '../../chung/TaiTep.tsx';
import type { DangHoi } from './cuoc.tsx';
import { GoiYHangMuc } from './GoiYHangMuc.tsx';
import type { TinNguoi, TinTroLy } from './kieu.ts';
import { PhieuXemTruoc } from './PhieuXemTruoc.tsx';
import { TheSoLieu } from './TheSoLieu.tsx';
import { VanBan } from './VanBan.tsx';

const { Text } = Typography;
const Dau = () => <span className="tl-avatar"><RobotOutlined aria-hidden /></span>;
const giay = (ms: number) => (ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} giây` : `${Math.floor(ms / 60_000)} phút ${Math.round((ms % 60_000) / 1000)} giây`);

export const TinHoi = memo(({ t }: { t: TinNguoi }) => (
  <Flex vertical align="flex-end" gap={4} className="tl-hoi">
    {t.tep && t.tep.length > 0 && <Flex gap={8} wrap justify="flex-end">{t.tep.map((x) => <XemTep key={x.id} tep={x} rong={96} />)}</Flex>}
    <div className="tl-bong">{t.chu}</div>
    <Text type="secondary" style={{ fontSize: 12 }}>{t.kem && <><CarOutlined aria-hidden /> Hỏi kèm {t.kem}, </>}{gioCua(t.luc)}</Text>
  </Flex>
));
TinHoi.displayName = 'TinHoi';

type ViecTin = { den: (duong: string, state?: unknown) => void; hoiLai: () => void; danhGia: (luc: number, v: 'dung' | 'sai') => void; daMoPhieu: (luc: number) => void; soanLai: (chu: string) => void };
/** Một câu trả lời: chữ của AI, cảnh báo, bảng số lấy từ sổ, phiếu xem trước, nguồn và các nút. */
export const TinTra = memo(({ t, cau, cuoi, ban, viec }: { t: TinTroLy; /** Câu hỏi của câu trả lời này. */ cau: string; cuoi: boolean; ban: boolean; viec: ViecTin }) => {
  const { message } = App.useApp();
  if (t.loi) {
    return (
      <Flex gap={12} className="tl-tra"><Dau />
        <Alert style={{ flex: 1 }} type={t.chu === CAU_TRO_LY.daDung ? 'info' : 'warning'} showIcon title={t.chu} action={cuoi && <Button size="small" icon={<ReloadOutlined aria-hidden />} disabled={ban} onClick={viec.hoiLai}>{t.chu === CAU_TRO_LY.daDung ? 'Hỏi lại' : 'Thử lại'}</Button>} />
      </Flex>
    );
  }
  const nguon = t.nguon ?? [];
  const nut = (ten: string, hinh: React.ReactNode, lam: () => void, them: { bat?: boolean; khoa?: boolean } = {}) => (
    <Tooltip title={ten}><Button type="text" size="small" icon={hinh} aria-label={ten} {...(them.bat === undefined ? {} : { 'aria-pressed': them.bat })} disabled={Boolean(them.khoa)} onClick={lam} /></Tooltip>
  );
  return (
    <Flex gap={12} className="tl-tra"><Dau />
      <Flex vertical gap={10} style={{ flex: 1, minWidth: 0 }}>
        <VanBan chu={t.chu} />
        {t.canhBao && <Cau k="canhBao">{t.canhBao}</Cau>}
        {t.cheDo === 'ky_thuat' && <Cau k="canhBao">{CAU_TRO_LY.kyThuat}</Cau>}
        {t.phieu && <PhieuXemTruoc p={t.phieu} moLuc={t.moPhieuLuc} sua={() => viec.soanLai(cau)} mo={(d) => { viec.daMoPhieu(t.luc); viec.den(d); }} />}
        {t.goiY && <GoiYHangMuc g={t.goiY} bienSo={t.bienSo} mo={viec.den} />}
        {t.duLieu && t.duLieu.length > 0 && <TheSoLieu ds={t.duLieu} den={viec.den} />}
        {nguon.length > 0 && <Flex gap="2px 10px" wrap align="center"><Text type="secondary" style={{ fontSize: 13 }}>Nguồn:</Text>{nguon.map((n) => <Button key={n.duong} size="small" type="link" style={{ padding: 0 }} onClick={() => viec.den(n.duong)}>màn {n.ten}</Button>)}</Flex>}
        <Flex gap={2} align="center" wrap className="tl-nut">
          {nut('Chép câu trả lời', <CopyOutlined aria-hidden />, () => void chepChu(t.chu).then((duoc) => message.info(duoc ? 'Đã chép câu trả lời' : 'Trình duyệt không cho chép. Bôi đen chữ rồi chép bằng tay.')))}
          {nut('Trả lời đúng', t.danhGia === 'dung' ? <LikeFilled aria-hidden /> : <LikeOutlined aria-hidden />, () => viec.danhGia(t.luc, 'dung'), { bat: t.danhGia === 'dung' })}
          {nut('Trả lời chưa đúng', t.danhGia === 'sai' ? <DislikeFilled aria-hidden /> : <DislikeOutlined aria-hidden />, () => viec.danhGia(t.luc, 'sai'), { bat: t.danhGia === 'sai' })}
          {cuoi && !t.goiY && nut('Hỏi lại câu này', <ReloadOutlined aria-hidden />, viec.hoiLai, { khoa: ban })}
          <Text type="secondary" style={{ fontSize: 12, marginLeft: 4 }}>{gioCua(t.luc)}{t.matMs !== undefined && `, mất ${giay(t.matMs)}`}</Text>
        </Flex>
        {t.danhGia === 'sai' && <Text type="secondary" style={{ fontSize: 13 }}>AI sẽ không dựa vào câu này để trả lời tiếp.</Text>}
      </Flex>
    </Flex>
  );
});
TinTra.displayName = 'TinTra';

/** Đang chờ AI. Các bước là bước thật máy chủ báo về, không đoán. Tự hỏi máy chủ mỗi giây nên chỉ mình khung này vẽ lại. */
export function DangTraLoi({ d, nguon }: { d: DangHoi; nguon: NguonAi | undefined }) {
  const [gio, datGio] = useState(() => performance.now());
  useEffect(() => { const h = setInterval(() => datGio(performance.now()), 1000); return () => clearInterval(h); }, []);
  const { data } = useQuery({ queryKey: ['tro-ly', 'tien-trinh', d.ma], queryFn: () => lay<{ daXem: string[]; dang: string } | null>(hoi('/ai/tien-trinh', { ma: d.ma })), refetchInterval: 1000, enabled: !d.hangMuc, retry: false, gcTime: 0 });
  const qua = Math.max(0, gio - d.luc);
  return (
    <Flex gap={12} className="tl-tra"><Dau />
      <Flex vertical gap={4} style={{ paddingTop: 4 }}>
        {(data?.daXem ?? []).map((x) => <Text key={x} type="secondary"><CheckCircleFilled aria-hidden style={{ color: '#237804', marginRight: 8 }} />{x.startsWith('Điền') ? x : `Đã xem ${x}`}</Text>)}
        <Text><LoadingOutlined aria-hidden style={{ color: '#0958d9', marginRight: 8 }} />{d.hangMuc ? 'AI đang chọn hạng mục trong bảng giá công và kho' : (data?.dang ?? 'Đang gửi câu hỏi')}<Text type="secondary">{qua >= 2000 && `, ${giay(qua)}`}</Text></Text>
        {qua > 20_000 && nguon === 'ollama' && <Text type="secondary" style={{ fontSize: 13 }}>AI chạy ngay trên máy chính nên có thể mất vài phút.</Text>}
      </Flex>
    </Flex>
  );
}

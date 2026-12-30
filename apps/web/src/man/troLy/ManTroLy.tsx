import { gioCua, NGUON_AI } from '@garapro/core';
import { HistoryOutlined, MenuFoldOutlined, MenuUnfoldOutlined, ProfileOutlined, RobotOutlined } from '@ant-design/icons';
import { Badge, Button, Drawer, Flex, Tooltip, Typography } from 'antd';
import { type CSSProperties, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router';
import { useKetNoiAi } from '../../chung/oAi.tsx';
import { useVuaMo } from '../../khung/troLy.tsx';
import { useCuoc } from './cuoc.tsx';
import { KhungChat } from './KhungChat.tsx';
import { LichSu } from './LichSu.tsx';
import { KhungNguCanh } from './NguCanh.tsx';

function useRong(mau: string): boolean {
  return useSyncExternalStore((doi) => { const m = window.matchMedia(mau); m.addEventListener('change', doi); return () => m.removeEventListener('change', doi); }, () => window.matchMedia(mau).matches);
}
/** Bàn phím điện thoại che nửa dưới màn hình. Lấy đúng phần còn nhìn thấy để ô nhập luôn nằm trên bàn phím. */
function useCaoNhin(): number | null {
  const [cao, datCao] = useState<number | null>(null);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const doi = () => {
      const phim = window.innerHeight - v.height > 120;
      datCao(phim ? Math.round(v.height) : null);
      if (phim) window.scrollTo(0, 0);
    };
    v.addEventListener('resize', doi);
    return () => v.removeEventListener('resize', doi);
  }, []);
  return cao;
}

/** AI dùng được không, đang chạy bằng gì. Lấy từ máy chủ, không tự cho là đang chạy. */
export function TrangThaiAi() {
  const { dang } = useCuoc();
  const { data, error } = useKetNoiAi();
  const [mau, chu, them] = error && !data ? (['error', 'Mất kết nối máy chính', error.message] as const)
    : !data ? (['default', 'Đang kiểm tra', null] as const)
      : dang ? (['processing', 'Đang trả lời', null] as const)
        : data.trangThai === 'san_sang' ? (['success', 'Sẵn sàng', data.luc ? `Gemini trả lời được lần gần nhất lúc ${gioCua(data.luc)}` : null] as const)
          : data.trangThai === 'tat' ? (['default', 'AI đang tắt', data.cau] as const)
            : data.trangThai === 'chua_ro' ? (['warning', 'Chưa gọi thử lần nào', 'Hỏi một câu thì biết Gemini có dùng được không.'] as const)
              : (['error', 'Chưa dùng được', data.cau] as const);
  return (
    <Tooltip title={[data && `${NGUON_AI[data.nguon]}, mô hình ${data.moHinh}.`, them].filter(Boolean).join(' ')}>
      <span role="status" className="tl-trang-thai"><Badge status={mau} text={chu} />{data && <Typography.Text type="secondary" className="tl-nguon">{data.nguon === 'gemini' ? 'Google Gemini' : 'Ollama trên máy chính'}</Typography.Text>}</span>
    </Tooltip>
  );
}

export function ManTroLy() {
  const di = useNavigate();
  const goiY = useVuaMo();
  const { cuoc } = useCuoc();
  const [coTrai, coPhai] = [useRong('(min-width: 992px)'), useRong('(min-width: 1280px)')];
  const [trai, datTrai] = useState(true);
  const [phai, datPhai] = useState(true);
  const [ngan, datNgan] = useState<'trai' | 'phai' | null>(null);
  const cao = useCaoNhin();
  const den = useCallback((duong: string, state?: unknown) => { datNgan(null); void di(duong, { state }); }, [di]);
  const bamTrai = () => (coTrai ? datTrai(!trai) : datNgan('trai'));
  const bamPhai = () => (coPhai ? datPhai(!phai) : datNgan('phai'));
  return (
    <div className="tro-ly" style={cao ? { '--cao-nhin': `${cao}px` } as CSSProperties : undefined}>
      {coTrai && trai && <aside className="tl-trai" aria-label="Các cuộc trò chuyện"><LichSu nut={<Tooltip title="Thu gọn"><Button type="text" icon={<MenuFoldOutlined aria-hidden />} aria-label="Thu gọn lịch sử" onClick={() => datTrai(false)} /></Tooltip>} /></aside>}
      <div className="tl-chinh">
        <Flex className="tl-dau" align="center" justify="space-between" gap={8}>
          <Flex gap={8} align="center" style={{ minWidth: 0 }}>
            {!(coTrai && trai) && <Button type="text" icon={coTrai ? <MenuUnfoldOutlined aria-hidden /> : <HistoryOutlined aria-hidden />} aria-label="Mở lịch sử trò chuyện" onClick={bamTrai} />}
            <Flex vertical style={{ minWidth: 0 }}>
              <Typography.Title level={1} ellipsis className="tl-ten"><RobotOutlined aria-hidden /> {cuoc.ten || 'Trợ lý AI'}</Typography.Title>
              <TrangThaiAi />
            </Flex>
          </Flex>
          <Button type="text" icon={<ProfileOutlined aria-hidden />} aria-label={coPhai && phai ? 'Đóng khung đang hỏi về' : 'Mở khung đang hỏi về'} aria-expanded={coPhai && phai} onClick={bamPhai}><span className="tl-chu-nut">Khách, xe, phiếu</span></Button>
        </Flex>
        <KhungChat den={den} goiY={goiY} />
      </div>
      {coPhai && phai && <aside className="tl-phai" aria-label="Khách, xe, phiếu đang hỏi"><KhungNguCanh den={den} goiY={null} /></aside>}
      <Drawer placement="left" size={300} open={ngan === 'trai' && !coTrai} onClose={() => datNgan(null)} closable={false} styles={{ body: { padding: 0 } }} aria-label="Các cuộc trò chuyện"><LichSu khiChon={() => datNgan(null)} /></Drawer>
      <Drawer placement={coTrai ? 'right' : 'bottom'} size={coTrai ? 340 : '80dvh'} open={ngan === 'phai' && !coPhai} onClose={() => datNgan(null)} title="Khách, xe, phiếu" styles={{ body: { padding: 0 } }}><KhungNguCanh den={den} goiY={null} /></Drawer>
    </div>
  );
}

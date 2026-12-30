import type { NguCanhGui } from '@garapro/core';
import { ExpandAltOutlined, PlusOutlined, RobotOutlined } from '@ant-design/icons';
import { Button, Drawer, Flex, Tooltip } from 'antd';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { NguCanhCuoc, useQuanCuoc } from '../man/troLy/cuoc.tsx';
import { KhungChat } from '../man/troLy/KhungChat.tsx';
import { nguCanhCuaDuong } from '../man/troLy/kieu.ts';

export type { PhieuDien } from '../man/troLy/kieu.ts';
export const DUONG_TRO_LY = '/tro-ly';

const NguCanhTroLy = createContext<{ hoi: (cau?: string) => void } | null>(null);
/** Mở trợ lý từ màn khác, kèm câu hỏi sẵn. */
export function useTroLy() {
  const t = useContext(NguCanhTroLy);
  if (!t) throw new Error('Thiếu TroLyProvider');
  return t;
}
const NguCanhVuaMo = createContext<NguCanhGui | null>(null);
/** Xe, khách hoặc phiếu của màn chi tiết xem gần nhất, để mời hỏi kèm. */
export const useVuaMo = () => useContext(NguCanhVuaMo);

/**
 * Giữ cuộc trò chuyện ở khung phần mềm, nên sang màn khác không mất và câu đang chờ vẫn chạy tiếp.
 * Ngăn kéo bên phải để hỏi nhanh ngay tại màn đang làm, màn Trợ lý AI là bản đầy đủ. Hai chỗ dùng chung một cuộc.
 */
export function TroLyProvider({ children }: { children: ReactNode }) {
  const quan = useQuanCuoc();
  const [mo, datMo] = useState(false);
  const { pathname } = useLocation();
  const di = useNavigate();
  const oMan = pathname === DUONG_TRO_LY;
  const [vuaMo, datVuaMo] = useState<NguCanhGui | null>(null);
  const dangXem = nguCanhCuaDuong(pathname);
  // Sang màn trợ lý thì vẫn nhớ xe, phiếu vừa xem. Sang màn khác không phải chi tiết thì quên, để không mời nhầm khách.
  const moi = oMan ? vuaMo : dangXem;
  if (moi?.loai !== vuaMo?.loai || moi?.id !== vuaMo?.id) datVuaMo(moi);

  const moiNhat = useRef({ quan, oMan });
  useEffect(() => void (moiNhat.current = { quan, oMan }));
  const gt = useMemo(() => ({
    hoi: (cau?: string) => {
      const { quan: q, oMan: tai } = moiNhat.current;
      if (!tai) datMo(true);
      // Đang chờ câu khác thì để sẵn trong ô nhập, không bỏ mất câu vừa gõ.
      if (cau && !q.gui(cau)) q.soanLai(cau);
    },
  }), []);
  const den = useCallback((duong: string, state?: unknown) => { datMo(false); void di(duong, { state }); }, [di]);
  return (
    <NguCanhTroLy.Provider value={gt}>
      <NguCanhVuaMo.Provider value={vuaMo}>
        <NguCanhCuoc.Provider value={quan}>
          {children}
          <Drawer open={mo && !oMan} size={480} destroyOnHidden title={<Flex gap={8} align="center"><RobotOutlined style={{ color: '#1d39c4' }} />Trợ lý AI</Flex>} onClose={() => datMo(false)} styles={{ body: { padding: 0, overflow: 'hidden' } }}
            extra={
              <Flex gap={4}>
                {quan.cuoc.tin.length > 0 && <Tooltip title="Cuộc trò chuyện mới"><Button type="text" icon={<PlusOutlined aria-hidden />} aria-label="Cuộc trò chuyện mới" onClick={quan.moi} /></Tooltip>}
                <Tooltip title="Mở rộng"><Button type="text" icon={<ExpandAltOutlined aria-hidden />} aria-label="Mở rộng trợ lý" onClick={() => den(DUONG_TRO_LY)} /></Tooltip>
              </Flex>
            }>
            <KhungChat gon den={den} goiY={vuaMo} />
          </Drawer>
        </NguCanhCuoc.Provider>
      </NguCanhVuaMo.Provider>
    </NguCanhTroLy.Provider>
  );
}

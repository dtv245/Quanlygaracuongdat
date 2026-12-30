import { RobotOutlined } from '@ant-design/icons';
import type { NGUON_AI } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Button, Flex, Input, Typography } from 'antd';
import { type ReactNode, useRef, useState } from 'react';
import { guiTho, lay, LoiApi } from './api.ts';
import { Cau } from './hienThi.tsx';

export type TinhTrangAi = 'san_sang' | 'tat';
export type NguonAi = keyof typeof NGUON_AI;
const useAiDangDung = () => useQuery({ queryKey: ['ai', 'tinh-trang'], queryFn: () => lay<{ tinhTrang: TinhTrangAi; nguon: NguonAi }>('/ai/tinh-trang') }).data;
export const useTinhTrangAi = () => useAiDangDung()?.tinhTrang;
export const useNguonAi = () => useAiDangDung()?.nguon;

export type KetNoiAi = { trangThai: 'san_sang' | 'loi' | 'tat' | 'chua_ro'; nguon: NguonAi; moHinh: string; cau: string | null; luc: number | null };
/** AI có đang trả lời được không, hỏi lại mỗi phút khi đang mở màn trợ lý. */
export const useKetNoiAi = () => useQuery({ queryKey: ['ai', 'ket-noi'], queryFn: () => lay<KetNoiAi>('/ai/ket-noi'), refetchInterval: 60_000, retry: false });

/** Gọi một việc của AI, có đang chờ và câu báo lỗi. AI hỏng thì chỉ hiện câu báo, form vẫn dùng bình thường. */
export function useAi<T>(duong: string) {
  const [dang, datDang] = useState(false);
  const [loi, datLoi] = useState<string | null>(null);
  const lan = useRef(0);
  const goi = async (dl: unknown): Promise<T | undefined> => {
    const lanNay = ++lan.current;
    datDang(true);
    datLoi(null);
    try {
      const kq = await guiTho<T>(`/ai/${duong}`, dl);
      return lan.current === lanNay ? kq : undefined;
    } catch (e) {
      if (lan.current === lanNay) datLoi(e instanceof LoiApi ? e.message : 'AI chưa trả lời được. Thử lại, hoặc nhập tay.');
      return undefined;
    } finally {
      if (lan.current === lanNay) datDang(false);
    }
  };
  /** Bỏ câu báo cũ và cả lần gọi đang chờ, khi người dùng đã đổi sang thứ khác. */
  const bo = () => {
    lan.current++;
    datDang(false);
    datLoi(null);
  };
  return { goi, dang, loi, bo };
}

/** Một ô viết câu cho AI. Tắt AI thì ô này không hiện, để màn hình gọn cho người nhập tay. */
export function OCauAi({ ten, vd, nut, gui, dang, loi, children, phai }: { ten: string; vd: string; nut: string; gui: (cau: string) => void; dang: boolean; loi: string | null; children?: ReactNode; phai?: ReactNode }) {
  const [cau, datCau] = useState('');
  if (useTinhTrangAi() !== 'san_sang') return null;
  return (
    <div style={{ background: '#f0f5ff', border: '1px solid #adc6ff', borderRadius: 8, padding: '12px 16px' }}>
      <Flex vertical gap={8}>
        <Typography.Text strong><RobotOutlined style={{ color: '#1d39c4', marginRight: 8 }} />{ten}</Typography.Text>
        <Flex gap={8} wrap>
          <Input value={cau} aria-label={ten} placeholder={vd} maxLength={500} onChange={(e) => datCau(e.target.value)} onPressEnter={(e) => { e.preventDefault(); gui(cau); }} style={{ flex: '1 1 280px' }} />
          {phai}
          <Button loading={dang} onClick={() => gui(cau)}>{nut}</Button>
        </Flex>
        {loi && <Cau k="canhBao">{loi}</Cau>}
        {children}
      </Flex>
    </div>
  );
}

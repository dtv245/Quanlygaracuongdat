import { dinhDangNgay } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Flex, Tag, Typography } from 'antd';
import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { guiTho, lay } from './api.ts';
import type { BieuMau } from './bieuMau.tsx';
import { useXoa } from './xoa.tsx';

export type BanNhap = { id: number; loai: string; ten: string; ngay: string; nguoi: string; duLieu: Record<string, unknown> };
export const useBanNhap = (loai: string, bat = true) => useQuery({ queryKey: ['nhap', loai], queryFn: () => lay<BanNhap[]>(`/nhap?loai=${loai}`), enabled: bat });

/**
 * Lưu nháp cho một form dài, tự lưu mỗi 10 giây khi có thay đổi. Mã bản nháp nằm ở ô nhapId của form,
 * nên lưu chính thức xong thì máy chủ tự bỏ bản nháp.
 */
export function useLuuNhap({ f, loai, ten, duLieu, xong }: { f: BieuMau; loai: string; ten: string; duLieu: Record<string, unknown>; xong: boolean }) {
  const { notification } = App.useApp();
  const hien = JSON.stringify(duLieu);
  const daLuu = useRef(hien);
  const luu = async (): Promise<{ id: number }> => {
    const kq = await guiTho<{ id: number }>('/nhap/luu', { dl: { id: f.gt.nhapId ?? null, loai, ten, duLieu: JSON.parse(hien) } });
    daLuu.current = hien;
    if (f.gt.nhapId !== kq.id) f.dat({ nhapId: kq.id });
    f.daCat();
    return kq;
  };
  const tuLuu = useRef<() => Promise<unknown>>(async () => undefined);
  useEffect(() => {
    tuLuu.current = async () => (!xong && !f.dangGui && daLuu.current !== hien ? luu() : undefined);
  });
  useEffect(() => {
    // Mất mạng thì lần sau lưu tiếp, nội dung vẫn còn trên màn hình.
    const h = setInterval(() => void tuLuu.current().catch(() => undefined), 10_000);
    return () => clearInterval(h);
  }, []);
  return async () => {
    try {
      const kq = await luu();
      notification.success({ title: 'Đã lưu nháp', description: 'Kho, quỹ và công nợ chưa thay đổi.' });
      return kq;
    } catch (e) {
      notification.error({ title: 'Chưa lưu được nháp', description: (e as Error).message });
      return undefined;
    }
  };
}

/** Các bản đang nhập dở của một loại phiếu, để mở lại hoặc bỏ. */
export function CacBanNhap({ loai, tieuDe = 'Phiếu nháp', duong }: { loai: string; tieuDe?: string; duong: (n: BanNhap) => string }) {
  const { data } = useBanNhap(loai);
  const [xoa, popup] = useXoa();
  const di = useNavigate();
  if (!data?.length) return popup;
  return (
    <Card size="small" title={tieuDe}>
      <Flex vertical gap={8}>
        {data.map((n) => (
          <Flex key={n.id} gap={12} align="center" wrap>
            <Tag style={{ margin: 0 }}>Nháp</Tag>
            <Link to={duong(n)}>{n.ten}</Link>
            <Typography.Text type="secondary">{n.nguoi}, {dinhDangNgay(n.ngay)}</Typography.Text>
            <Flex gap={8} style={{ marginLeft: 'auto' }}>
              <Button size="small" onClick={() => void di(duong(n))}>Sửa</Button>
              <Button size="small" onClick={() => xoa({ duong: '/nhap/xoa', id: n.id, ten: 'phiếu nháp này', nut: 'Xóa phiếu nháp' })}>Xóa</Button>
            </Flex>
          </Flex>
        ))}
      </Flex>
      {popup}
    </Card>
  );
}

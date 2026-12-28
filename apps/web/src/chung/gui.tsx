import { useQueryClient } from '@tanstack/react-query';
import { App, Button, Flex, Input, Modal, Typography } from 'antd';
import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { type CanhBao, guiTho, khoaMoi, LoiApi } from './api.ts';
import { Cau } from './hienThi.tsx';

/** Khung hỏi lại và khung duyệt luôn nằm trên mọi khung khác, kể cả khung mở từ ngăn chi tiết. */
export const TREN_CUNG = 1800;

const { Text } = Typography;

/** khiLoi: tự hiện popup riêng cho lỗi đó thì trả true. */
type TuyChon = { khoa?: string; khiLoi?: (e: LoiApi) => boolean };
export type ChoDuyet = { choDuyet?: number };
type Gui = <T extends object>(duong: string, dl: unknown, tc?: TuyChon) => Promise<(T & ChoDuyet) | undefined>;

type HoiThoai =
  | { loai: 'canhBao'; ds: CanhBao[]; xong: (lyDo: Record<string, string | true> | null) => void }
  | { loai: 'duyet'; ds: string[]; loi?: string; xong: (d: { matKhau: string } | { cho: true } | null) => void };

const NguCanhGui = createContext<Gui | null>(null);

/** Gửi một việc lên máy chủ. Tự hỏi lại khi có cảnh báo, tự xin chủ gara duyệt khi cần. Người dùng bỏ thì trả undefined. */
export function useGui(): Gui {
  const g = useContext(NguCanhGui);
  if (!g) throw new Error('Thiếu GuiProvider');
  return g;
}

export function GuiProvider({ children }: { children: ReactNode }) {
  const [ht, datHt] = useState<HoiThoai | null>(null);
  const kho = useQueryClient();
  const { modal, notification } = App.useApp();
  const dsDuyetCu = useRef<string[]>([]);

  const gui = useCallback<Gui>(
    async (duong, dl, tc = {}) => {
      const khoa = tc.khoa ?? khoaMoi();
      const xacNhan: Record<string, string | true> = {};
      let duyet: { matKhau: string } | { cho: true } | undefined;
      let loiMatKhau: string | undefined;
      for (;;) {
        try {
          const kq = await guiTho<ChoDuyet>(duong, { dl, xacNhan, duyet }, { 'X-Khoa-Yeu-Cau': khoa });
          await kho.invalidateQueries();
          if (kq.choDuyet) notification.success({ title: 'Đã gửi chủ gara duyệt', description: 'Sổ chưa thay đổi. Chủ gara bấm Duyệt ở màn Tổng quan thì mới ghi.' });
          // oxlint-disable-next-line typescript/no-explicit-any -- kiểu trả về do nơi gọi khai
          return kq as any;
        } catch (e) {
          if (!(e instanceof LoiApi)) throw e;
          const { ma, canhBao, canDuyet, loi } = e.nd;
          if (ma === 'CAN_XAC_NHAN' && canhBao) {
            const tl = await new Promise<Record<string, string | true> | null>((xong) => datHt({ loai: 'canhBao', ds: canhBao, xong }));
            datHt(null);
            if (!tl) return undefined;
            Object.assign(xacNhan, tl);
            continue;
          }
          loiMatKhau = duyet && 'matKhau' in duyet ? (loi?.matKhauChuGara ?? (ma === 'DANG_KHOA' ? e.message : undefined)) : undefined;
          if ((ma === 'CAN_DUYET' && canDuyet) || loiMatKhau) {
            const ds: string[] = canDuyet ?? dsDuyetCu.current;
            dsDuyetCu.current = ds;
            const tl = await new Promise<{ matKhau: string } | { cho: true } | null>((xong) => datHt({ loai: 'duyet', ds, loi: loiMatKhau, xong }));
            datHt(null);
            if (!tl) return undefined;
            duyet = tl;
            continue;
          }
          if (ma === 'LOI_O' || loi) throw e;
          if (ma === 'CHUA_DANG_NHAP') {
            await kho.invalidateQueries({ queryKey: ['he-thong'] });
            return undefined;
          }
          if (tc.khiLoi?.(e)) return undefined;
          modal.error({ title: typeof e.nd.tieuDe === 'string' ? e.nd.tieuDe : 'Chưa lưu được', content: e.message, okText: 'Đóng' });
          return undefined;
        }
      }
    },
    [kho, modal, notification],
  );

  return (
    <NguCanhGui.Provider value={gui}>
      {children}
      {ht?.loai === 'canhBao' && <HopCanhBao {...ht} />}
      {ht?.loai === 'duyet' && <HopDuyet {...ht} />}
    </NguCanhGui.Provider>
  );
}

function HopCanhBao({ ds, xong }: Extract<HoiThoai, { loai: 'canhBao' }>) {
  const [lyDo, datLyDo] = useState<Record<string, string>>({});
  const canLyDo = ds.some((c) => c.canLyDo);
  const thieu = ds.some((c) => c.canLyDo && (lyDo[c.ma] ?? '').trim().length < 5);
  const mot = ds.length === 1 ? ds[0] : undefined;
  return (
    <Modal open zIndex={TREN_CUNG} width={520} title={mot ? mot.tieuDe : `Có ${ds.length} chỗ cần xem lại`} onCancel={() => xong(null)} mask={{ closable: false }}
      footer={[
        <Button key="tiep" disabled={thieu} onClick={() => xong(Object.fromEntries(ds.map((c) => [c.ma, c.canLyDo ? (lyDo[c.ma] ?? '').trim() : true])))}>{mot?.nutTiep ?? 'Vẫn lưu'}</Button>,
        <Button key="lui" type="primary" onClick={() => xong(null)}>{mot?.nutLui ?? 'Quay lại sửa'}</Button>,
      ]}>
      <Flex vertical gap={12}>
        {ds.map((c) => (
          <Flex vertical gap={8} key={c.ma}>
            {!mot && <Text strong>{c.tieuDe}</Text>}
            <Text>{c.noiDung}</Text>
            {c.canLyDo && (
              <label>
                Lý do *
                <Input value={lyDo[c.ma] ?? ''} maxLength={200} onChange={(e) => datLyDo({ ...lyDo, [c.ma]: e.target.value })} style={{ marginTop: 6 }} />
              </label>
            )}
          </Flex>
        ))}
        {canLyDo && thieu && <Text type="secondary">Ghi lý do, ít nhất 5 chữ cái, rồi mới làm tiếp được.</Text>}
      </Flex>
    </Modal>
  );
}

function HopDuyet({ ds, loi, xong }: Extract<HoiThoai, { loai: 'duyet' }>) {
  const [mk, datMk] = useState('');
  return (
    <Modal open zIndex={TREN_CUNG} width={480} title="Cần chủ gara duyệt" onCancel={() => xong(null)} mask={{ closable: false }}
      footer={[
        <Button key="huy" onClick={() => xong(null)}>Hủy</Button>,
        <Button key="cho" onClick={() => xong({ cho: true })}>Gửi chờ duyệt</Button>,
        <Button key="ngay" type="primary" disabled={!mk} onClick={() => xong({ matKhau: mk })}>Duyệt ngay</Button>,
      ]}>
      <Flex vertical gap={12}>
        {ds.map((d) => <Text key={d}>{d}</Text>)}
        <label>
          Mật khẩu chủ gara
          <Input.Password value={mk} autoComplete="off" status={loi ? 'error' : ''} onChange={(e) => datMk(e.target.value)} onPressEnter={() => mk && xong({ matKhau: mk })} style={{ marginTop: 6 }} />
        </label>
        {loi && <Cau k="loi">{loi}</Cau>}
        <Text type="secondary">Chủ gara không có ở đây thì bấm Gửi chờ duyệt. Chủ gara duyệt sau trên máy hoặc điện thoại.</Text>
      </Flex>
    </Modal>
  );
}

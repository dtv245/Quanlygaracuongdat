import { dinhDangNgayNgan, dinhDangTien, LOAI_CHI, type LoaiChi } from '@garapro/core';
import { RobotOutlined, SendOutlined } from '@ant-design/icons';
import { Alert, Button, Drawer, Flex, Input, Spin, Tag, Typography } from 'antd';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { guiTho, LoiApi } from '../chung/api.ts';
import { useGui } from '../chung/gui.tsx';
import { Cau, Dong, KhoiKq } from '../chung/hienThi.tsx';
import { useNguonAi, useTinhTrangAi } from '../chung/oAi.tsx';
import { usePhien } from '../chung/phien.tsx';
import { duongDienPhieu } from '../man/thuChi/chung.tsx';

export type PhieuDien = { chieu: 'thu' | 'chi'; loaiChi: LoaiChi; soTien: number | null; quyId: number | null; quy: string | null; nhomId: number | null; nhom: string | null; nguoiNhan: string; lyDo: string; ngay: string; xemLai: string[]; thieu: string[] };
type TraLoi = { chu: string; nguon: { ten: string; duong: string }[]; phieu: PhieuDien | null; canhBao: string | null };
type Tin = { vai: 'nguoi'; chu: string } | ({ vai: 'tro_ly'; loi?: boolean } & TraLoi);

const NguCanhTroLy = createContext<{ hoi: (cau?: string) => void } | null>(null);
/** Mở trợ lý từ màn khác, kèm câu hỏi sẵn. */
export function useTroLy() {
  const t = useContext(NguCanhTroLy);
  if (!t) throw new Error('Thiếu TroLyProvider');
  return t;
}

const GOI_Y = ['Hôm nay thu được bao nhiêu?', 'Vật tư nào sắp hết?', 'Tháng này ai nghỉ nhiều nhất?', 'Tháng này còn những ai nợ tiền gara?'];

export function TroLyProvider({ children }: { children: ReactNode }) {
  const [mo, datMo] = useState(false);
  const [tin, datTin] = useState<Tin[]>([]);
  const [go, datGo] = useState('');
  const [dang, datDang] = useState(false);
  const tinh = useTinhTrangAi();
  const nguon = useNguonAi();
  const { laChu } = usePhien();
  const di = useNavigate();

  const gui = useCallback(async (cau: string) => {
    const chu = cau.trim();
    if (!chu || dang) return;
    const moi: Tin[] = [...tin, { vai: 'nguoi', chu }];
    datTin(moi);
    datGo('');
    datDang(true);
    try {
      // Câu báo lỗi của phần mềm không phải lời của AI, nên không gửi lại.
      const guiDi = moi.filter((t) => !(t.vai === 'tro_ly' && t.loi)).slice(-20).map((t) => ({ vai: t.vai, chu: t.chu.slice(0, 4000) }));
      const kq = await guiTho<TraLoi>('/ai/hoi', { tin: guiDi });
      datTin((cu) => [...cu, { vai: 'tro_ly', ...kq }]);
    } catch (e) {
      datTin((cu) => [...cu, { vai: 'tro_ly', loi: true, chu: e instanceof LoiApi ? e.message : 'Trợ lý chưa trả lời được. Thử lại.', nguon: [], phieu: null, canhBao: null }]);
    } finally {
      datDang(false);
    }
  }, [tin, dang]);
  const guiMoi = useRef(gui);
  useEffect(() => void (guiMoi.current = gui));
  const gt = useMemo(() => ({ hoi: (cau?: string) => { datMo(true); if (cau) void guiMoi.current(cau); } }), []);

  const tat = tinh === 'tat';
  const den = (duong: string) => { datMo(false); void di(duong); };
  return (
    <NguCanhTroLy.Provider value={gt}>
      {children}
      <Drawer open={mo} size={440} title={<Flex gap={8} align="center"><RobotOutlined style={{ color: '#1d39c4' }} />Trợ lý AI</Flex>} onClose={() => datMo(false)} extra={tin.length > 0 && <Button size="small" onClick={() => datTin([])}>Cuộc trò chuyện mới</Button>}
        footer={
          <Flex vertical gap={8}>
            {!tat && tin.length === 0 && <Flex gap={6} wrap>{GOI_Y.map((c) => <Button key={c} size="small" shape="round" onClick={() => void gui(c)}>{c}</Button>)}</Flex>}
            <Flex gap={8} align="flex-end">
              <Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} aria-label="Hỏi trợ lý" placeholder="Hỏi hoặc nhờ trợ lý ghi sổ" value={go} disabled={tat} maxLength={2000} onChange={(e) => datGo(e.target.value)} onPressEnter={(e) => { if (!e.shiftKey) { e.preventDefault(); void gui(go); } }} />
              <Button type="primary" icon={<SendOutlined aria-hidden />} aria-label="Gửi câu hỏi" disabled={tat || !go.trim()} loading={dang} onClick={() => void gui(go)} />
            </Flex>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>AI chỉ xem số và điền sẵn, không tự ghi sổ. {nguon === 'gemini' ? 'Câu hỏi và số liệu cần để trả lời được gửi tới Google Gemini.' : 'Câu hỏi được trả lời ngay trên máy chính, có thể mất vài phút.'}</Typography.Text>
          </Flex>
        }>
        <Flex vertical gap={16}>
          {tat && <Alert type="info" showIcon title="AI đang tắt" description="Mọi việc nhập tay vẫn làm bình thường. Chủ gara bật ở Cài đặt, mục Trợ lý AI." action={laChu && <Button size="small" onClick={() => den('/cai-dat/ai')}>Mở cài đặt</Button>} />}
          {!tat && !tin.length && <Typography.Text type="secondary">Hỏi về doanh thu, công nợ, kho, lương, chấm công. Hoặc nhờ điền phiếu, ví dụ: ghi chi 450 nghìn tiền mặt mua giấy ráp.</Typography.Text>}
          {/* oxlint-disable-next-line react/no-array-index-key -- tin nhắn chỉ thêm vào cuối, không đổi thứ tự */}
          {tin.map((t, i) => (t.vai === 'nguoi' ? <TinNguoi key={i} chu={t.chu} /> : <TinTroLy key={i} t={t} den={den} />))}
          {dang && <Flex gap={8} align="center"><Spin size="small" /><Typography.Text type="secondary">Đang tra sổ</Typography.Text></Flex>}
          {/* Đổi key theo số tin để mỗi tin mới lại cuộn xuống cuối. */}
          <div key={`${tin.length}-${dang}`} ref={(o) => o?.scrollIntoView({ block: 'end' })} />
        </Flex>
      </Drawer>
    </NguCanhTroLy.Provider>
  );
}

const TinNguoi = ({ chu }: { chu: string }) => <div style={{ alignSelf: 'flex-end', maxWidth: '85%', background: '#e6f4ff', borderRadius: '12px 12px 2px 12px', padding: '8px 14px', whiteSpace: 'pre-wrap' }}>{chu}</div>;

function TinTroLy({ t, den }: { t: Extract<Tin, { vai: 'tro_ly' }>; den: (duong: string) => void }) {
  return (
    <Flex vertical gap={8} align="flex-start" style={{ maxWidth: '95%' }}>
      {t.loi ? <Alert type="warning" showIcon title={t.chu} /> : <div style={{ background: '#f5f5f5', borderRadius: '12px 12px 12px 2px', padding: '8px 14px', whiteSpace: 'pre-wrap' }}>{t.chu.replace(/(\d) đ/g, '$1\u00a0đ')}</div>}
      {t.canhBao && <Cau k="canhBao">{t.canhBao}</Cau>}
      {t.phieu && <KhungPhieu p={t.phieu} den={den} />}
      {t.nguon.length > 0 && <Flex gap={6} wrap align="center"><Typography.Text type="secondary" style={{ fontSize: 13 }}>Nguồn:</Typography.Text>{t.nguon.map((n) => <Button key={n.duong} size="small" type="link" style={{ padding: 0 }} onClick={() => den(n.duong)}>màn {n.ten}</Button>)}</Flex>}
    </Flex>
  );
}

/** Phiếu AI điền sẵn. Chỉ khi người dùng bấm Ghi vào sổ thì mới ghi, và vẫn qua đủ các bước kiểm tra như nhập tay. */
function KhungPhieu({ p, den }: { p: PhieuDien; den: (duong: string) => void }) {
  const gui = useGui();
  const { homNay } = usePhien();
  const [so, datSo] = useState<string | null>(null);
  const [loi, datLoi] = useState<string | null>(null);
  const chi = p.chieu === 'chi';
  const tuGhi = !chi || p.loaiChi === 'chi_phi' || p.loaiChi === 'khac';
  const ghi = async () => {
    datLoi(null);
    const chung = { soTien: p.soTien, quyId: p.quyId, nhomId: p.nhomId, ngay: p.ngay, lyDo: p.lyDo, maGiaoDich: '', tepIds: [] };
    try {
      const kq = await gui<{ so: string }>(chi ? '/thu-chi/chi' : '/thu-chi/thu', chi ? { ...chung, loai: p.loaiChi, nguoiNhan: p.nguoiNhan, xeId: null, dong: null, dinhKy: null } : { ...chung, nguoiNop: p.nguoiNhan });
      if (kq) datSo(kq.so);
    } catch (e) {
      datLoi((e as Error).message);
    }
  };
  return (
    <div style={{ border: '1px solid #d9d9d9', borderRadius: 8, padding: '10px 14px', width: '100%', boxSizing: 'border-box' }}>
      <Dong a="Loại" b={chi ? (tuGhi ? 'Chi tiền' : LOAI_CHI[p.loaiChi]) : 'Thu tiền'} />
      <Dong a="Nguồn tiền" b={p.quy ?? 'Chưa rõ'} />
      {tuGhi && <Dong a="Nhóm" b={p.nhom ?? 'Chưa rõ'} />}
      <Dong a="Lý do" b={<span style={{ whiteSpace: 'normal' }}>{p.lyDo || 'Chưa rõ'}</span>} />
      {p.ngay !== homNay && <Dong a="Ngày" b={dinhDangNgayNgan(p.ngay)} />}
      <Dong a="Số tiền" b={p.soTien === null ? 'Chưa rõ' : dinhDangTien(p.soTien)} dam />
      {p.xemLai.includes('soTien') && <Cau k="canhBao">Số tiền này khác với chữ bạn viết. Xem lại trước khi ghi.</Cau>}
      {loi && <Cau>{loi}</Cau>}
      {so ? <KhoiKq>Đã ghi phiếu {so}</KhoiKq> : (
        <Flex gap={8} style={{ marginTop: 8 }} align="center" wrap>
          {tuGhi && <Button type="primary" disabled={p.thieu.length > 0} onClick={() => void ghi()}>Ghi vào sổ</Button>}
          <Button onClick={() => den(duongDienPhieu(p))}>{tuGhi ? 'Sửa' : 'Mở form này'}</Button>
          {tuGhi && p.thieu.length > 0 && <Tag color="gold" style={{ margin: 0 }}>Còn thiếu {p.thieu.join(', ')}</Tag>}
        </Flex>
      )}
    </div>
  );
}

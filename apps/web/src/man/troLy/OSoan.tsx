import { CAU_AI, CAU_TRO_LY, TEP_HOI_TOI_DA, TIN_CUOC_TOI_DA } from '@garapro/core';
import { CameraOutlined, CloseOutlined, FilePdfOutlined, LoadingOutlined, PaperClipOutlined, PictureOutlined, PlusOutlined, ReloadOutlined, SendOutlined, StopOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Button, Dropdown, Flex, Input, Progress, Select, Typography } from 'antd';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { useEffect, useRef, useState } from 'react';
import { khoaMoi, taiLenTheoDoi, type Tep } from '../../chung/api.ts';
import { Cau } from '../../chung/hienThi.tsx';
import { useNguonAi } from '../../chung/oAi.tsx';
import { duongTep } from '../../chung/TaiTep.tsx';
import { thuNho } from '../chup/khoAnh.ts';
import { useMayAnh } from '../chup/MayAnh.tsx';
import { CHE_DO, cheDo, VIEC_NHANH, type ViecNhanh } from './cheDo.tsx';
import { cauLoi, useCuoc } from './cuoc.tsx';

const NHAN = 'image/jpeg,image/png,image/webp,application/pdf';
const KIEU_ANH = ['image/jpeg', 'image/png', 'image/webp'];
const TOI_DA = 10 * 1024 * 1024;
const PDF = 'application/pdf';
type TepCho = { khoa: string; ten: string; co: number; kieu: string; phan: number; tep: Tep | null; loi: string | null; nd: File | null };

/** Chỉ nhận loại file mà máy chủ và AI đọc được. Không nhận thì nói luôn, không để tải lên rồi mới báo. */
export function loiTep(t: Pick<File, 'name' | 'type' | 'size'>): string | null {
  if (/\.docx?$/i.test(t.name)) return CAU_TRO_LY.tepWord;
  if (/\.(xlsx?|xlsm|csv)$/i.test(t.name)) return CAU_TRO_LY.tepExcel;
  if (!KIEU_ANH.includes(t.type) && t.type !== PDF && t.type !== 'image/heic' && t.type !== 'image/heif') return CAU_TRO_LY.loaiTep;
  return t.size > TOI_DA ? CAU_TRO_LY.tepLon : null;
}
const co = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Ô nhập câu hỏi. Giữ chữ và file ở trong nó, nên gõ phím không làm các tin nhắn vẽ lại. */
export function OSoan({ tat, viecNhanh }: { tat: boolean; viecNhanh: (v: ViecNhanh) => void }) {
  const { cuoc, dang, gui, dungLai, soan, layNhapDo, giuNhapDo, datCheDo, moi } = useCuoc();
  const nguon = useNguonAi();
  const [chu, datChu] = useState(() => layNhapDo().chu);
  const [tep, datTep] = useState<TepCho[]>(() => layNhapDo().tep.map((t) => ({ khoa: String(t.id), ten: t.ten, co: 0, kieu: t.kieu, phan: 100, tep: t, loi: null, nd: null })));
  const [loi, datLoi] = useState<string | null>(null);
  const [keo, datKeo] = useState(false);
  const chon = useRef<HTMLInputElement>(null);
  const o = useRef<TextAreaRef>(null);
  const ngat = useRef(new Map<string, AbortController>());
  useEffect(() => giuNhapDo({ chu, tep: tep.flatMap((t) => (t.tep ? [t.tep] : [])) }), [chu, tep, giuNhapDo]);
  const lanSoan = useRef(soan.lan);
  useEffect(() => {
    if (soan.lan === lanSoan.current) return;
    lanSoan.current = soan.lan;
    datChu(soan.chu);
    o.current?.focus({ cursor: 'end' });
  }, [soan]);

  const suaTep = (khoa: string, them: Partial<TepCho>) => datTep((cu) => cu.map((t) => (t.khoa === khoa ? { ...t, ...them } : t)));
  const tai = async (khoa: string, f: File) => {
    const dung = new AbortController();
    ngat.current.set(khoa, dung);
    suaTep(khoa, { loi: null, phan: 0 });
    try {
      // Ảnh gốc của điện thoại nặng và có khi là HEIC. Thu nhỏ trước cho nhanh, AI vẫn đọc rõ.
      const nd = f.type !== PDF && (f.size > 1_500_000 || !KIEU_ANH.includes(f.type)) ? await thuNho(f) : f;
      if (dung.signal.aborted) return;
      const t = await taiLenTheoDoi(nd, f.name, (phan) => suaTep(khoa, { phan }), dung.signal);
      if (t.kieu === 'image/heic') suaTep(khoa, { loi: CAU_AI.heic });
      else suaTep(khoa, { tep: t, phan: 100, kieu: t.kieu });
    } catch (e) {
      if (!dung.signal.aborted) suaTep(khoa, { loi: cauLoi(e) });
    } finally {
      ngat.current.delete(khoa);
    }
  };
  const them = (ds: File[]) => {
    datLoi(null);
    let dangCo = tep.map((t) => t.kieu);
    for (const f of ds) {
      const l = loiTep(f) ?? (dangCo.length >= TEP_HOI_TOI_DA ? CAU_TRO_LY.nhieuTep : dangCo.length && [f.type, ...dangCo].includes(PDF) ? CAU_TRO_LY.motPdf : null);
      if (l) { datLoi(l); continue; }
      const khoa = khoaMoi();
      dangCo = [...dangCo, f.type];
      datTep((cu) => [...cu, { khoa, ten: f.name, co: f.size, kieu: f.type, phan: 0, tep: null, loi: null, nd: f }]);
      void tai(khoa, f);
    }
  };
  const bo = (khoa: string) => { ngat.current.get(khoa)?.abort(); datLoi(null); datTep((cu) => cu.filter((t) => t.khoa !== khoa)); };
  const mayAnh = useMayAnh({ loai: 'anh_xe', xong: them, mayCuaMay: () => chon.current?.click(), coSan: () => chon.current?.click() });

  const day = cuoc.tin.length + 2 > TIN_CUOC_TOI_DA;
  const choTep = tep.some((t) => !t.tep);
  const duoc = !tat && !day && !dang && !choTep && Boolean(chu.trim() || tep.length);
  const goi = (hangMuc: boolean) => {
    if (!duoc || !gui(chu, { tep: tep.flatMap((t) => (t.tep ? [t.tep] : [])), ...(hangMuc ? { hangMuc: true } : {}) })) return;
    datChu('');
    datTep([]);
    datLoi(null);
  };
  const laBaoGia = cuoc.cheDo === 'bao_gia';
  return (
    <div className="tl-soan">
      <div className={`tl-o-soan${keo ? ' keo' : ''}`} onDragOver={(e) => { if (!tat && e.dataTransfer.types.includes('Files')) { e.preventDefault(); datKeo(true); } }} onDragLeave={() => datKeo(false)} onDrop={(e) => { e.preventDefault(); datKeo(false); if (!tat) them([...e.dataTransfer.files]); }}>
        {tep.length > 0 && (
          <Flex gap={8} wrap style={{ padding: '10px 12px 0' }}>
            {tep.map((t) => (
              <div key={t.khoa} className={`tl-tep${t.loi ? ' loi' : ''}`}>
                {t.tep?.kieu.startsWith('image/') ? <img src={duongTep(t.tep.id)} alt="" /> : <span className="tl-hinh">{t.kieu === PDF ? <FilePdfOutlined aria-hidden /> : <PictureOutlined aria-hidden />}</span>}
                <Flex vertical style={{ minWidth: 0, flex: 1 }}>
                  <Typography.Text ellipsis style={{ fontSize: 13 }}>{t.ten}</Typography.Text>
                  {t.loi ? <Typography.Text type="danger" style={{ fontSize: 12 }}>{t.loi}</Typography.Text>
                    : t.tep ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>{t.co ? `${co(t.co)}, đã tải lên` : 'Đã tải lên'}</Typography.Text>
                      : <Progress percent={t.phan} size="small" showInfo={false} aria-label={`Đang tải ${t.ten}`} style={{ margin: 0, lineHeight: '18px' }} />}
                </Flex>
                {t.loi && t.nd && <Button type="text" size="small" icon={<ReloadOutlined aria-hidden />} aria-label={`Tải lại ${t.ten}`} onClick={() => void tai(t.khoa, t.nd as File)} />}
                <Button type="text" size="small" icon={<CloseOutlined aria-hidden />} aria-label={`Bỏ ${t.ten}`} onClick={() => bo(t.khoa)} />
              </div>
            ))}
          </Flex>
        )}
        <Input.TextArea ref={o} variant="borderless" autoSize={{ minRows: 1, maxRows: 6 }} aria-label="Hỏi trợ lý" placeholder={cheDo(cuoc.cheDo).cho} value={chu} disabled={tat || day} maxLength={2000} enterKeyHint="send"
          onChange={(e) => datChu(e.target.value)}
          onPaste={(e) => { const ds = [...e.clipboardData.files]; if (ds.length) { e.preventDefault(); them(ds); } }}
          // Đang gõ dấu tiếng Việt mà bấm Enter là để chốt chữ, chưa phải gửi.
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); goi(false); } }} />
        <Flex gap={4} align="center" justify="space-between" style={{ padding: '4px 8px 8px' }}>
          <Flex gap={4} align="center" style={{ minWidth: 0 }}>
            <Dropdown trigger={['click']} disabled={tat || day} menu={{ items: [{ key: 'tep', icon: <PaperClipOutlined aria-hidden />, label: 'Ảnh hoặc PDF' }, { key: 'chup', icon: <CameraOutlined aria-hidden />, label: 'Chụp ảnh' }], onClick: ({ key }) => (key === 'tep' ? chon.current?.click() : mayAnh.mo()) }}>
              <Button type="text" shape="circle" icon={<PlusOutlined aria-hidden />} aria-label="Thêm ảnh hoặc file" />
            </Dropdown>
            <Dropdown trigger={['click']} disabled={tat || day || Boolean(dang)} menu={{ items: VIEC_NHANH.map((v) => ({ key: v.ten, icon: v.hinh, label: v.ten })), onClick: ({ key }) => { const v = VIEC_NHANH.find((x) => x.ten === key); if (v) viecNhanh(v); } }}>
              <Button type="text" shape="circle" icon={<ThunderboltOutlined aria-hidden />} aria-label="Việc nhanh" />
            </Dropdown>
            <Select variant="borderless" size="small" aria-label="Chế độ trợ lý" value={cuoc.cheDo} onChange={datCheDo} popupMatchSelectWidth={210} style={{ minWidth: 0, maxWidth: 190 }} options={CHE_DO.map((c) => ({ value: c.ma, label: <Flex gap={8}>{c.hinh}{c.ten}</Flex> }))} />
          </Flex>
          <Flex gap={8} align="center" style={{ flex: 'none' }}>
            {laBaoGia && !dang && <Button disabled={!duoc} onClick={() => goi(true)}>Gợi ý hạng mục</Button>}
            {dang ? <Button danger shape="circle" icon={<StopOutlined aria-hidden />} aria-label="Dừng trả lời" onClick={dungLai} />
              : <Button type="primary" shape="circle" icon={choTep && !tep.some((t) => t.loi) ? <LoadingOutlined aria-hidden /> : <SendOutlined aria-hidden />} aria-label="Gửi câu hỏi" disabled={!duoc} onClick={() => goi(false)} />}
          </Flex>
        </Flex>
        <input ref={chon} type="file" hidden multiple accept={NHAN} aria-label="Ảnh hoặc PDF gửi kèm" onChange={(e) => { const ds = [...(e.target.files ?? [])]; e.target.value = ''; them(ds); }} />
        {mayAnh.khung}
      </div>
      {loi && <Cau>{loi}</Cau>}
      {day && <Flex gap={8} align="center" wrap><Cau k="canhBao">{CAU_TRO_LY.cuocDai}</Cau><Button size="small" onClick={moi}>Cuộc trò chuyện mới</Button></Flex>}
      {dang && dang.khoa !== cuoc.khoa && <Cau k="canhBao">AI đang trả lời câu ở cuộc trước. Chờ xong, hoặc bấm nút dừng, rồi hỏi câu mới.</Cau>}
      <Typography.Text type="secondary" className="tl-nhac">AI chỉ xem số và điền sẵn, không tự ghi sổ. {nguon === 'gemini' ? 'Câu hỏi, file gửi kèm và số liệu cần để trả lời được gửi tới Google Gemini.' : 'Câu hỏi được trả lời ngay trên máy chính, có thể mất vài phút.'}</Typography.Text>
    </div>
  );
}

import { type AnhXam, batDauChup, buocChup, CACH_CHUP, CACH_DAU, type CachChup, CAU_CHUP, doiTrang, doiXam, type LoaiChup, type NguonKhung, xetKhung } from '@garapro/core';
import { Button, Flex, Segmented, Typography } from 'antd';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const TEN: Record<LoaiChup, string> = { hoa_don: 'Chụp hóa đơn', bien_so: 'Chụp biển số', anh_xe: 'Chụp ảnh xe' };
/** Khung ngắm: rộng bao nhiêu phần màn hình, và ngang bằng mấy lần cao. */
const NGAM: Record<LoaiChup, { rong: string; ti: number }> = { hoa_don: { rong: '80%', ti: 226 / 318 }, bien_so: { rong: '80%', ti: 250 / 130 }, anh_xe: { rong: '88%', ti: 250 / 210 } };
const CANH_DO = 640;
const NHIP = 125;

const oNho = (loai: LoaiChup) => `garapro.cach-chup.${loai}`;
/** Mỗi điện thoại nhớ cách chụp chọn lần trước, riêng cho từng loại ảnh. */
function docCach(loai: LoaiChup): CachChup {
  try {
    const c = localStorage.getItem(oNho(loai));
    if (c && c in CACH_CHUP) return c as CachChup;
  } catch { /* Trình duyệt ở chế độ riêng tư có thể không cho đọc. */ }
  return CACH_DAU[loai];
}

/** Đã bị từ chối thì những lần sau mở thẳng máy ảnh của điện thoại, không hỏi lại. */
let biTuChoi = false;
/** Trang này mở được camera không. Trang ở cổng thường (HTTP) thì trình duyệt không cho. */
async function coCamera(): Promise<boolean> {
  const may = window.isSecureContext ? navigator.mediaDevices : undefined;
  if (!may?.getUserMedia) return false;
  return may.enumerateDevices().then((ds) => ds.some((d) => d.kind === 'videoinput'), () => false);
}

type Chup = { loai: LoaiChup; xong: (anh: File[]) => void; /** Mở máy ảnh của điện thoại, hoặc chọn file khi là máy tính. */ mayCuaMay: () => void; /** Chọn ảnh đã có trong máy. */ coSan: () => void; /** Biển số: chụp xong không đóng khung, chuyển sang xe khác thì chụp tiếp. */ lienTuc?: boolean; /** Kết quả của các ảnh vừa chụp, hiện ngay trong khung. */ ke?: ReactNode };
/** Nút chụp nào cũng dùng chung chỗ này: mở được camera trong trang thì mở khung camera, không thì chụp theo cách cũ. */
export function useMayAnh(c: Chup): { mo: () => void; khung: ReactNode } {
  const [dangMo, datMo] = useState(false);
  // Hỏi trước từ lúc hiện nút. Trình duyệt chỉ cho mở ô chọn file ngay sau cú bấm, chờ lâu là bị chặn.
  const co = useRef<Promise<boolean>>(null);
  useEffect(() => {
    const xem = () => void (co.current = coCamera());
    xem();
    navigator.mediaDevices?.addEventListener?.('devicechange', xem);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', xem);
  }, []);
  return { mo: () => void (co.current ?? coCamera()).then((duoc) => (duoc && !biTuChoi ? datMo(true) : c.mayCuaMay())), khung: dangMo && <MayAnh {...c} dong={() => datMo(false)} /> };
}

/** Phần khung hình đang hiện trên màn, theo tọa độ của camera. Hai bên bị màn hình che thì không dò và không chụp. */
function phanThay(v: HTMLVideoElement) {
  const ti = Math.max(v.clientWidth / v.videoWidth, v.clientHeight / v.videoHeight);
  const [rong, cao] = [Math.min(v.videoWidth, Math.round(v.clientWidth / ti)), Math.min(v.videoHeight, Math.round(v.clientHeight / ti))];
  return { x: Math.round((v.videoWidth - rong) / 2), y: Math.round((v.videoHeight - cao) / 2), rong, cao };
}
const taoVe = () => document.createElement('canvas').getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
/** Chép một phần khung hình ra điểm ảnh. */
function chep(v: HTMLVideoElement, c: CanvasRenderingContext2D, [x, y, r, h]: [number, number, number, number], rong: number, cao: number) {
  if (c.canvas.width !== rong || c.canvas.height !== cao) Object.assign(c.canvas, { width: rong, height: cao });
  c.drawImage(v, x, y, r, h, 0, 0, rong, cao);
  return c.getImageData(0, 0, rong, cao).data;
}
function layNguon(v: HTMLVideoElement, veNho: CanvasRenderingContext2D, veManh: CanvasRenderingContext2D): NguonKhung {
  const p = phanThay(v);
  const ti = Math.min(1, CANH_DO / Math.max(p.rong, p.cao));
  const [rong, cao] = [Math.round(p.rong * ti), Math.round(p.cao * ti)];
  const mau = chep(v, veNho, [p.x, p.y, p.rong, p.cao], rong, cao);
  return { xam: doiXam(mau, rong, cao), trang: doiTrang(mau, rong, cao), tiLe: 1 / ti, manh: (x, y, r, h) => doiXam(chep(v, veManh, [p.x + x, p.y + y, r, h], r, h), r, h) };
}
async function chupKhung(v: HTMLVideoElement, ten: string): Promise<File | null> {
  const p = phanThay(v);
  const c = document.createElement('canvas');
  Object.assign(c, { width: p.rong, height: p.cao });
  c.getContext('2d')?.drawImage(v, p.x, p.y, p.rong, p.cao, 0, 0, p.rong, p.cao);
  const nd = await new Promise<Blob | null>((x) => c.toBlob(x, 'image/jpeg', 0.92));
  return nd && new File([nd], ten, { type: 'image/jpeg' });
}

type Thay = { dat: boolean; mo: boolean; nhac: boolean };
const CHUA: Thay = { dat: false, mo: false, nhac: false };

/**
 * Khung camera dùng chung. Việc dò chạy ngay trên máy đang cầm, không gửi khung hình nào đi đâu. Chỉ ảnh đã chụp mới đưa ra ngoài.
 * Hóa đơn thì xem lại rồi mới dùng. Biển số thì đóng khung luôn để điền vào ô, quét cả bãi thì để khung mở chụp tiếp xe sau. Ảnh xe thì chụp được nhiều tấm rồi bấm Xong.
 */
function MayAnh({ loai, xong, mayCuaMay, coSan, dong, lienTuc = false, ke }: Chup & { dong: () => void }) {
  const hop = useRef<HTMLDialogElement>(null);
  const phim = useRef<HTMLVideoElement>(null);
  const [cach, datCach] = useState(() => docCach(loai));
  const [thay, datThay] = useState(CHUA);
  const [hong, datHong] = useState(false);
  const [san, datSan] = useState(false);
  const [cho, datCho] = useState<{ tep: File; url: string } | null>(null);
  const [daCo, datDaCo] = useState<File[]>([]);
  const tt = useRef<{ t: ReturnType<typeof batDauChup>; truoc: AnhXam | null; daChup: AnhXam | null }>({ t: batDauChup(0), truoc: null, daChup: null });
  const dangChup = useRef(false);
  const [soQuet, datSoQuet] = useState(0);
  const [choDi, datChoDi] = useState(false);

  useEffect(() => {
    const truoc = document.activeElement;
    if (!hop.current?.open) hop.current?.showModal();
    return () => { if (truoc instanceof HTMLElement) truoc.focus(); };
  }, []);
  useEffect(() => {
    let luong: MediaStream | undefined;
    let bo = false;
    const tat = () => luong?.getTracks().forEach((t) => t.stop());
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1440 } } }).then(async (l) => {
      luong = l;
      const v = phim.current;
      if (bo || !v) return tat();
      v.srcObject = l;
      await v.play();
      tt.current.t = batDauChup(performance.now());
      datSan(true);
    }).catch((e: Error) => {
      if (bo) return;
      if (e.name === 'NotAllowedError') biTuChoi = true;
      datHong(true);
    });
    return () => { bo = true; tat(); };
  }, []);
  useEffect(() => () => { if (cho) URL.revokeObjectURL(cho.url); }, [cho]);

  const chup = useCallback(async () => {
    const v = phim.current;
    if (!v?.videoWidth || dangChup.current) return;
    dangChup.current = true;
    const tep = await chupKhung(v, `${loai.replaceAll('_', '-')}.jpg`);
    dangChup.current = false;
    if (!tep) return;
    tt.current.t = { ...batDauChup(performance.now()), daChup: true };
    tt.current.daChup = tt.current.truoc;
    datThay(CHUA);
    if (loai === 'hoa_don') datCho({ tep, url: URL.createObjectURL(tep) });
    else if (loai === 'anh_xe') datDaCo((ds) => [...ds, tep]);
    else {
      xong([tep]);
      if (!lienTuc) return dong();
      datSoQuet((n) => n + 1);
      datChoDi(true);
      navigator.vibrate?.(80);
    }
  }, [loai, xong, dong, lienTuc]);
  const chupMoi = useRef(chup);
  useEffect(() => void (chupMoi.current = chup));

  // Dò từng khung hình. Để Thủ công, đang xem lại ảnh hoặc trang bị che thì nghỉ cho đỡ tốn pin.
  const dangDo = san && cach === 'tu_dong' && !cho;
  useEffect(() => {
    if (!dangDo) return;
    const [veNho, veManh] = [taoVe(), taoVe()];
    let hen: ReturnType<typeof setTimeout>;
    const xem = () => {
      const luc = performance.now();
      const v = phim.current;
      if (v && v.readyState >= 2 && v.clientWidth && !document.hidden && !dangChup.current) {
        const s = tt.current;
        const k = xetKhung(loai, layNguon(v, veNho, veManh), s.truoc, s.daChup);
        const b = buocChup(s.t, k, luc, loai, 'tu_dong', lienTuc || loai === 'anh_xe');
        Object.assign(s, { t: b.t, truoc: k.nho });
        const moi = { dat: b.dat, mo: k.thay && !k.ro, nhac: b.nhac && (!lienTuc || !soQuet || k.thay) };
        datChoDi(b.t.daChup);
        datThay((c) => (c.dat === moi.dat && c.mo === moi.mo && c.nhac === moi.nhac ? c : moi));
        if (b.chup) void chupMoi.current();
      }
      hen = setTimeout(xem, Math.max(30, NHIP - (performance.now() - luc)));
    };
    xem();
    return () => clearTimeout(hen);
  }, [dangDo, loai, lienTuc, soQuet]);

  const batDauLai = () => { Object.assign(tt.current, { t: batDauChup(performance.now()), truoc: null, daChup: null }); datThay(CHUA); };
  const doiCach = (c: CachChup) => {
    datCach(c);
    batDauLai();
    try { localStorage.setItem(oNho(loai), c); } catch { /* Không cất được thì lần sau chọn lại. */ }
  };
  // Đóng kiểu nào cũng giữ các ảnh xe đã chụp, người dùng xem lại và bỏ tấm thừa ở form.
  const ra = () => { dong(); if (daCo.length) xong(daCo); };
  const [cau, kieu] = hong ? [CAU_CHUP.khongMo, 'nhac']
    : cach === 'thu_cong' ? [daCo.length + soQuet ? CAU_CHUP.daChup(daCo.length + soQuet) : CAU_CHUP.tay, '']
      : lienTuc && choDi ? [CAU_CHUP.keTiep, 'dat']
      : thay.nhac ? [CAU_CHUP.nhac, 'nhac']
        : thay.dat && !(loai === 'anh_xe' && daCo.length) ? [CAU_CHUP[loai].dat, 'dat']
          : daCo.length ? [CAU_CHUP.daChup(daCo.length), ''] : thay.mo ? [CAU_CHUP.mo, ''] : [CAU_CHUP[loai].tim, ''];
  const mauGoc = kieu === 'dat' ? '#73d13d' : '#fff';
  return createPortal(
    <dialog ref={hop} className="may-anh" aria-label={TEN[loai]} onCancel={(e) => { e.preventDefault(); ra(); }} /* Phím Esc chỉ đóng khung camera, không đóng luôn popup ở dưới. */ onKeyDown={(e) => e.stopPropagation()}>
      <div className="may-anh-hinh">
        <video ref={phim} playsInline muted autoPlay aria-hidden />
        {cho ? <img src={cho.url} alt="Ảnh vừa chụp" /> : (
          <>
            {!hong && <div className="may-anh-ngam" style={{ width: NGAM[loai].rong, aspectRatio: NGAM[loai].ti, color: mauGoc }}><i /><i /><i /><i /></div>}
            <div role="status" className={`may-anh-cau ${kieu}`}>{cau}</div>
          </>
        )}
      </div>
      <div className="may-anh-nut">
        {cho ? (
          <Flex vertical gap={12}>
            <Typography.Text style={{ textAlign: 'center' }}>Xem lại, thấy rõ chữ thì dùng ảnh này.</Typography.Text>
            <Flex gap={12}>
              <Button size="large" block style={{ height: 52 }} onClick={() => { datCho(null); batDauLai(); }}>Chụp lại</Button>
              <Button size="large" block type="primary" style={{ height: 52 }} onClick={() => { dong(); xong([cho.tep]); }}>Dùng ảnh này</Button>
            </Flex>
          </Flex>
        ) : hong ? (
          <Flex vertical gap={12}>
            <Button size="large" block type="primary" style={{ height: 52 }} onClick={() => { dong(); mayCuaMay(); }}>Mở máy ảnh của điện thoại</Button>
            <Button size="large" block style={{ height: 52 }} onClick={ra}>Đóng</Button>
          </Flex>
        ) : (
          <Flex vertical gap={16}>
            {ke}
            <Segmented<CachChup> block size="large" aria-label="Cách chụp" value={cach} onChange={doiCach} options={Object.entries(CACH_CHUP).map(([value, label]) => ({ value: value as CachChup, label }))} />
            <Flex justify="space-between" align="center">
              <Button type="link" size="large" className="may-anh-ben" onClick={() => { ra(); coSan(); }}>Ảnh có sẵn</Button>
              <button type="button" className={`may-anh-bam ${kieu === 'dat' ? 'dat' : ''} ${cach}`} aria-label="Chụp" disabled={!san} onClick={() => void chup()}><i /></button>
              <Button type="link" size="large" className="may-anh-ben" onClick={ra}>{daCo.length || lienTuc ? 'Xong' : 'Đóng'}</Button>
            </Flex>
          </Flex>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

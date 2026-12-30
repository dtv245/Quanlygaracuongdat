import { CloseOutlined, RobotOutlined } from '@ant-design/icons';
import { type LoaiNguCanh, type NguCanhGui } from '@garapro/core';
import { Alert, Button, Flex, Skeleton, Typography } from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cau } from '../../chung/hienThi.tsx';
import { useNguonAi, useTinhTrangAi } from '../../chung/oAi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { VIEC_NHANH, type ViecNhanh } from './cheDo.tsx';
import { useCuoc } from './cuoc.tsx';
import { HopChonNguCanh, NutGoiY } from './NguCanh.tsx';
import { OSoan } from './OSoan.tsx';
import { DangTraLoi, TinHoi, TinTra } from './TinNhan.tsx';

const CAU_MAU = ['Hôm nay thu được bao nhiêu?', 'Những xe nào đang ở trong gara?', 'Tháng này ai nghỉ nhiều nhất?', 'Hôm nay có việc gì cần làm?'];

function ChaoMung({ gon, viec, hoi }: { gon: boolean; viec: (v: ViecNhanh) => void; hoi: (cau: string) => void }) {
  return (
    <Flex vertical align="center" gap={gon ? 14 : 20} className="tl-chao">
      <span className="tl-avatar to"><RobotOutlined aria-hidden /></span>
      <div style={{ textAlign: 'center' }}>
        <Typography.Title level={gon ? 4 : 3} style={{ margin: 0 }}>Xin chào! Tôi là GaraPro AI.</Typography.Title>
        <Typography.Text type="secondary">Tôi có thể hỗ trợ bạn quản lý gara, tra cứu số liệu và xử lý các công việc hằng ngày.</Typography.Text>
      </div>
      <div className="tl-viec-nhanh">{VIEC_NHANH.map((v) => <button key={v.ten} type="button" onClick={() => viec(v)}><span className="tl-hinh">{v.hinh}</span><span><b>{v.ten}</b><small>{v.phu}</small></span></button>)}</div>
      <Flex gap={8} wrap justify="center">{CAU_MAU.map((c) => <Button key={c} size="small" shape="round" onClick={() => hoi(c)}>{c}</Button>)}</Flex>
    </Flex>
  );
}

/** Khu hội thoại và ô nhập, dùng chung cho màn đầy đủ và ngăn kéo mở nhanh. */
export function KhungChat({ gon = false, den, goiY }: { gon?: boolean; den: (duong: string, state?: unknown) => void; goiY: NguCanhGui | null }) {
  const { cuoc, dang, dangMo, loiLuu, gui, hoiLai, danhGia, daMoPhieu, soanLai, luuLai, datNguCanh, datCheDo } = useCuoc();
  const { laChu } = usePhien();
  const tat = useTinhTrangAi() === 'tat';
  const nguon = useNguonAi();
  const [chon, datChon] = useState<{ loai: LoaiNguCanh; roi: string } | null>(null);
  const cuon = useRef<HTMLDivElement>(null);
  const viec = useMemo(() => ({ den, hoiLai, danhGia, daMoPhieu, soanLai }), [den, hoiLai, danhGia, daMoPhieu, soanLai]);
  const viecNhanh = useCallback((v: ViecNhanh) => {
    if ('hoi' in v) return void gui(v.hoi, v.cheDo ? { cheDo: v.cheDo } : {});
    if ('chon' in v) return datChon({ loai: v.chon, roi: v.roi });
    if (v.cheDo) datCheDo(v.cheDo);
    soanLai(v.soan);
  }, [gui, datCheDo, soanLai]);

  // Câu mới thì đưa câu hỏi lên đầu khung, để đọc câu trả lời dài từ trên xuống. Mở cuộc cũ thì xuống cuối.
  const soTin = cuoc.tin.length;
  const truoc = useRef({ khoa: '', soTin: 0 });
  useEffect(() => {
    const k = cuon.current;
    if (!k) return;
    const cungCuoc = truoc.current.khoa === cuoc.khoa;
    truoc.current = { khoa: cuoc.khoa, soTin };
    const hoiCuoi = [...k.querySelectorAll<HTMLElement>('.tl-hoi')].at(-1);
    k.scrollTop = cungCuoc && hoiCuoi ? hoiCuoi.offsetTop - 16 : k.scrollHeight;
  }, [cuoc.khoa, soTin]);

  const cuoiCung = cuoc.tin.at(-1);
  const cho = dang?.khoa === cuoc.khoa;
  return (
    <div className={`tl-khung${gon ? ' gon' : ''}`}>
      <div ref={cuon} className="tl-cuon" role="log" aria-label="Hội thoại với trợ lý" aria-live="polite">
        <div className="tl-giua">
          {tat && <Alert type="info" showIcon title="AI đang tắt" description="Mọi việc nhập tay vẫn làm bình thường. Chủ gara bật ở Cài đặt, mục Trợ lý AI." action={laChu && <Button size="small" onClick={() => den('/cai-dat/ai')}>Mở cài đặt</Button>} />}
          {dangMo && <Skeleton active avatar paragraph={{ rows: 4 }} />}
          {!tat && !dangMo && !soTin && <ChaoMung gon={gon} viec={viecNhanh} hoi={(c) => void gui(c)} />}
          {!dangMo && cuoc.tin.map((t, i) => {
            const cau = cuoc.tin[i - 1];
            return t.vai === 'nguoi' ? <TinHoi key={`${t.luc}n`} t={t} /> : <TinTra key={`${t.luc}t`} t={t} cau={cau?.vai === 'nguoi' ? cau.chu : ''} cuoi={i === soTin - 1} ban={Boolean(dang)} viec={viec} />;
          })}
          {cho && dang && <DangTraLoi d={dang} nguon={nguon} />}
          {!cho && !dangMo && cuoiCung?.vai === 'nguoi' && <Alert type="info" showIcon title="Câu này chưa có câu trả lời." action={<Button size="small" disabled={Boolean(dang) || tat} onClick={hoiLai}>Hỏi lại</Button>} />}
          {loiLuu && <Flex gap={8} align="center" wrap><Cau k="canhBao">Chưa lưu được cuộc trò chuyện này. Chữ vẫn còn trên màn hình.</Cau><Button size="small" onClick={luuLai}>Lưu lại</Button></Flex>}
        </div>
      </div>
      <div className="tl-duoi">
        <div className="tl-giua">
          {(cuoc.nguCanh || goiY) && (
            <Flex gap={8} wrap align="center" className="tl-kem">
              {cuoc.nguCanh && <span className="tl-nhan"><Typography.Text ellipsis>Đang hỏi về {cuoc.nguCanh.ten}</Typography.Text><Button type="text" size="small" icon={<CloseOutlined aria-hidden />} aria-label="Bỏ phần đang hỏi về" onClick={() => datNguCanh(null)} /></span>}
              {goiY && (goiY.loai !== cuoc.nguCanh?.loai || goiY.id !== cuoc.nguCanh.id) && <NutGoiY g={goiY} />}
            </Flex>
          )}
          <OSoan tat={tat} viecNhanh={viecNhanh} />
        </div>
      </div>
      {chon && <HopChonNguCanh loai={chon.loai} dong={() => datChon(null)} chon={(n) => { datNguCanh(n); gui(chon.roi, { nguCanh: n }); }} />}
    </div>
  );
}

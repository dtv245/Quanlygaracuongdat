import { dinhDangTien, vachBieuDo } from '@garapro/core';
import { Typography } from 'antd';
import { type CSSProperties, useState } from 'react';

export type CotBieuDo = { ma: string; nhan: string; /** Chữ đầy đủ khi đưa chuột vào, ví dụ "Thứ Năm, 31/12". */ day: string; gia: number };
const trieu = (n: number) => String(n / 1e6).replace('.', ',');

/** Biểu đồ cột một dãy số, đơn vị triệu đồng. Cột đang xem đậm hơn, bấm vào cột để mở ngày hoặc tháng đó. */
export function BieuDoCot({ ten, cot, dangXem, bam, cao = 190 }: { ten: string; cot: CotBieuDo[]; dangXem?: string | undefined; bam: (ma: string) => void; cao?: number }) {
  const [tro, datTro] = useState<string | null>(null);
  const vach = vachBieuDo(Math.max(0, ...cot.map((c) => c.gia)));
  const dinh = vach.at(-1) ?? 1;
  const cachNhan = cot.length > 14 ? 5 : cot.length > 7 ? 2 : 1;
  return (
    <div role="group" aria-label={ten} className="bieu-do" style={{ '--cao': `${cao}px` } as CSSProperties}>
      <div className="khung-ve">
        {vach.map((v) => <div key={v} className="vach" style={{ bottom: `${(v / dinh) * 100}%` }}><span>{dinh < 1e6 ? '' : trieu(v)}</span></div>)}
        <div className="cac-cot">
          {cot.map((c, i) => (
            <button key={c.ma} type="button" className={c.ma === dangXem ? 'cot dang-xem' : 'cot'} aria-label={`${c.day}: ${dinhDangTien(c.gia)}`} onClick={() => bam(c.ma)} onMouseEnter={() => datTro(c.ma)} onMouseLeave={() => datTro(null)} onFocus={() => datTro(c.ma)} onBlur={() => datTro(null)}>
              <span className="than" style={{ height: `${Math.max(0, (c.gia / dinh) * 100)}%` }} />
              {tro === c.ma && <span className={`chu-noi ${i < cot.length / 2 ? 'ben-trai' : 'ben-phai'}`}><span>{c.day}</span><b>{dinhDangTien(c.gia)}</b></span>}
            </button>
          ))}
        </div>
      </div>
      <div className="nhan-cot" aria-hidden>{cot.map((c, i) => <span key={c.ma} className={[c.ma === dangXem && 'dang-xem', i % cachNhan !== 0 && 'an-khi-hep'].filter(Boolean).join(' ')}>{c.nhan}</span>)}</div>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>Đơn vị: triệu đồng</Typography.Text>
    </div>
  );
}

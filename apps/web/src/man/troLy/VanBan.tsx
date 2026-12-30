import { type DoanChu, tachVanBan } from '@garapro/core';
import { memo } from 'react';

/** Số tiền không bị tách khỏi chữ đ khi xuống dòng. */
export const lienTien = (s: string) => s.replace(/(\d) đ(?!\p{L})/gu, '$1\u00a0đ');
/* oxlint-disable react/no-array-index-key -- chữ của một câu trả lời không đổi sau khi hiện */
const Doan = ({ d }: { d: DoanChu[] }) => <>{d.map((x, i) => (x.kieu === 'dam' ? <strong key={i}>{lienTien(x.chu)}</strong> : x.kieu === 'ma' ? <code key={i}>{x.chu}</code> : <span key={i}>{lienTien(x.chu)}</span>))}</>;

/** Chữ AI viết. Vẽ từng phần tử chứ không chèn HTML, nên AI viết mã hay đường dẫn cũng chỉ hiện thành chữ. */
export const VanBan = memo(({ chu }: { chu: string }) => (
  <div className="tl-chu">
    {tachVanBan(chu).map((k, i) => {
      if (k.loai === 'tieu_de') return <h4 key={i}><Doan d={k.chu} /></h4>;
      if (k.loai === 'doan') return <p key={i}><Doan d={k.chu} /></p>;
      if (k.loai === 'ma') return <pre key={i}>{k.chu}</pre>;
      if (k.loai === 'ds') {
        const muc = k.muc.map((m, j) => <li key={j}><Doan d={m} /></li>);
        return k.so ? <ol key={i}>{muc}</ol> : <ul key={i}>{muc}</ul>;
      }
      return (
        <div key={i} className="tl-cuon-ngang">
          <table><thead><tr>{k.dau.map((o, j) => <th key={j}><Doan d={o} /></th>)}</tr></thead><tbody>{k.dong.map((d, j) => <tr key={j}>{d.map((o, n) => <td key={n}><Doan d={o} /></td>)}</tr>)}</tbody></table>
        </div>
      );
    })}
  </div>
));
VanBan.displayName = 'VanBan';

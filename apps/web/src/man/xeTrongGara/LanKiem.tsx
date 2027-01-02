import { dinhDangHen, dinhDangLuc, gioCua, KHOA_XE } from '@garapro/core';
import { PrinterOutlined } from '@ant-design/icons';
import { Button, Empty, Flex, Tag, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { useNavigate } from 'react-router';
import { useGui } from '../../chung/gui.tsx';
import { Bang, MAU } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { type LanKiem, OXe, useLanKiem, type ViecLech } from './chung.tsx';
import { ChoXeRa, FormRaTam, FormSuaHen, useXeDaVe } from './ChoXeRa.tsx';

const { Text } = Typography;
const TEN = { khong_thay: 'Có trong sổ, không thấy ngoài bãi', xe_la: 'Có ngoài bãi, chưa có trong sổ', tre_hen: 'Ra tạm quá giờ hẹn về' } as const;
export const TheKetQua = ({ k }: { k: { lech: number } }) => <Tag color={k.lech ? 'orange' : 'green'} style={{ margin: 0 }}>{k.lech ? `Lệch ${k.lech} xe` : 'Khớp'}</Tag>;

/** Chỗ lệch của lần kiểm gần nhất, xử lý ngay tại đây. Dưới là các lần kiểm trước. */
export function CacLanKiem() {
  const { data } = useLanKiem();
  const { homNay } = usePhien();
  const di = useNavigate();
  const gui = useGui();
  const daVe = useXeDaVe();
  const [mo, datMo] = useState<{ viec: 'cho-ra' | 'ra-tam' | 'sua-hen'; v: ViecLech } | null>(null);
  if (!data) return null;
  const [dau, ...truoc] = data;
  if (!dau) return <Empty description="Chưa kiểm xe lần nào"><Button type="primary" onClick={() => void di('/xe-trong-gara/kiem-xe')}>Kiểm xe</Button></Empty>;
  const xuLy = (v: ViecLech, cach: 'da_thay' | 'bo_qua') => void gui('/xe-trong-gara/xu-ly', { dongId: v.dongId, cach });
  const nut = (v: ViecLech): ReactNode => {
    if (v.loai === 'khong_thay') return <><Button type="primary" onClick={() => datMo({ viec: 'cho-ra', v })}>Khách đã lấy xe</Button><Button onClick={() => datMo({ viec: 'ra-tam', v })}>Xe ra tạm</Button><Button onClick={() => xuLy(v, 'da_thay')}>Đã tìm thấy</Button></>;
    if (v.loai === 'xe_la') return <><Button type="primary" onClick={() => void di(`/tiep-nhan/nhan?bien=${encodeURIComponent(v.bienSo)}&ve=lan-kiem`)}>Nhận xe</Button><Button onClick={() => xuLy(v, 'bo_qua')}>Bỏ qua</Button></>;
    return <><Button type="primary" onClick={() => v.tiepNhanId && void daVe({ tiepNhanId: v.tiepNhanId, bienSo: v.bienSo })}>Xe đã về</Button><Button onClick={() => datMo({ viec: 'sua-hen', v })}>Sửa giờ hẹn</Button></>;
  };
  const ke = (v: ViecLech) => (v.loai === 'xe_la' ? 'Nhận xe, hoặc bỏ qua nếu khách chỉ gửi nhờ.' : v.raTam ? `Ra lúc ${gioCua(v.raTam.raLuc)}, hẹn về ${dinhDangHen(v.raTam.henVe, homNay)}. Người lái ${v.raTam.nguoiLai}.` : v.ke);
  return (
    <>
      <Flex gap={12} align="center" justify="space-between" wrap>
        <Text strong style={{ fontSize: 16 }}>Lần kiểm {dinhDangLuc(dau.luc)}, {dau.viec.length ? `còn ${dau.viec.length} việc cần xử lý` : dau.lech ? 'đã xử lý xong' : 'khớp với sổ'}</Text>
        <Flex gap={8}><Button size="small" icon={<PrinterOutlined aria-hidden />} href={`/in/kiem-xe/${dau.id}`} target="_blank">In</Button><NutKhoa nho khoa={KHOA_XE.daKiem} onClick={() => undefined}>Sửa kết quả</NutKhoa></Flex>
      </Flex>
      <Text type="secondary">{dau.nguoi} kiểm. {dau.trongSo} xe trong sổ, {dau.khop} xe khớp{dau.raTam ? `, ${dau.raTam} xe ra tạm` : ''}.{dau.xuLy.length ? ` Đã xử lý: ${dau.xuLy.join(', ')}.` : ''}</Text>
      {dau.moLai.map((x) => <Flex key={x.dongId} gap={12} align="center" wrap><Text>Xe {x.bienSo} đã ghi là ra. Nếu xe vẫn ở gara thì</Text><Button size="small" aria-label={`Mở lại phiếu xe ${x.bienSo}`} onClick={() => void gui('/xe-trong-gara/mo-lai', { dongId: x.dongId })}>Mở lại phiếu</Button></Flex>)}
      {dau.viec.length > 0 && (
        <Flex vertical gap={12}>
          {dau.viec.map((v) => (
            <div key={`${v.loai}${v.dongId}`} className="cho-lech" style={{ borderLeftColor: v.loai === 'tre_hen' ? '#d46b08' : MAU.do }}>
              <OXe x={v} />
              <Flex vertical style={{ minWidth: 0 }}><Text strong>{TEN[v.loai]}</Text><Text type="secondary">{ke(v)}</Text></Flex>
              <Flex gap={8} wrap>{nut(v)}</Flex>
            </div>
          ))}
        </Flex>
      )}
      <Text strong style={{ fontSize: 16 }}>Các lần kiểm trước</Text>
      <Bang<LanKiem> dataSource={truoc} locale={{ emptyText: 'Chưa có lần kiểm nào trước đó' }}
        columns={[
          { title: 'Lúc kiểm', render: (_, k) => <a href={`/in/kiem-xe/${k.id}`} target="_blank" rel="noreferrer" style={{ whiteSpace: 'nowrap' }}>{dinhDangLuc(k.luc)}</a> },
          { title: 'Người kiểm', render: (_, k) => k.nguoi },
          { title: 'Xe trong sổ', render: (_, k) => `${k.trongSo} xe` },
          { title: 'Kết quả', render: (_, k) => <TheKetQua k={k} /> },
          { title: 'Đã xử lý', render: (_, k) => <div style={{ whiteSpace: 'normal', maxWidth: 420 }}>{k.xuLy.length ? k.xuLy.join(', ') : <Text type="secondary">Không có gì phải xử lý</Text>}</div> },
        ]} />
      {mo?.viec === 'cho-ra' && mo.v.tiepNhanId && <ChoXeRa id={mo.v.tiepNhanId} dong={() => datMo(null)} />}
      {mo?.viec === 'ra-tam' && mo.v.tiepNhanId && <FormRaTam tiepNhanId={mo.v.tiepNhanId} dong={() => datMo(null)} />}
      {mo?.viec === 'sua-hen' && mo.v.tiepNhanId && mo.v.raTam && <FormSuaHen x={{ tiepNhanId: mo.v.tiepNhanId, bienSo: mo.v.bienSo, ...mo.v.raTam }} dong={() => datMo(null)} />}
    </>
  );
}

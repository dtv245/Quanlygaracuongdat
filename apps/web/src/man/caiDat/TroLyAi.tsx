import { dinhDangUsd, QtCaiDatAi, thangCua } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Flex, Switch, Typography } from 'antd';
import { useState } from 'react';
import { hoi, lay } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { Bang, Cau, HaiCot, Luoi, The, Vung } from '../../chung/hienThi.tsx';
import { useAi } from '../../chung/oAi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { lucNgan } from '../muaHang/HoaDon.tsx';
import { ChonThang } from '../quy/QuyTien.tsx';

type HoaDonAi = { id: number; luc: number; soHoaDon: string | null; ncc: string | null; phieu: string | null; soLan: number; chiPhi: number; vao: number; ra: number; matMs: number };
type DuLieu = { bat: boolean; cuoiKhoa: string | null; tong: number; viec: { viec: string; soLan: number; chiPhi: number }[]; hoaDon: HoaDonAi[] };
const VIEC: Record<string, string> = { doc_hoa_don: 'Đọc hóa đơn', tro_ly: 'Hỏi trợ lý', dien_phieu: 'Điền phiếu thu chi', goi_y_bao_gia: 'Gợi ý báo giá', soan_tin: 'Soạn tin nhắc nợ' };

export function CaiDatAi() {
  const { homNay } = usePhien();
  const [thang, datThang] = useState(thangCua(homNay));
  const { data: d } = useQuery({ queryKey: ['cai-dat', 'ai', thang], queryFn: () => lay<DuLieu>(hoi('/cai-dat/ai', { thang })), placeholderData: (cu) => cu });
  if (!d) return null;
  const tb = d.hoaDon.length ? Math.round(d.hoaDon.reduce((a, h) => a + h.chiPhi, 0) / d.hoaDon.length) : 0;
  return (
    <HaiCot rong={420}
      trai={
        <Vung ten="Chi phí AI" phai={<ChonThang thang={thang} doi={datThang} />}>
          <Flex vertical gap={16}>
            <Luoi cot={3}>
              <The ten="Cả tháng" so={dinhDangUsd(d.tong)} phu={`${d.viec.reduce((a, v) => a + v.soLan, 0)} lần gọi`} />
              <The ten="Trung bình một hóa đơn" so={d.hoaDon.length ? dinhDangUsd(tb) : 'Chưa có'} phu={`${d.hoaDon.length} hóa đơn đã đọc`} />
              <The ten="Các việc khác" so={dinhDangUsd(d.tong - (d.viec.find((v) => v.viec === 'doc_hoa_don')?.chiPhi ?? 0))} phu={d.viec.filter((v) => v.viec !== 'doc_hoa_don').map((v) => `${VIEC[v.viec] ?? v.viec} ${v.soLan}`).join(', ') || 'Chưa dùng'} />
            </Luoi>
            <Bang<HoaDonAi> dataSource={d.hoaDon} size="small" locale={{ emptyText: 'Tháng này AI chưa đọc hóa đơn nào' }}
              columns={[
                { title: 'Nhận lúc', render: (_, h) => lucNgan(h.luc) },
                { title: 'Hóa đơn', render: (_, h) => <div>{h.soHoaDon ?? 'Chưa rõ số'}<Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>{h.ncc}</Typography.Text></div> },
                { title: 'Phiếu mua', render: (_, h) => h.phieu ?? 'Chưa lưu' },
                { title: 'Số lần đọc', align: 'right', dataIndex: 'soLan' },
                { title: 'Mất', align: 'right', render: (_, h) => `${Math.max(1, Math.round(h.matMs / 1000))} giây` },
                { title: 'Chi phí', align: 'right', render: (_, h) => <b style={{ whiteSpace: 'nowrap' }}>{dinhDangUsd(h.chiPhi)}</b> },
              ]} />
            <Typography.Text type="secondary">Tính từ số chữ thật mỗi lần gọi, theo bảng giá của Anthropic tháng 12/2026. Số tiền trừ thật xem ở trang của Anthropic.</Typography.Text>
          </Flex>
        </Vung>
      }
      phai={<FormAi key={`${d.bat}-${d.cuoiKhoa}`} d={d} />} />
  );
}

function FormAi({ d }: { d: DuLieu }) {
  const { laChu } = usePhien();
  const { notification } = App.useApp();
  const thu = useAi<{ duoc: true }>('thu-khoa');
  const [duoc, datDuoc] = useState(false);
  const f = useBieuMau({ schema: QtCaiDatAi, dau: { bat: d.bat, khoa: '' }, duong: '/cai-dat/ai', xong: () => notification.success({ title: 'Đã lưu cài đặt trợ lý AI' }) });
  return (
    <Vung ten="Trợ lý AI">
      <Flex vertical gap={16}>
        <KhungLoi f={f} />
        <O f={f} o="bat" nhan="Dùng AI" con={({ id, value, onChange }) => <Switch id={id} checked={value} disabled={!laChu} onChange={onChange} checkedChildren="Bật" unCheckedChildren="Tắt" />} goiY="Tắt thì không gửi gì ra ngoài. Nhập tay và file XML vẫn dùng bình thường." />
        <O f={f} o="khoa" nhan="Khóa API của Anthropic" kieu="matKhau" khoa={!laChu} khiDoi={() => datDuoc(false)} goiY={d.cuoiKhoa ? `Đã lưu khóa có đuôi ${d.cuoiKhoa}. Để trống là giữ nguyên.` : 'Lấy ở platform.claude.com, mục API keys. Nạp tiền trước thì mới dùng được.'} />
        {thu.loi && <Cau>{thu.loi}</Cau>}
        {duoc && <Cau k="tot">Khóa dùng được</Cau>}
        {laChu && (
          <Flex gap={8} justify="flex-end">
            <Button loading={thu.dang} disabled={!d.cuoiKhoa && !f.gt.khoa} onClick={() => { datDuoc(false); void thu.goi({ khoa: f.gt.khoa }).then((kq) => datDuoc(Boolean(kq))); }}>Thử khóa</Button>
            <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu</Button>
          </Flex>
        )}
        <Typography.Text type="secondary">Ảnh hóa đơn, câu hỏi và số liệu cần để trả lời được gửi tới Anthropic, và được giữ 30 ngày. Khóa nằm trong file dữ liệu đã mã hóa của máy này.</Typography.Text>
      </Flex>
    </Vung>
  );
}

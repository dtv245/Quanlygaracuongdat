import { DIA_CHI_AI, dinhDangSo, MO_HINH_AI, MO_HINH_GEMINI, NGUON_AI, QtCaiDatAi, thangCua } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Flex, Switch, Typography } from 'antd';
import { useState } from 'react';
import { hoi, lay } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { Bang, Cau, HaiCot, Luoi, The, Vung } from '../../chung/hienThi.tsx';
import { type NguonAi, useAi } from '../../chung/oAi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { lucNgan } from '../muaHang/HoaDon.tsx';
import { ChonThang } from '../quy/QuyTien.tsx';

type HoaDonAi = { id: number; luc: number; soHoaDon: string | null; ncc: string | null; phieu: string | null; soLan: number; matMs: number };
type DuLieu = { bat: boolean; nguon: NguonAi; diaChi: string; moHinh: string; moHinhGemini: string; cuoiKhoa: string | null; gemini: { soLan: number; token: number }; viec: { viec: string; soLan: number }[]; hoaDon: HoaDonAi[] };
const VIEC: Record<string, string> = { doc_hoa_don: 'Đọc hóa đơn', doc_bien_so: 'Đọc biển số', tro_ly: 'Hỏi trợ lý', dien_phieu: 'Điền phiếu thu chi', goi_y_bao_gia: 'Gợi ý báo giá', soan_tin: 'Soạn tin nhắc nợ' };
const mat = (ms: number) => (ms < 90_000 ? `${Math.max(1, Math.round(ms / 1000))} giây` : `${Math.round(ms / 60_000)} phút`);

export function CaiDatAi() {
  const { homNay } = usePhien();
  const [thang, datThang] = useState(thangCua(homNay));
  const { data: d } = useQuery({ queryKey: ['cai-dat', 'ai', thang], queryFn: () => lay<DuLieu>(hoi('/cai-dat/ai', { thang })), placeholderData: (cu) => cu });
  if (!d) return null;
  const khac = d.viec.filter((v) => v.viec !== 'doc_hoa_don');
  const dem = (ds: DuLieu['viec']) => ds.reduce((a, v) => a + v.soLan, 0);
  return (
    <HaiCot rong={420}
      trai={
        <Vung ten="AI đã làm" phai={<ChonThang thang={thang} doi={datThang} />}>
          <Flex vertical gap={16}>
            <Luoi cot={3}>
              <The ten="Cả tháng" so={`${dem(d.viec)} lần`} phu={d.gemini.soLan ? `${d.gemini.soLan} lần qua Gemini, ${dinhDangSo(d.gemini.token)} token` : 'Chạy trên máy chính, không mất tiền'} />
              <The ten="Trung bình một hóa đơn" so={d.hoaDon.length ? mat(d.hoaDon.reduce((a, h) => a + h.matMs, 0) / d.hoaDon.length) : 'Chưa có'} phu={`${d.hoaDon.length} hóa đơn đã đọc`} />
              <The ten="Các việc khác" so={`${dem(khac)} lần`} phu={khac.map((v) => `${VIEC[v.viec] ?? v.viec} ${v.soLan}`).join(', ') || 'Chưa dùng'} />
            </Luoi>
            <Bang<HoaDonAi> dataSource={d.hoaDon} size="small" locale={{ emptyText: 'Tháng này AI chưa đọc hóa đơn nào' }}
              columns={[
                { title: 'Nhận lúc', render: (_, h) => lucNgan(h.luc) },
                { title: 'Hóa đơn', render: (_, h) => <div>{h.soHoaDon ?? 'Chưa rõ số'}<Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>{h.ncc}</Typography.Text></div> },
                { title: 'Phiếu mua', render: (_, h) => h.phieu ?? 'Chưa lưu' },
                { title: 'Số lần đọc', align: 'right', dataIndex: 'soLan' },
                { title: 'Mất', align: 'right', render: (_, h) => mat(h.matMs) },
              ]} />
          </Flex>
        </Vung>
      }
      phai={<FormAi key={[d.bat, d.nguon, d.diaChi, d.moHinh, d.moHinhGemini, d.cuoiKhoa].join('-')} d={d} />} />
  );
}

function FormAi({ d }: { d: DuLieu }) {
  const { laChu } = usePhien();
  const { notification } = App.useApp();
  const thu = useAi<{ duoc: true }>('thu-may');
  const [duoc, datDuoc] = useState(false);
  const f = useBieuMau({ schema: QtCaiDatAi, dau: { bat: d.bat, nguon: d.nguon, diaChi: d.diaChi, moHinh: d.moHinh, moHinhGemini: d.moHinhGemini, khoaGemini: '' }, duong: '/cai-dat/ai', xong: () => notification.success({ title: 'Đã lưu cài đặt trợ lý AI' }) });
  const gemini = f.gt.nguon === 'gemini';
  // Kết quả của lần thử trước không còn đúng khi đã sửa ô hoặc đổi nơi chạy.
  const boLanThu = () => { datDuoc(false); thu.bo(); };
  const c = { f, khoa: !laChu, khiDoi: boLanThu };
  // Đổi nơi chạy thì các ô vừa bị ẩn về lại số đã lưu, để ô ẩn không bao giờ gõ dở mà chặn nút Lưu.
  const doiNguon = () => { boLanThu(); f.dat({ diaChi: d.diaChi, moHinh: d.moHinh, moHinhGemini: d.moHinhGemini, khoaGemini: '' }); };
  return (
    <Vung ten="Trợ lý AI">
      <Flex vertical gap={16}>
        <KhungLoi f={f} />
        <O f={f} o="bat" nhan="Dùng AI" con={({ id, value, onChange }) => <Switch id={id} checked={value} disabled={!laChu} onChange={onChange} checkedChildren="Bật" unCheckedChildren="Tắt" />} goiY="Tắt thì nhập tay và file XML vẫn dùng bình thường." />
        <O f={f} o="nguon" nhan="Nơi chạy AI" batBuoc kieu="chon" khoa={!laChu} khiDoi={doiNguon} luaChon={Object.entries(NGUON_AI).map(([value, label]) => ({ value, label }))} />
        {gemini ? (
          <>
            <Cau k="canhBao">Ảnh hóa đơn, ảnh xe, câu hỏi và số liệu cần để trả lời, có cả tên khách, số nợ và lương, sẽ được gửi tới Google. Với khóa miễn phí, Google được dùng dữ liệu đó để cải thiện sản phẩm và có thể có người đọc. Khóa trả tiền thì không.</Cau>
            <O {...c} o="khoaGemini" nhan="Khóa API Gemini" kieu="matKhau" batBuoc={!d.cuoiKhoa} goiY={d.cuoiKhoa ? `Đã lưu khóa có đuôi ${d.cuoiKhoa}. Để trống là giữ nguyên.` : 'Lấy ở aistudio.google.com, mục API keys.'} />
            <O {...c} o="moHinhGemini" nhan="Mô hình Gemini" batBuoc goiY={`Nên dùng ${MO_HINH_GEMINI}.`} />
          </>
        ) : (
          <>
            <O {...c} o="moHinh" nhan="Mô hình AI" batBuoc goiY={`Nên dùng ${MO_HINH_AI}.`} />
            <O {...c} o="diaChi" nhan="Địa chỉ Ollama" batBuoc goiY={`Thường là ${DIA_CHI_AI}. Chỉ nhận địa chỉ trên máy chính.`} />
          </>
        )}
        {thu.loi && <Cau>{thu.loi}</Cau>}
        {duoc && <Cau k="tot">AI đã sẵn sàng</Cau>}
        {f.gt.nguon !== d.nguon && <Cau k="canhBao">Chưa lưu nên AI vẫn dùng {d.nguon === 'gemini' ? 'Google Gemini' : NGUON_AI.ollama}. Bấm Lưu để đổi.</Cau>}
        {laChu && (
          <Flex gap={8} justify="flex-end">
            <Button loading={thu.dang} disabled={gemini && !d.cuoiKhoa && !f.gt.khoaGemini} onClick={() => { datDuoc(false); void thu.goi({ nguon: f.gt.nguon, diaChi: f.gt.diaChi, moHinh: f.gt.moHinh, moHinhGemini: f.gt.moHinhGemini, khoaGemini: f.gt.khoaGemini }).then((kq) => datDuoc(Boolean(kq))); }}>Thử kết nối</Button>
            <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu</Button>
          </Flex>
        )}
        <Typography.Text type="secondary">
          {gemini
            ? 'Gemini chạy trên máy của Google nên cần internet, máy chính không phải cài Ollama. Mức miễn phí có giới hạn số lần mỗi ngày, quá mức thì phải bật trả tiền ở trang của Google. Khóa nằm trong file dữ liệu đã mã hóa của máy này. Số tiền đã dùng xem ở trang của Google.'
            : <>AI chạy bằng phần mềm Ollama trên máy chính. Ảnh hóa đơn, câu hỏi và số liệu không gửi ra ngoài. Cài một lần: tải Ollama ở ollama.com, cài xong mở Command Prompt và chạy lệnh <Typography.Text code copyable>{`ollama pull ${d.moHinh}`}</Typography.Text>. Mô hình nặng khoảng 3,3 GB.</>}
        </Typography.Text>
      </Flex>
    </Vung>
  );
}

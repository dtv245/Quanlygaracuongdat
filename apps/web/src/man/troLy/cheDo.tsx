import { AccountBookOutlined, AppstoreOutlined, BarChartOutlined, CarOutlined, FileDoneOutlined, FileTextOutlined, FundOutlined, InboxOutlined, ToolOutlined } from '@ant-design/icons';
import { CHE_DO_TRO_LY, type CheDoTroLy, type LoaiNguCanh } from '@garapro/core';
import type { ReactNode } from 'react';

export const CHE_DO: { ma: CheDoTroLy; ten: string; hinh: ReactNode; cho: string }[] = [
  { ma: 'tong_hop', ten: CHE_DO_TRO_LY.tong_hop, hinh: <AppstoreOutlined aria-hidden />, cho: 'Hỏi về gara, hoặc nhờ điền phiếu thu chi' },
  { ma: 'ky_thuat', ten: CHE_DO_TRO_LY.ky_thuat, hinh: <ToolOutlined aria-hidden />, cho: 'Tả tiếng kêu, đèn báo, hiện tượng của xe' },
  { ma: 'bao_gia', ten: CHE_DO_TRO_LY.bao_gia, hinh: <FileTextOutlined aria-hidden />, cho: 'Tả chỗ hư hỏng hoặc thêm ảnh, rồi bấm Gợi ý hạng mục' },
  { ma: 'kho', ten: CHE_DO_TRO_LY.kho, hinh: <InboxOutlined aria-hidden />, cho: 'Hỏi tồn kho, giá, lịch sử nhập xuất của một món' },
  { ma: 'tai_chinh', ten: CHE_DO_TRO_LY.tai_chinh, hinh: <FundOutlined aria-hidden />, cho: 'Hỏi doanh thu, công nợ, thu chi, lương, lãi lỗ' },
];
export const cheDo = (ma: CheDoTroLy) => CHE_DO.find((c) => c.ma === ma) ?? (CHE_DO[0] as (typeof CHE_DO)[number]);

/** Việc hay làm. `hoi` là gửi luôn, `chon` là chọn xe trước rồi mới hỏi, `soan` là đặt sẵn chữ để người dùng viết tiếp. */
export type ViecNhanh = { ten: string; phu: string; hinh: ReactNode; cheDo?: CheDoTroLy } & ({ hoi: string } | { chon: LoaiNguCanh; roi: string } | { soan: string });
export const VIEC_NHANH: ViecNhanh[] = [
  { ten: 'Kiểm tra công nợ', phu: 'Ai đang nợ, khoản nào quá hạn', hinh: <AccountBookOutlined aria-hidden />, hoi: 'Hiện những ai còn nợ tiền gara, khoản nào quá hạn?', cheDo: 'tai_chinh' },
  { ten: 'Kiểm tra tồn kho', phu: 'Món nào sắp hết', hinh: <InboxOutlined aria-hidden />, hoi: 'Món nào trong kho sắp hết?', cheDo: 'kho' },
  { ten: 'Phân tích doanh thu', phu: 'Tháng này so với tháng trước', hinh: <BarChartOutlined aria-hidden />, hoi: 'Doanh thu và lãi tháng này thế nào so với tháng trước?', cheDo: 'tai_chinh' },
  { ten: 'Tra cứu xe', phu: 'Chọn xe, xem lần sửa và nợ cũ', hinh: <CarOutlined aria-hidden />, chon: 'xe', roi: 'Xe này lần trước sửa gì, giờ đang làm tới đâu và còn nợ không?' },
  { ten: 'Hỗ trợ báo giá', phu: 'Gợi ý hạng mục từ mô tả, ảnh', hinh: <FileTextOutlined aria-hidden />, soan: '', cheDo: 'bao_gia' },
  { ten: 'Điền phiếu thu chi', phu: 'Viết một câu, xem lại rồi lưu', hinh: <FileDoneOutlined aria-hidden />, soan: 'Ghi chi ' },
];

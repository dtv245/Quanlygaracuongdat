import { dinhDangNgayNgan, dinhDangTien, gioCua, LOAI_CHI } from '@garapro/core';
import { EditOutlined, FileDoneOutlined } from '@ant-design/icons';
import { Button, Flex, Tag, Typography } from 'antd';
import { Cau, Dong } from '../../chung/hienThi.tsx';
import { duongDienPhieu } from '../thuChi/chung.tsx';
import type { PhieuDien } from './kieu.ts';

const CHUA_RO = <Typography.Text type="danger">Chưa rõ</Typography.Text>;
/**
 * Phiếu AI điền sẵn. Ở đây không có nút ghi sổ: người dùng mở phiếu, kiểm lại rồi tự lưu ở màn thu chi như nhập tay.
 */
export function PhieuXemTruoc({ p, moLuc, sua, mo }: { p: PhieuDien; moLuc: number | undefined; /** Đưa câu cũ về ô nhập để viết lại. */ sua: () => void; mo: (duong: string) => void }) {
  const chi = p.chieu === 'chi';
  const tuGhi = !chi || p.loaiChi === 'chi_phi' || p.loaiChi === 'khac';
  const ten = `Phiếu ${chi ? 'chi' : 'thu'} xem trước`;
  return (
    <section className="tl-the tl-phieu" aria-label={ten}>
      <Flex justify="space-between" align="center" gap={8} wrap>
        <Flex gap={8} align="center"><span className="tl-hinh"><FileDoneOutlined /></span><Typography.Text strong>{ten}</Typography.Text></Flex>
        <Tag color="gold" style={{ margin: 0 }}>Chưa ghi vào sổ</Tag>
      </Flex>
      <div>
        <Dong a="Loại" b={chi ? LOAI_CHI[p.loaiChi] : 'Thu tiền'} />
        <Dong a="Nguồn tiền" b={p.quy ?? CHUA_RO} />
        {tuGhi && <Dong a="Nhóm" b={p.nhom ?? CHUA_RO} />}
        {p.nguoiNhan && <Dong a={chi ? 'Người nhận' : 'Người nộp'} b={<span style={{ whiteSpace: 'normal' }}>{p.nguoiNhan}</span>} />}
        <Dong a="Lý do" b={<span style={{ whiteSpace: 'normal' }}>{p.lyDo || CHUA_RO}</span>} />
        <Dong a="Ngày" b={dinhDangNgayNgan(p.ngay)} />
        <Dong a="Số tiền" b={p.soTien === null ? CHUA_RO : dinhDangTien(p.soTien)} dam />
      </div>
      {p.xemLai.includes('soTien') && <Cau k="canhBao">Số tiền này khác với chữ bạn viết. Xem lại trước khi ghi.</Cau>}
      {p.thieu.length > 0 && <Cau k="canhBao">Còn thiếu {p.thieu.join(', ')}. Mở phiếu để điền thêm.</Cau>}
      {moLuc && <Cau k="canhBao">Đã mở phiếu này lúc {gioCua(moLuc)}. Xem Sổ thu chi trước khi mở lại, để không ghi hai lần.</Cau>}
      <Flex gap={8} wrap>
        <Button icon={<EditOutlined aria-hidden />} onClick={sua}>Chỉnh sửa</Button>
        <Button type="primary" onClick={() => mo(duongDienPhieu(p))}>Mở phiếu</Button>
      </Flex>
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>Kiểm lại rồi bấm lưu ở phiếu thì tiền mới vào sổ.</Typography.Text>
    </section>
  );
}

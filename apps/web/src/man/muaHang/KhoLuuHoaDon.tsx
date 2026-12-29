import { dinhDangNgay, dinhDangTien, thangCua } from '@garapro/core';
import { CloudDownloadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Empty, Flex, Input, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { hoi, lay, taiLen, type Tep } from '../../chung/api.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, Cau, Dong, HaiCot, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { ChonThang } from '../quy/QuyTien.tsx';
import type { TrangThaiMua } from './chung.tsx';
import { AnhGoc } from './KiemTraHoaDon.tsx';

type HoaDonLuu = {
  id: number; so: string; ncc: string; kyHieu: string | null; soHoaDon: string | null; ngay: string; trangThai: TrangThaiMua; tong: number; conNo: number; hanTra: string | null; tep: (Tep & { nhom: string | null })[]; loaiFile: string; nguoiChup: string | null; nguoiLuu: string;
};

/** Ảnh, PDF và XML gốc của mọi phiếu mua, tìm lại theo số, theo nhà cung cấp, theo tên hàng. */
export function KhoLuuHoaDon() {
  const { homNay } = usePhien();
  const [thang, datThang] = useState(thangCua(homNay));
  const [go, datGo] = useState('');
  const [tim, datTim] = useState('');
  const [chon, datChon] = useState<number | null>(null);
  const di = useNavigate();
  const { data } = useQuery({ queryKey: ['hoa-don', 'kho-luu', thang, tim], queryFn: () => lay<HoaDonLuu[]>(hoi('/hoa-don/kho-luu', { thang, tim })), placeholderData: (cu) => cu });
  const h = data?.find((x) => x.id === chon) ?? data?.[0];
  const coFile = (data ?? []).some((x) => x.tep.length);
  return (
    <Trang duong={[<Link key="h" to="/hoa-don">Hóa đơn mua vào</Link>]} ten="Kho lưu hóa đơn" phu="Ảnh, PDF và XML gốc lưu kèm phiếu mua"
      nut={
        <>
          <Button icon={<CloudDownloadOutlined aria-hidden />} disabled={!coFile || Boolean(tim)} href={`/api${hoi('/hoa-don/tai-ve', { thang })}`}>Tải về theo tháng</Button>
          <Button type="primary" onClick={() => void di('/hoa-don')}>Nhập hóa đơn</Button>
        </>
      }>
      <HaiCot rong={520}
        trai={
          <Card>
            <Flex gap={12} wrap style={{ marginBottom: 16 }}>
              <Input.Search allowClear placeholder="Tìm số hóa đơn, nhà cung cấp, tên hàng" aria-label="Tìm hóa đơn" value={go} onChange={(e) => { datGo(e.target.value); if (!e.target.value) datTim(''); }} onSearch={(v) => datTim(v.trim())} style={{ flex: '1 1 260px' }} />
              <ChonThang thang={thang} doi={datThang} />
            </Flex>
            {tim && <Typography.Paragraph type="secondary">Đang tìm trong mọi tháng.</Typography.Paragraph>}
            <Bang<HoaDonLuu> loading={!data} dataSource={data ?? []} locale={{ emptyText: tim ? 'Không tìm thấy' : 'Tháng này chưa có hóa đơn nào' }} onRow={(x) => ({ onClick: () => datChon(x.id), style: { cursor: 'pointer', background: x.id === h?.id ? '#e6f4ff' : undefined } })}
              columns={[
                { title: 'Số hóa đơn', render: (_, x) => <Button type="link" style={{ padding: 0, height: 'auto' }} onClick={() => datChon(x.id)}>{x.soHoaDon ?? x.so}</Button> },
                { title: 'Ngày', render: (_, x) => dinhDangNgay(x.ngay) },
                { title: 'Nhà cung cấp', dataIndex: 'ncc' },
                { title: 'Loại file', render: (_, x) => x.loaiFile || <Cau k="canhBao">Chưa có ảnh</Cau> },
              ]} />
          </Card>
        }
        phai={h ? <ChiTiet key={h.id} h={h} /> : <Card><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chọn một hóa đơn để xem" /></Card>} />
    </Trang>
  );
}

function ChiTiet({ h }: { h: HoaDonLuu }) {
  const gui = useGui();
  const { notification, message } = App.useApp();
  const [dang, datDang] = useState(false);
  const [cu, datCu] = useState(false);
  const moi = h.tep.filter((t) => t.nhom !== 'hoa_don_cu');
  const anhCu = h.tep.filter((t) => t.nhom === 'hoa_don_cu');
  const thay = async (files: FileList | null) => {
    if (!files?.length) return;
    datDang(true);
    try {
      const ids: number[] = [];
      for (const f of files) ids.push((await taiLen(f)).id);
      if (await gui('/hoa-don/thay-anh', { phieuMuaId: h.id, tepIds: ids })) notification.success({ title: `Đã thêm ảnh mới cho ${h.so}`, description: 'Ảnh cũ vẫn được giữ.' });
    } catch (e) {
      void message.error((e as Error).message);
    } finally {
      datDang(false);
    }
  };
  return (
    <Vung ten={`${h.soHoaDon ? `Hóa đơn ${h.soHoaDon}` : 'Không có số hóa đơn'}, ${h.so}`}>
      <Flex vertical gap={12}>
        <AnhGoc tep={moi} cao={420} />
        {anhCu.length > 0 && <Button size="small" style={{ alignSelf: 'flex-start' }} onClick={() => datCu(!cu)}>{cu ? 'Ẩn' : 'Xem'} {anhCu.length} ảnh cũ đã thay</Button>}
        {cu && <AnhGoc tep={anhCu} cao={420} />}
        <div>
          <Dong a={`Phiếu mua ${h.so}`} b={`Tổng tiền ${dinhDangTien(h.tong)}`} />
          <Dong a={h.trangThai === 'da_huy' ? 'Phiếu đã hủy' : h.conNo ? `Còn nợ ${dinhDangTien(h.conNo)}` : 'Đã trả đủ'} b={h.conNo && h.hanTra ? `Hạn trả ${dinhDangNgay(h.hanTra)}` : ''} />
          <Dong a={`Người chụp ${h.nguoiChup ?? h.nguoiLuu}`} b={`Người xác nhận ${h.nguoiLuu}`} />
        </div>
        <Typography.Text type="secondary">Ảnh gốc không sửa hay xóa được sau khi đã nhập kho. Khi thay ảnh rõ hơn, ảnh cũ vẫn được giữ.</Typography.Text>
        <Flex gap={8} justify="flex-end" wrap>
          <Button loading={dang} onClick={() => document.getElementById('thay-anh')?.click()}>{moi.length ? 'Thay ảnh rõ hơn' : 'Thêm ảnh hóa đơn'}</Button>
          <input id="thay-anh" type="file" hidden multiple accept="image/*,application/pdf,.xml" aria-label="Chọn ảnh rõ hơn" onChange={(e) => { void thay(e.target.files); e.target.value = ''; }} />
          <Link to={`/mua-hang/${h.id}`}><Button type="primary">Mở phiếu mua</Button></Link>
        </Flex>
      </Flex>
    </Vung>
  );
}

import { CAU, CAU_EXCEL, cong, COT_TON_DAU, dinhDangSo, dinhDangTien, docBangTonDau, docDanTonDau, type DongTonDau, type QtTonDau, taoQtTonDau, thanhTien } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Flex, Input, Modal, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { NutExcel } from '../../chung/chonExcel.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { CHON_KHO, chonDonViHang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Dong, Luoi, Vung } from '../../chung/hienThi.tsx';
import { loiPin, OMatKhauDoiNgay } from '../../chung/matKhau6So.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';

type BanNhap = { id: number; ten: string; duLieu: { dong: unknown[] } };
const TRONG = { ma: '', ten: '', kho: null, dvt: null, soLuong: null, giaVon: null };

export function TonDau() {
  const { data } = useQuery({ queryKey: ['nhap', 'ton_dau'], queryFn: () => lay<BanNhap[]>('/nhap?loai=ton_dau'), refetchOnWindowFocus: false });
  const nhap = data?.[0];
  return data ? <FormTonDau key={nhap?.id ?? 'moi'} nhap={nhap} /> : null;
}

function FormTonDau({ nhap }: { nhap?: BanNhap }) {
  const { data: dm } = useDanhMuc();
  const { homNay } = usePhien();
  const di = useNavigate();
  const gui = useGui();
  const { notification } = App.useApp();
  const [dan, datDan] = useState<string | null>(null);
  const schema = useMemo(() => taoQtTonDau(dm?.donVi), [dm?.donVi]);
  const f = useBieuMau<typeof QtTonDau, { soMatHang: number; giaTri: number }>({
    schema,
    dau: { nhapId: nhap?.id ?? null, ngay: homNay, matKhau: '', dong: (nhap?.duLieu.dong as never) ?? [TRONG as never] },
    duong: '/kho/ton-dau',
    kiemThem: (gt) => ({ ngay: gt.ngay ? gt.ngay > homNay && CAU.chuaToi : 'Nhập ngày tính tồn', matKhau: loiPin(gt, true) }),
    xong: (kq) => {
      notification.success({ title: 'Đã ghi tồn ban đầu', description: `${kq.soMatHang} mặt hàng, ${dinhDangTien(kq.giaTri)}. Quỹ và công nợ không đổi.` });
      void di('/kho');
    },
  });
  const dong = f.gt.dong as { ma: string; soLuong: number | null; giaVon: number | null }[];
  const tien = (i: number) => {
    const d = dong[i];
    return d && d.soLuong !== null && d.giaVon !== null && d.soLuong >= 0 && d.giaVon >= 0 ? thanhTien(d.soLuong, d.giaVon) : null;
  };
  const luuNhap = async () => {
    const kq = await gui<{ id: number }>('/nhap/luu', { id: f.gt.nhapId, loai: 'ton_dau', ten: `Tồn kho ban đầu, ${dong.length} dòng`, duLieu: { dong } });
    if (kq) notification.success({ title: 'Đã lưu nháp', description: 'Mở lại màn này là thấy. Kho chưa thay đổi.' });
  };
  const doc = dan ? docDanTonDau(dan, dm?.donVi) : [];
  /** Nối các dòng đọc được vào sau những dòng đã gõ. */
  const them = (moi: DongTonDau[]) => f.dat({ dong: [...(f.gt.dong as DongTonDau[]).filter((d) => d.ma || d.ten), ...moi] as never });
  const o = (cot: string, i: number) => ({ f, o: `dong.${i}.${cot}`, anNhan: true });
  return (
    <Trang duong={[<Link key="k" to="/kho">Kho</Link>]} ten="Nhập tồn kho ban đầu" phu="Dùng khi mới chạy phần mềm, hàng đã có sẵn trên kệ mà không có phiếu mua"
      nut={<><Button href="/api/kho/mau-ton-dau">Tải file mẫu Excel</Button><Button onClick={() => datDan('')}>Dán từ Excel</Button>
        <NutExcel nhan="Chọn file Excel" xong={({ bang }, ten) => {
          const moi = docBangTonDau(bang, dm?.donVi);
          if (!moi.length) return void notification.error({ title: `Chưa đọc được ${ten}`, description: CAU_EXCEL.khongCoHang });
          them(moi);
          notification.success({ title: `Đọc được ${moi.length} dòng từ ${ten}`, description: 'Kho chưa thay đổi. Xem lại bảng, sửa dòng thiếu rồi bấm Ghi tồn ban đầu.' });
        }} /></>}>
      <KhungLoi f={f} />
      <Vung>
        <Luoi cot={3} style={{ marginBottom: 20 }}>
          <O f={f} o="ngay" nhan="Tính tồn từ ngày" batBuoc kieu="ngay" goiY="Nhập bù cho hàng có từ trước thì chọn lại ngày" />
          <OMatKhauDoiNgay f={f} lam="nhập thẳng vào kho" goiY={CAU_EXCEL.nhapThang} />
        </Luoi>
        <BangNhap f={f} dongMoi={() => ({ ...TRONG })} nutThem="Thêm mặt hàng"
          cot={[
            { ten: 'Mã hàng', rong: 120, o: (i) => <O {...o('ma', i)} nhan={`Dòng ${i + 1}, mã hàng`} chuan={(s) => s.trim().toUpperCase()} /> },
            { ten: 'Tên hàng', rong: 240, o: (i) => <O {...o('ten', i)} nhan={`Dòng ${i + 1}, tên hàng`} /> },
            { ten: 'Kho', rong: 160, o: (i) => <O {...o('kho', i)} nhan={`Dòng ${i + 1}, kho`} kieu="chon" luaChon={CHON_KHO} /> },
            { ten: 'ĐVT', rong: 110, o: (i) => <O {...o('dvt', i)} nhan={`Dòng ${i + 1}, đơn vị tính`} kieu="chon" luaChon={chonDonViHang(dm)} /> },
            { ten: 'Số lượng', rong: 120, phai: true, o: (i) => <O {...o('soLuong', i)} nhan={`Dòng ${i + 1}, số lượng`} kieu="sl" /> },
            { ten: 'Giá vốn', rong: 160, phai: true, o: (i) => <O {...o('giaVon', i)} nhan={`Dòng ${i + 1}, giá vốn`} kieu="tien" /> },
            { ten: 'Thành tiền', rong: 130, phai: true, o: (i) => { const t = tien(i); return t === null ? '' : dinhDangSo(t); } },
          ]} />
      </Vung>
      <Flex justify="flex-end">
        <div style={{ width: 360, maxWidth: '100%' }}>
          <Dong a="Số mặt hàng" b={dinhDangSo(dong.filter((d) => d.ma).length)} />
          <Dong a="Giá trị tồn ban đầu" tien={cong(dong, (d) => tien(dong.indexOf(d)) ?? 0)} dam />
          <Typography.Text type="secondary">Quỹ và công nợ không đổi, vì tồn ban đầu không tính là mua hàng.</Typography.Text>
        </div>
      </Flex>
      <Flex justify="flex-end" gap={8}>
        <Button onClick={() => void luuNhap()}>Lưu nháp</Button>
        <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Ghi tồn ban đầu</Button>
      </Flex>
      {dan !== null && (
        <Modal open width={720} title="Dán từ Excel" onCancel={() => datDan(null)} okText={doc.length ? `Đưa ${doc.length} dòng vào bảng` : 'Đưa vào bảng'} cancelText="Hủy" okButtonProps={{ disabled: !doc.length }}
          onOk={() => { them(doc); datDan(null); }}>
          <Flex vertical gap={8}>
            <label htmlFor="dan-excel">Trong Excel, bôi đen các dòng theo thứ tự cột {COT_TON_DAU.join(', ').toLowerCase()}, bấm Ctrl C, rồi bấm Ctrl V vào ô dưới đây.</label>
            <Input.TextArea id="dan-excel" rows={10} autoFocus value={dan} onChange={(e) => datDan(e.target.value)} />
            <Typography.Text type="secondary">Đọc được {doc.length} dòng. Dòng nào thiếu thì sửa tiếp trong bảng.</Typography.Text>
          </Flex>
        </Modal>
      )}
    </Trang>
  );
}

import { boDau, CAU_THU, congNgay, dinhDangNgay, dinhDangTien, kyDauTien, LAP_LAI, ngayCuaKy, QtDinhKy } from '@garapro/core';
import { PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, DatePicker, Flex, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonQuy, type DanhMuc, tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, Dong, KhoiKq, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { useXoa } from '../../chung/xoa.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { chonNhomTay, type DinhKyDs, duongLapDinhKy, useDinhKy } from './chung.tsx';

const vietTien = (d: DinhKyDs) => (d.soTien !== null ? dinhDangTien(d.soTien) : d.lanTruoc !== null ? `Thay đổi, lần trước ${dinhDangTien(d.lanTruoc)}` : 'Thay đổi mỗi kỳ');

/** Khoản đến lúc nhắc. Chỉ nhắc và điền sẵn phiếu chi, bấm lưu phiếu thì tiền mới ra khỏi quỹ. */
export function NhacDinhKy({ ten }: { ten?: string }) {
  const { data } = useDinhKy();
  const di = useNavigate();
  const gui = useGui();
  const ds = (data ?? []).filter((d) => d.nhac);
  if (!ds.length) return null;
  return (
    <Card title={ten ?? 'Khoản sắp đến hạn'}>
      <Flex vertical gap={12}>
        {ds.map((d) => {
          const can = d.soTien ?? d.lanTruoc;
          const cau = can === null ? `${d.quy} còn ${dinhDangTien(d.soDuQuy)}.` : d.soDuQuy >= can ? `${d.quy} còn ${dinhDangTien(d.soDuQuy)}, đủ để trả.` : `${d.quy} còn ${dinhDangTien(d.soDuQuy)}, chưa đủ để trả.`;
          return (
            <Flex key={d.id} justify="space-between" align="center" gap={12} wrap>
              <span><b>{d.ten}</b> {d.soTien !== null ? dinhDangTien(d.soTien) : 'chưa có số tiền'}, trả ngày {dinhDangNgay(d.ngay)}{d.tinhTrang.muc === 'loi' && <span style={{ color: MAU.do }}>, {d.tinhTrang.cau.toLowerCase()}</span>}. {cau}</span>
              <Flex gap={8}>
                <Button size="small" onClick={() => void gui('/dinh-ky/nhac-mai', { id: d.id })}>Nhắc lại ngày mai</Button>
                <Button size="small" type="primary" onClick={() => void di(duongLapDinhKy(d))}>Lập phiếu chi</Button>
              </Flex>
            </Flex>
          );
        })}
      </Flex>
    </Card>
  );
}

export function DinhKy() {
  const { data: dm } = useDanhMuc();
  const { data } = useDinhKy();
  const [sua, datSua] = useState<DinhKyDs | 'moi' | null>(null);
  const [xoa, hopXoa] = useXoa();
  const di = useNavigate();
  const gui = useGui();
  if (!dm) return null;
  return (
    <Trang duong={[<Link key="q" to="/quy-tien">Quỹ tiền</Link>]} ten="Khoản chi định kỳ" phu="Đến ngày thì phần mềm nhắc và điền sẵn phiếu chi, không tự trừ tiền"
      nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm khoản định kỳ</Button>}>
      <NhacDinhKy />
      <Card title="Danh sách">
        <Bang<DinhKyDs> loading={!data} dataSource={data} rowClassName={(d) => (d.hoatDong ? '' : 'da-huy')} locale={{ emptyText: 'Chưa có khoản định kỳ nào. Thêm tiền thuê xưởng, điện, nước, internet để phần mềm nhắc đúng ngày.' }}
          columns={[
            { title: 'Khoản chi', render: (_, d) => <b>{d.ten}</b> },
            { title: 'Nhóm', dataIndex: 'nhom' },
            { title: 'Số tiền', render: (_, d) => vietTien(d) },
            { title: 'Lặp lại', dataIndex: 'lap' },
            { title: 'Trả từ', dataIndex: 'quy' },
            { title: 'Kỳ tới', render: (_, d) => dinhDangNgay(d.ngay) },
            { title: 'Tình trạng', render: (_, d) => <span style={{ color: { tot: MAU.xanh, nhac: MAU.cam, loi: MAU.do, thuong: MAU.xam }[d.tinhTrang.muc] }}>{d.tinhTrang.cau}</span> },
            {
              title: '', align: 'right', render: (_, d) => (
                <Flex gap={8} justify="flex-end">
                  <NutKhoa khoa={!d.hoatDong && CAU_THU.tamDung} onClick={() => void di(duongLapDinhKy(d))}>Lập phiếu chi</NutKhoa>
                  <Button onClick={() => datSua(d)}>Sửa</Button>
                  <Button onClick={() => void gui('/dinh-ky/dung', { id: d.id, hoatDong: !d.hoatDong })}>{d.hoatDong ? 'Tạm dừng' : 'Dùng lại'}</Button>
                  <NutKhoa khoa={d.soPhieu > 0 && CAU_THU.coPhieuKy} onClick={() => xoa({ duong: '/dinh-ky/xoa', id: d.id, ten: d.ten, nut: 'Xóa khoản định kỳ' })}>Xóa</NutKhoa>
                </Flex>
              ),
            },
          ]} />
      </Card>
      {sua && <FormDinhKy dm={dm} ds={data ?? []} cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
      {hopXoa}
    </Trang>
  );
}

function FormDinhKy({ dm, ds, cu, dong }: { dm: DanhMuc; ds: DinhKyDs[]; cu?: DinhKyDs | undefined; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtDinhKy, { id: number; ngay: string }>({
    schema: QtDinhKy,
    dau: {
      id: cu?.id ?? null, ten: cu?.ten ?? '', nhomId: cu?.nhomId ?? (null as never), soTien: cu?.soTien ?? null, lapLai: cu?.lapLai ?? (null as never), ngayTra: cu?.ngayTra ?? (null as never), nhacTruoc: cu?.nhacTruoc ?? 5,
      quyId: cu?.quyId ?? (null as never), nguoiNhan: cu?.nguoiNhan ?? '', kyDau: cu && cu.lapLai !== 'thang' ? cu.ky : null,
    },
    duong: '/dinh-ky/luu',
    kiemThem: (gt) => ({ ten: gt.ten.trim() !== '' && ds.some((d) => d.id !== cu?.id && boDau(d.ten) === boDau(gt.ten.trim())) && CAU_THU.trungDinhKy }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu khoản ${dl.ten}`, description: `Kỳ ${cu ? 'tính từ' : 'đầu tiên'} ${dinhDangNgay(kq.ngay)}. Phần mềm chỉ nhắc, không tự trừ tiền.` });
      dong();
    },
  });
  const { lapLai, ngayTra, nhacTruoc, kyDau } = f.gt;
  const du = Number.isInteger(ngayTra) && ngayTra >= 1 && ngayTra <= 31;
  const ky = du ? (cu && cu.lapLai === lapLai && lapLai === 'thang' ? cu.ky : lapLai && lapLai !== 'thang' && kyDau ? kyDau : kyDauTien(homNay, ngayTra)) : null;
  return (
    <HopForm f={f} ten={cu ? `Sửa khoản ${cu.ten}` : 'Thêm khoản định kỳ'} nut="Lưu khoản định kỳ" dong={dong}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên khoản chi" batBuoc />
        <O f={f} o="nhomId" nhan="Nhóm chi" batBuoc kieu="chon" luaChon={chonNhomTay(dm, 'chi')} />
        <O f={f} o="soTien" nhan="Số tiền" kieu="tien" goiY="Để trống nếu mỗi tháng một khác" />
        <O f={f} o="lapLai" nhan="Lặp lại" batBuoc kieu="chon" luaChon={tuBang(LAP_LAI)} />
        <O f={f} o="ngayTra" nhan="Ngày trả" batBuoc kieu="so" goiY="Tháng ngắn thì lấy ngày cuối tháng" />
        <O f={f} o="nhacTruoc" nhan="Nhắc trước" batBuoc kieu="so" hauTo="ngày" />
        {lapLai && lapLai !== 'thang' && (
          <O f={f} o="kyDau" nhan="Tháng trả gần nhất" goiY="Để trống thì tính từ kỳ gần nhất"
            con={(p) => <DatePicker picker="month" id={p.id} format="MM/YYYY" style={{ width: '100%' }} value={p.value ? dayjs(`${p.value}-01`) : null} onChange={(d) => p.onChange(d ? d.format('YYYY-MM') : null)} />} />
        )}
        <O f={f} o="quyId" nhan="Trả từ quỹ" batBuoc kieu="chon" luaChon={chonQuy(dm.quy)} />
        <O f={f} o="nguoiNhan" nhan="Người nhận" />
      </Luoi>
      {ky && lapLai && Number.isInteger(nhacTruoc) && nhacTruoc >= 0 && nhacTruoc <= 15 && (
        <KhoiKq>
          <Dong a={cu ? 'Kỳ tới' : 'Kỳ đầu tiên'} b={dinhDangNgay(ngayCuaKy(ky, ngayTra))} />
          <Dong a="Bắt đầu nhắc" b={dinhDangNgay(congNgay(ngayCuaKy(ky, ngayTra), -nhacTruoc))} />
        </KhoiKq>
      )}
      <Alert type="info" title={<Typography.Text>Đến ngày thì phần mềm nhắc và điền sẵn phiếu chi. Bấm lưu phiếu thì tiền mới ra khỏi quỹ.</Typography.Text>} />
    </HopForm>
  );
}

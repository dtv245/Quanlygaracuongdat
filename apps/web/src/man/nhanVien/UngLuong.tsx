import { CAU, CAU_LUONG, dinhDangNgay, dinhDangThang, dinhDangTien, LY_DO_HUY_UNG, QtGhiChuUng, QtUngLuong, tenGoi, thangCua, vietThang } from '@garapro/core';
import { PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Flex, Table, Tag } from 'antd';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { hoi, lay } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonNhanVien, chonQuySoDu, type DanhMuc, useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, Dong, KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { HopHuy } from '../quy/form.tsx';
import { ChonThang } from '../quy/QuyTien.tsx';
import { TenVaViec } from './chung.tsx';

type Phieu = { id: number; so: string; nhanVienId: number; ten: string; viTri: string | null; thang: string; ngay: string; soTien: number; quy: string; ghiChu: string | null; trangThai: 'da_chi' | 'da_huy'; phieuId: number | null; phieu: string | null; daTru: number };
type DsUng = { thang: string; ds: Phieu[]; soPhieu: number; tong: number; soTiep: string };

export function UngLuong() {
  const { homNay } = usePhien();
  const { data: dm } = useDanhMuc();
  const [q, datQ] = useSearchParams();
  const thang = q.get('thang') ?? thangCua(homNay);
  const { data } = useQuery({ queryKey: ['ung-luong', thang], queryFn: () => lay<DsUng>(hoi('/ung-luong', { thang })) });
  const [lap, datLap] = useState(q.has('nhanVien'));
  const [huy, datHuy] = useState<Phieu | null>(null);
  const [sua, datSua] = useState<Phieu | null>(null);
  const dongLap = () => {
    datLap(false);
    datQ(q.has('thang') ? { thang } : {}, { replace: true });
  };
  return (
    <Trang duong={[<Link key="n" to="/nhan-vien">Nhân viên</Link>]} ten="Ứng lương" phu={`${dinhDangThang(thang)}. Cuối tháng tự trừ vào lương`}
      nut={<><ChonThang thang={thang} doi={(t) => datQ({ thang: t }, { replace: true })} /><Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datLap(true)}>Lập phiếu ứng</Button></>}>
      <Card>
        <Bang<Phieu> loading={!data} dataSource={data?.ds} locale={{ emptyText: 'Tháng này chưa ai ứng lương' }} rowClassName={(p) => (p.trangThai === 'da_huy' ? 'da-huy' : '')}
          columns={[
            { title: 'Ngày', render: (_, p) => dinhDangNgay(p.ngay) },
            { title: 'Số phiếu', render: (_, p) => <>{p.so}{p.trangThai === 'da_huy' && <Tag style={{ marginLeft: 8 }}>Đã hủy</Tag>}</> },
            { title: 'Nhân viên', render: (_, p) => <TenVaViec ten={p.ten} viTri={p.viTri} /> },
            { title: 'Trả từ quỹ', dataIndex: 'quy' },
            { title: 'Ghi chú', render: (_, p) => [p.ghiChu, p.thang !== thangCua(p.ngay) && `trừ vào lương ${vietThang(p.thang)}`].filter(Boolean).join(', ') },
            { title: 'Số tiền', align: 'right', render: (_, p) => <b>{dinhDangTien(p.soTien)}</b> },
            {
              title: '', align: 'right',
              render: (_, p) => p.trangThai === 'da_chi' && (
                <Flex gap={8} justify="flex-end">
                  <Button onClick={() => window.open(`/in/phieu/${p.phieuId}`, '_blank')}>In</Button>
                  <Button onClick={() => datSua(p)}>Sửa</Button>
                  <NutKhoa khoa={p.daTru > 0 && CAU_LUONG.daTruUng} onClick={() => datHuy(p)}>Hủy phiếu</NutKhoa>
                </Flex>
              ),
            },
          ]}
          summary={() => data && data.soPhieu > 0 && (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={5}><b>Tổng đã ứng, {data.soPhieu} phiếu</b></Table.Summary.Cell>
              <Table.Summary.Cell index={5} align="right"><b>{dinhDangTien(data.tong)}</b></Table.Summary.Cell>
              <Table.Summary.Cell index={6} />
            </Table.Summary.Row>
          )} />
      </Card>
      {lap && dm && <FormUng dm={dm} nhanVienId={Number(q.get('nhanVien')) || null} dong={dongLap} />}
      {sua && <FormGhiChu p={sua} dong={() => datSua(null)} />}
      {huy && (
        <HopHuy duong="/ung-luong/huy" id={huy.id} ten={`Hủy phiếu ứng ${huy.so}?`} nut="Hủy phiếu ứng" dsLyDo={LY_DO_HUY_UNG} dong={() => datHuy(null)}>
          {dinhDangTien(huy.soTien)} về lại {huy.quy}. Lương {vietThang(huy.thang)} của {tenGoi(huy.ten)} không bị trừ nữa. Phiếu chi {huy.phieu} cũng hủy theo.
        </HopHuy>
      )}
    </Trang>
  );
}

function FormUng({ dm, nhanVienId, dong }: { dm: DanhMuc; nhanVienId: number | null; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const { data: soTiep } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  const f = useBieuMau<typeof QtUngLuong, { so: string; phieu: { id: number; so: string }; thang: string }>({
    schema: QtUngLuong,
    dau: { nhanVienId: nhanVienId as number, soTien: null as never, quyId: null as never, ngay: homNay, ghiChu: '' },
    duong: '/ung-luong/luu',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const q = dm.quy.find((x) => x.id === gt.quyId);
      return { ngay: gt.ngay > homNay && CAU.chuaToi, quyId: q && (gt.soTien ?? 0) >= 0 && ((gt.soTien ?? 0) > q.soDu || q.soDu <= 0) && `${q.ten} còn ${dinhDangTien(q.soDu)}` };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã lập ${kq.so}, ${dinhDangTien(dl.soTien)}`, description: `Phiếu chi ${kq.phieu.so}. Lương ${vietThang(kq.thang)} tự trừ.` });
      window.open(`/in/phieu/${kq.phieu.id}`, '_blank');
      dong();
    },
  });
  const { nhanVienId: nv, soTien, ngay } = f.gt;
  const ngayDung = !f.moiLoi.ngay;
  const { data: tt } = useQuery({ queryKey: ['ung-luong', 'tam-tinh', nv, ngay], queryFn: () => lay<{ thang: string; tamTinh: number }>(hoi('/ung-luong/tam-tinh', { nhanVienId: nv, ngay })), enabled: Boolean(nv) && ngayDung });
  const ten = tenGoi(dm.nhanVien.find((n) => n.id === nv)?.ten ?? '');
  const ung = Math.max(0, soTien ?? 0);
  return (
    <HopForm f={f} ten="Ứng lương" nut="Chi tiền, in phiếu" dong={dong}>
      <Luoi>
        <O f={f} o="nhanVienId" nhan="Nhân viên" batBuoc kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} />
        <O f={f} o="soTien" nhan="Số tiền" batBuoc kieu="tien" />
        <O f={f} o="quyId" nhan="Trả từ quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(dm.quy)} />
        <O f={f} o="ngay" nhan="Ngày" batBuoc kieu="ngay" />
        <O f={f} o="ghiChu" nhan="Ghi chú" rong={2} />
      </Luoi>
      {tt && Boolean(nv) && ngayDung && (
        <KhoiKq sai={ung > tt.tamTinh}>
          <Dong a={`Lương ${vietThang(tt.thang)} tạm tính đến hôm nay`} tien={tt.tamTinh} />
          {ung > 0 && (
            <>
              <Dong dam a="Còn lại sau khi ứng" tien={tt.tamTinh - ung} />
              {soTiep?.PC && <Dong a="Tự tạo phiếu chi" b={soTiep.PC} />}
              <Dong a={`Lương ${vietThang(tt.thang)} của ${ten} bớt`} tien={ung} />
            </>
          )}
        </KhoiKq>
      )}
    </HopForm>
  );
}

function FormGhiChu({ p, dong }: { p: Phieu; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtGhiChuUng,
    dau: { id: p.id, ghiChu: p.ghiChu ?? '' },
    duong: '/ung-luong/ghi-chu',
    xong: () => { notification.success({ title: `Đã lưu ${p.so}` }); dong(); },
  });
  return (
    <HopForm f={f} ten={`Sửa phiếu ứng ${p.so}`} nut="Lưu ghi chú" dong={dong} rong={480}>
      <Dong a={p.ten} b={dinhDangNgay(p.ngay)} />
      <O f={f} o="soTien" nhan="Số tiền" khoa kieu="tien" con={() => <b>{dinhDangTien(p.soTien)}</b>} goiY={CAU_LUONG.saiSoUng} />
      <O f={f} o="ghiChu" nhan="Ghi chú" />
    </HopForm>
  );
}

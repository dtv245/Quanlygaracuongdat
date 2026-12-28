import { AI_CHIU, CAU_BAN, dinhDangDienThoai, dinhDangLuc, dinhDangNgay, dinhDangNgayGio, dinhDangSo, GOC_CHUP, type GocChup, LY_DO_TRA_XE, MUC_XANG, QtNhanBaoHanh, QtTraXe, thuongDau } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Descriptions, Drawer, Flex, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { lay, type Tep } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonNhanVien, chonXe, type DanhMuc, tuBang, tuDs } from '../../chung/danhMuc.ts';
import { BienSo, Dong, KhoiKq, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { TaiTep, XemTep } from '../../chung/TaiTep.tsx';
import type { LichSuSua, TiepNhanDayDu, TiepNhanXem, TraBien } from './chung.tsx';
import { useTraBien } from './chung.tsx';

const lichSuCua = (tra: TraBien | undefined): LichSuSua[] => (tra?.xe ? tra.lichSu : []);

/** Xe quay lại vì lỗi đã sửa: nối vào đơn gốc để biết ai chịu tiền. */
export function FormNhanBaoHanh({ dm, dong, bien }: { dm: DanhMuc; dong: () => void; bien?: string | undefined }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const di = useNavigate();
  const [tep, datTep] = useState<Tep[]>([]);
  const [xeId, datXeId] = useState<number | null>(dm.xe.find((x) => x.bienSo === bien)?.id ?? null);
  const xe = dm.xe.find((x) => x.id === xeId);
  const tra = useTraBien(xe?.bienSo);
  const lichSu = lichSuCua(tra);
  const phieu = tra?.xe ? tra.phieu : null;
  const f = useBieuMau<typeof QtNhanBaoHanh, { id: number; so: string }>({
    schema: QtNhanBaoHanh,
    dau: { xeId: xeId ?? (null as never), donBanId: null as never, donBanDongId: null as never, loiGi: '', aiChiu: null as never, thoId: null, tepIds: [] },
    duong: '/tiep-nhan/nhan-bao-hanh',
    doi: (gt) => ({ ...gt, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => ({ xeId: Boolean(gt.xeId && tra?.xe) && (phieu ? CAU_BAN.dangOXuong(phieu.so) : !lichSu.length && 'Xe này chưa sửa ở gara') }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã nhận bảo hành, phiếu ${kq.so}`, description: dl.aiChiu === 'khach' ? 'Khách trả tiền nên lập báo giá như bình thường.' : 'Việc làm lại đã vào danh sách phân công.' });
      dong();
      if (dl.aiChiu === 'khach' && xe) void di(`/bao-gia/lap?bien=${xe.bienSo}`);
    },
  });
  const don = lichSu.find((l) => l.id === f.gt.donBanId);
  const viec = don?.dong.find((d) => d.id === f.gt.donBanDongId);
  const conHan = viec && (viec.denNgay ? viec.denNgay >= homNay : viec.baoHanhThang > 0);
  const hetHan = viec && !conHan && (viec.denNgay ? `Hết bảo hành từ ngày ${dinhDangNgay(viec.denNgay)}. Vẫn nhận được, khách trả tiền.` : 'Món này không có bảo hành. Vẫn nhận được, khách trả tiền.');
  const chonDon = (id: number | null) => {
    const d = lichSu.find((l) => l.id === id);
    f.dat({ donBanId: id as never, donBanDongId: (d?.dong.length === 1 ? d.dong[0]?.id : null) as never });
  };
  return (
    <HopForm f={f} ten="Nhận xe bảo hành" nut="Nhận bảo hành" dong={dong}>
      <Luoi>
        <O f={f} o="xeId" nhan="Biển số" batBuoc kieu="chon" luaChon={chonXe(dm.xe)} khiDoi={(v) => { datXeId(v); f.dat({ donBanId: null as never, donBanDongId: null as never }); }} tot={tra?.xe && !phieu && lichSu.length > 0 && `${tra.xe.dongXe}, ${tra.khach?.ten ?? ''}`} />
        <O f={f} o="donBanId" nhan="Đơn gốc" batBuoc kieu="chon" luaChon={lichSu.map((l) => ({ value: l.id, label: `${l.so}, ${thuongDau(l.dong[0]?.ten ?? '')}, ${dinhDangNgay(l.ngay)}` }))} khiDoi={chonDon} tot={conHan && viec?.denNgay && `Còn bảo hành đến ${dinhDangNgay(viec.denNgay)}`} canhBao={hetHan} />
        <O f={f} o="donBanDongId" nhan="Hạng mục lỗi" batBuoc kieu="chon" luaChon={(don?.dong ?? []).map((d) => ({ value: d.id, label: d.ten }))} />
        <O f={f} o="loiGi" nhan="Lỗi thế nào" batBuoc />
        <O f={f} o="tepIds" nhan="Ảnh chỗ lỗi" batBuoc rong={2} con={(p) => <TaiTep id={p.id} ds={tep} nhanFile="image/*" doi={(ds) => { datTep(ds); f.dat({ tepIds: ds.map((t) => t.id) }); }} />} />
        <O f={f} o="aiChiu" nhan="Ai chịu chi phí" batBuoc kieu="chon" luaChon={tuBang(AI_CHIU)} />
        {f.gt.aiChiu !== 'khach' && <O f={f} o="thoId" nhan="Thợ làm lại" kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} chon={{ allowClear: true }} />}
      </Luoi>
      {f.gt.aiChiu && (
        <KhoiKq>
          <Dong a="Khách phải trả" b={f.gt.aiChiu === 'khach' ? 'Theo báo giá mới' : '0 đ'} />
          <Dong a="Giá vốn làm lại" b={f.gt.aiChiu === 'khach' ? 'Tính vào đơn mới' : 'Tính vào chi phí bảo hành'} />
          {f.gt.aiChiu === 'ncc' && <Dong a="Đòi lại nhà cung cấp" b="Ghi ở Công nợ khi họ nhận" />}
        </KhoiKq>
      )}
    </HopForm>
  );
}

export function FormTraXe({ t, dong }: { t: Pick<TiepNhanXem, 'id' | 'so' | 'bienSo' | 'baoGia'>; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtTraXe,
    dau: { id: t.id, lyDo: null as never, ghiChu: '' },
    duong: '/tiep-nhan/tra-xe',
    xong: () => { notification.success({ title: `Đã trả xe ${t.bienSo}`, description: `Phiếu ${t.so} đóng lại.` }); dong(); },
  });
  const dangLam = t.baoGia.filter((b) => b.trangThai === 'da_duyet');
  return (
    <HopForm f={f} ten={`Trả xe ${t.bienSo}, phiếu ${t.so}`} nut="Trả xe" lam="trả" dong={dong} rong={520}>
      <Typography.Text>Dùng khi khách lấy xe về mà không có đơn bán. Xe đã sửa xong thì giao xe từ đơn bán.</Typography.Text>
      {dangLam.length > 0 && <Typography.Text style={{ color: MAU.cam }}>Báo giá {dangLam.map((b) => b.so).join(', ')} khách đã duyệt. Trả xe không hủy báo giá này.</Typography.Text>}
      <O f={f} o="lyDo" nhan="Lý do trả xe" batBuoc kieu="chon" luaChon={tuDs(LY_DO_TRA_XE)} />
      <O f={f} o="ghiChu" nhan="Ghi rõ thêm" />
    </HopForm>
  );
}

const TEN_TT = { dang_o_xuong: 'Đang ở xưởng', da_giao: 'Đã giao xe', da_tra: 'Đã trả xe' };
export function NganTiepNhan({ id, dong, traXe }: { id: number; dong: () => void; traXe: (t: TiepNhanXem) => void }) {
  const { data: t } = useQuery({ queryKey: ['tiep-nhan', 'chi-tiet', id], queryFn: () => lay<TiepNhanDayDu>(`/tiep-nhan/chi-tiet?id=${id}`) });
  const di = useNavigate();
  const anh = (goc: GocChup) => t?.tep.find((x) => x.nhom === goc);
  const hong = t?.tep.filter((x) => x.nhom === 'hong') ?? [];
  const mo = t?.trangThai === 'dang_o_xuong';
  return (
    <Drawer open size={620} title={t ? `Phiếu tiếp nhận ${t.so}` : 'Phiếu tiếp nhận'} loading={!t} onClose={dong}
      footer={t && (
        <Flex gap={8} justify="flex-end" wrap>
          <Button href={`/in/bien-nhan/${t.id}`} target="_blank">In biên nhận</Button>
          {mo && <Button onClick={() => traXe(t)}>Trả xe</Button>}
          {mo && <Button type="primary" onClick={() => void di(`/bao-gia/lap?bien=${t.bienSo}`)}>Lập báo giá</Button>}
        </Flex>
      )}>
      {t && (
        <Flex vertical gap={16}>
          <Descriptions column={1} size="small" items={[
            { key: 'xe', label: 'Xe', children: <Flex gap={8} align="center"><BienSo so={t.bienSo} />{t.dongXe}{t.namSx ? ` ${t.namSx}` : ''}</Flex> },
            { key: 'k', label: 'Khách', children: `${t.khach}, ${dinhDangDienThoai(t.dienThoai)}` },
            { key: 'tt', label: 'Trạng thái', children: `${TEN_TT[t.trangThai]}${t.dongLuc ? `, ${dinhDangLuc(t.dongLuc)}` : ''}${t.lyDoTra ? `. ${t.lyDoTra}` : ''}` },
            { key: 'luc', label: 'Nhận lúc', children: dinhDangLuc(t.luc) },
            { key: 'km', label: 'Số km', children: `${dinhDangSo(t.soKm)} km` },
            ...(t.mucXang ? [{ key: 'x', label: 'Mức xăng', children: MUC_XANG[t.mucXang as keyof typeof MUC_XANG] }] : []),
            ...(t.henTra ? [{ key: 'h', label: 'Hẹn trả xe', children: dinhDangNgayGio(t.henTra) }] : []),
            { key: 'yc', label: 'Yêu cầu của khách', children: t.yeuCau },
            { key: 'd', label: 'Đồ khách để lại', children: t.doDeLai ?? 'Không có' },
            { key: 'kt', label: 'Đã kiểm tra', children: t.kiemTra.join(', ') || 'Chưa đánh dấu' },
          ]} />
          {t.tep.some((x) => x.nhom && x.nhom !== 'hong') && <div><b>Ảnh xe lúc nhận</b><Flex gap={12} wrap style={{ marginTop: 8 }}>{(Object.keys(GOC_CHUP) as GocChup[]).map((g) => { const x = anh(g); return x && <Flex key={g} vertical align="center" gap={4}><XemTep tep={x} rong={120} /><span>{GOC_CHUP[g]}</span></Flex>; })}</Flex></div>}
          {hong.length > 0 && <div><b>Ảnh chỗ hỏng</b><Flex gap={12} wrap style={{ marginTop: 8 }}>{hong.map((x) => <XemTep key={x.id} tep={x} rong={120} />)}</Flex></div>}
        </Flex>
      )}
    </Drawer>
  );
}

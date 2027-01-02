import { AI_CHIU, CAU_BAN, CAU_DOI_NGAY, dinhDangDienThoai, dinhDangLuc, dinhDangNgay, dinhDangNgayGio, dinhDangSo, KHOA_XE, lucTu, ngayGioCua, QtNhanBaoHanh, QtSuaGioVao, thuongDau, TRANG_THAI_NHAN } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Descriptions, Drawer, Flex } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { lay, type Tep } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonXe, type DanhMuc, tuBang } from '../../chung/danhMuc.ts';
import { BienSo, Dong, KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { loiPin, OMatKhauDoiNgay } from '../../chung/matKhau6So.tsx';
import { bayGio, usePhien } from '../../chung/phien.tsx';
import { TaiTep, XemTep } from '../../chung/TaiTep.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import type { LichSuSua, TiepNhanDayDu, TraBien } from './chung.tsx';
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
    dau: { xeId: xeId ?? (null as never), donBanId: null as never, donBanDongId: null as never, loiGi: '', aiChiu: null as never, tepIds: [] },
    duong: '/tiep-nhan/nhan-bao-hanh',
    doi: (gt) => ({ ...gt, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => ({ xeId: Boolean(gt.xeId && tra?.xe) && (phieu ? CAU_BAN.dangOXuong(phieu.so) : !lichSu.length && 'Xe này chưa sửa ở gara') }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã nhận bảo hành, phiếu ${kq.so}`, description: dl.aiChiu === 'khach' ? 'Khách trả tiền nên lập báo giá như bình thường.' : 'Làm xong thì cho xe ra, không cần đơn bán.' });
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
        <O f={f} o="tepIds" nhan="Ảnh chỗ lỗi" rong={2} con={(p) => <TaiTep anhXe id={p.id} ds={tep} nhanFile="image/*" doi={(ds) => { datTep(ds); f.dat({ tepIds: ds.map((t) => t.id) }); }} />} />
        <O f={f} o="aiChiu" nhan="Ai chịu chi phí" batBuoc kieu="chon" luaChon={tuBang(AI_CHIU)} />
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

/** Phiếu nhập sau khi xe đã vào thì sửa lại ngày giờ cho đúng. Phải có mật khẩu 6 số. */
function FormSuaGioVao({ t, dong }: { t: TiepNhanDayDu; dong: () => void }) {
  const { notification } = App.useApp();
  const cu = ngayGioCua(t.luc);
  const f = useBieuMau<typeof QtSuaGioVao, { id: number; so: string }>({
    schema: QtSuaGioVao,
    dau: { id: t.id, luc: cu, matKhau: '' },
    duong: '/tiep-nhan/sua-gio-vao',
    kiemThem: (gt) => ({
      luc: Boolean(gt.luc) && (gt.luc === cu ? CAU_DOI_NGAY.nhuCu : lucTu(gt.luc) > bayGio() ? CAU_BAN.chuaToiGio : t.dongLuc !== null && lucTu(gt.luc) > t.dongLuc && CAU_DOI_NGAY.sauGioRa(dinhDangLuc(t.dongLuc))),
      matKhau: loiPin(gt, true),
    }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã sửa giờ vào của ${kq.so}`, description: `Xe ${t.bienSo} vào lúc ${dinhDangNgayGio(dl.luc)}.` });
      dong();
    },
  });
  return (
    <HopForm f={f} ten={`Sửa giờ vào, xe ${t.bienSo}`} nut="Lưu giờ vào" dong={dong} rong={560}>
      <Luoi>
        <O f={f} o="luc" nhan="Vào lúc" batBuoc kieu="ngayGio" goiY={`Đang ghi ${dinhDangNgayGio(cu)}`} />
        <OMatKhauDoiNgay f={f} />
      </Luoi>
    </HopForm>
  );
}

export function NganTiepNhan({ id, dong, choRa }: { id: number; dong: () => void; choRa: (id: number) => void }) {
  const { data: t } = useQuery({ queryKey: ['tiep-nhan', 'chi-tiet', id], queryFn: () => lay<TiepNhanDayDu>(`/tiep-nhan/chi-tiet?id=${id}`) });
  const di = useNavigate();
  const mo = t?.trangThai === 'dang_o_xuong';
  const [suaGio, datSuaGio] = useState(false);
  return (
    <Drawer open size={620} title={t ? `Phiếu tiếp nhận ${t.so}` : 'Phiếu tiếp nhận'} loading={!t} onClose={dong}
      footer={t && (
        <Flex gap={8} justify="flex-end" wrap>
          <NutKhoa khoa={!mo && KHOA_XE.daRa} onClick={() => choRa(t.id)}>Cho xe ra</NutKhoa>
          {mo && <Button type="primary" onClick={() => void di(`/bao-gia/lap?bien=${t.bienSo}`)}>Lập báo giá</Button>}
        </Flex>
      )}>
      {t && (
        <Flex vertical gap={16}>
          <Descriptions column={1} size="small" items={[
            { key: 'xe', label: 'Xe', children: <Flex gap={8} align="center"><BienSo so={t.bienSo} />{t.dongXe}</Flex> },
            { key: 'k', label: 'Khách', children: `${t.khach}, ${dinhDangDienThoai(t.dienThoai)}` },
            { key: 'tt', label: 'Trạng thái', children: `${TRANG_THAI_NHAN[t.trangThai]}${t.dongLuc ? `, ${dinhDangLuc(t.dongLuc)}` : ''}${t.lyDoTra ? `. ${t.lyDoTra}` : ''}` },
            { key: 'luc', label: 'Nhận lúc', children: <Flex gap={8} align="center">{dinhDangLuc(t.luc)}<Button size="small" onClick={() => datSuaGio(true)}>Sửa giờ vào</Button></Flex> },
            { key: 'km', label: 'Số km', children: t.soKm === null ? 'Chưa ghi' : `${dinhDangSo(t.soKm)} km` },
            ...(t.soKhung ? [{ key: 'kh', label: 'Số khung', children: t.soKhung }] : []),
            ...(t.henXong ? [{ key: 'h', label: 'Hẹn xong', children: dinhDangNgayGio(t.henXong) }] : []),
            { key: 'v', label: 'Việc cần sửa', children: t.viec.length ? t.viec.map(thuongDau).join(', ') : 'Chưa có báo giá' },
          ]} />
          {t.tep.length > 0 && <div><b>Ảnh chỗ lỗi</b><Flex gap={12} wrap style={{ marginTop: 8 }}>{t.tep.map((x) => <XemTep key={x.id} tep={x} rong={120} />)}</Flex></div>}
        </Flex>
      )}
      {t && suaGio && <FormSuaGioVao t={t} dong={() => datSuaGio(false)} />}
    </Drawer>
  );
}

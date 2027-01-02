import { CAU, CAU_DOI_NGAY, CAU_THU, dinhDangLuc, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, gioCua, LY_DO_HUY_THU, ngayCua, QtDoiNgayThu, QtSuaPhieu, thuongDau } from '@garapro/core';
import { Alert, App, Button, Drawer, Flex, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { type DanhMuc, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Dong, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { loiPin, OMatKhauDoiNgay } from '../../chung/matKhau6So.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { HopHuy } from '../quy/form.tsx';
import { type ChiTietPhieu, chonNhomTay, usePhieu, DUONG_CHI } from './chung.tsx';

/** Chi tiết một phiếu: ai cũng xem được đã đổi những số nào, chỉ sửa được lý do, nhóm, người nhận và ảnh. */
export function NganPhieu({ id, dong }: { id: number; dong: () => void }) {
  const { data: p, error } = usePhieu(id);
  const { data: dm } = useDanhMuc();
  const { notification } = App.useApp();
  const [mo, datMo] = useState<'huy' | 'sua' | 'ngay' | null>(null);
  const di = useNavigate();
  const gui = useGui();
  if (!p || !dm) return <Drawer open size={520} title={error?.message ?? 'Phiếu thu chi'} onClose={dong} loading={!error} />;
  const thu = p.chieu === 'thu';
  const huy = p.trangThai === 'da_huy';
  const tuTao = p.nguonLoai !== 'phieu';
  const viSaoHuy = huy ? CAU_THU.daHuy : tuTao ? CAU_THU.huyGoc : p.daChot && CAU_THU.daChotSo;
  const viSaoSua = huy ? CAU_THU.daHuy : tuTao ? CAU_THU.huyGoc : p.daChot && CAU_THU.daChotSo;
  const themAnh = async (ids: number[]) => {
    const kq = await gui('/thu-chi/them-anh', { id: p.id, tepIds: ids });
    if (kq) notification.success({ title: `Đã thêm ảnh vào ${p.so}` });
  };
  return (
    <Drawer open size={520} title={`${thu ? 'Phiếu thu' : 'Phiếu chi'} ${p.so}`} onClose={dong}
      footer={
        <Flex gap={8} justify="flex-end" wrap>
          <NutKhoa nguyHiem khoa={viSaoHuy} onClick={() => datMo('huy')}>Hủy phiếu</NutKhoa>
          {tuTao && p.goc && <Button onClick={() => void di(p.goc as string)}>Mở chứng từ gốc</Button>}
          <NutKhoa khoa={huy ? CAU_THU.daHuy : CAU_THU.saiTien} onClick={() => undefined}>Sửa số tiền</NutKhoa>
          {thu && ['phieu', 'don_ban'].includes(p.nguonLoai) && <NutKhoa khoa={huy ? CAU_THU.daHuy : p.daChot && CAU_THU.daChotSo} onClick={() => datMo('ngay')}>Đổi ngày thu</NutKhoa>}
          <NutKhoa khoa={viSaoSua} onClick={() => datMo('sua')}>Sửa nội dung</NutKhoa>
          <NutKhoa chinh khoa={huy && CAU_THU.daHuy} onClick={() => window.open(`/in/phieu/${p.id}`, '_blank')}>{thu ? 'In phiếu thu' : 'In phiếu chi'}</NutKhoa>
        </Flex>
      }>
      <Flex vertical gap={20}>
        {p.daChot && !huy && (
          <Alert type="warning" showIcon title={`Ngày ${dinhDangNgayNgan(p.ngay)} đã chốt sổ`} description={<><div>Phiếu {p.so} thuộc ngày đã chốt nên không sửa được. Có thể lập phiếu điều chỉnh ở ngày hôm nay, hoặc nhờ kế toán mở khóa.</div><Flex gap={8} style={{ marginTop: 8 }}><Button size="small" onClick={() => void di(`/so-ngay/${p.ngay}`)}>Mở sổ ngày</Button><Button size="small" onClick={() => void di(thu ? '/quy-tien/thu-chi?thu=1' : DUONG_CHI)}>Lập phiếu điều chỉnh</Button></Flex></>} />
        )}
        <div>
          <Typography.Text type="secondary">{thu ? 'Số tiền thu' : 'Số tiền chi'}</Typography.Text>
          <Flex gap={12} align="center"><span style={{ fontSize: 28, fontWeight: 600, color: huy ? MAU.xam : thu ? MAU.xanh : MAU.do, textDecoration: huy ? 'line-through' : undefined }}>{thu ? '+' : '-'}{dinhDangTien(p.soTien)}</span>{huy && <Tag>Đã hủy</Tag>}</Flex>
        </div>
        <div>
          <Dong a="Thời gian" b={ngayCua(p.luc) === p.ngay ? `${dinhDangNgay(p.ngay)}, ${gioCua(p.luc)}` : dinhDangNgay(p.ngay)} />
          <Dong a={thu ? 'Thu vào quỹ' : 'Trả từ quỹ'} b={p.quy} />
          {p.dong.length === 1 && <Dong a={thu ? 'Nhóm thu' : 'Nhóm chi'} b={p.dong[0]?.nhom} />}
          {p.doiTuong && <Dong a={thu ? 'Người nộp' : 'Người nhận'} b={p.doiTuong} />}
          <Flex justify="space-between" gap={16} style={{ padding: '5px 0' }}><span>Lý do</span><span style={{ textAlign: 'right' }}>{p.dienGiai}</span></Flex>
          {p.bienSo && <Dong a="Tính vào xe" b={p.bienSo} />}
          {p.maGiaoDich && <Dong a="Mã giao dịch" b={p.maGiaoDich} />}
          <Dong a="Người lập" b={p.nguoi} />
        </div>
        {p.dong.length > 1 && <Bang<ChiTietPhieu['dong'][number]> dataSource={p.dong} size="small" columns={[{ title: 'Nhóm chi', dataIndex: 'nhom' }, { title: 'Nội dung', dataIndex: 'noiDung' }, cotTien('Số tiền', (d) => d.soTien)]} />}
        <div>
          <b>Ảnh chứng từ</b>
          <div style={{ marginTop: 8 }}>
            {!huy ? <TaiTepMoi tep={p.tep} them={themAnh} /> : p.tep.length ? <TaiTep ds={p.tep} doi={() => undefined} khoa /> : <Typography.Text type="secondary">Không có ảnh</Typography.Text>}
            {p.thieuAnh && <span style={{ color: MAU.cam, fontSize: 13 }}>Chưa có ảnh</span>}
          </div>
        </div>
        {!huy && (
          <div>
            <b>Phiếu này đã thay đổi những gì</b>
            <Flex vertical gap={4} style={{ marginTop: 8 }}>{p.thayDoi.map((c) => <span key={c}>{c}</span>)}</Flex>
          </div>
        )}
        <div>
          <b>Lịch sử</b>
          <Flex vertical gap={4} style={{ marginTop: 8 }}>{p.lichSu.map((l) => <span key={`${l.luc}-${l.cau}`}>{dinhDangLuc(l.luc)}, {l.cau}</span>)}</Flex>
        </div>
      </Flex>
      {mo === 'huy' && (
        <HopHuy duong="/thu-chi/huy" id={p.id} ten={`Hủy ${p.so}?`} nut="Hủy phiếu" dsLyDo={LY_DO_HUY_THU} dong={() => datMo(null)}>
          <Flex vertical gap={4}>
            <span>{p.so}{p.doiTuong ? `, ${p.doiTuong}` : ''}, {dinhDangTien(p.soTien)}. {p.dienGiai}</span>
            <span>{p.quy} {thu ? 'giảm' : 'tăng lại'} {dinhDangTien(p.soTien)}.</span>
            {p.coNo && <span>Công nợ của khoản này trở lại như trước.</span>}
            <span>Số phiếu {p.so} giữ lại, ghi Đã hủy.</span>
          </Flex>
        </HopHuy>
      )}
      {mo === 'ngay' && <FormDoiNgayThu p={p} dong={() => datMo(null)} />}
      {mo === 'sua' && <FormSuaPhieu p={p} dm={dm} dong={() => datMo(null)} />}
    </Drawer>
  );
}

/** Ảnh cũ chỉ xem, ảnh mới tải lên là gắn vào phiếu ngay. */
function TaiTepMoi({ tep, them }: { tep: ChiTietPhieu['tep']; them: (ids: number[]) => Promise<void> }) {
  return (
    <Flex vertical gap={8}>
      {tep.length > 0 && <TaiTep ds={tep} doi={() => undefined} khoa />}
      <TaiTep ds={[]} doi={(ds) => { if (ds.length) void them(ds.map((t) => t.id)); }} />
    </Flex>
  );
}

/** Ghi sổ sau ngày khách trả thì đổi lại cho đúng ngày. Phải có mật khẩu 6 số. */
function FormDoiNgayThu({ p, dong }: { p: ChiTietPhieu; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtDoiNgayThu, { so: string; ngay: string }>({
    schema: QtDoiNgayThu,
    dau: { id: p.id, ngay: p.ngay, matKhau: '' },
    duong: '/thu-chi/doi-ngay',
    kiemThem: (gt) => ({ ngay: gt.ngay === p.ngay ? CAU_DOI_NGAY.nhuCu : gt.ngay > homNay && CAU.chuaToi, matKhau: loiPin(gt, true) }),
    xong: (kq) => {
      notification.success({ title: `Đã đổi ngày thu ${kq.so}`, description: `Ngày thu ${dinhDangNgay(kq.ngay)}. Số tiền và quỹ giữ nguyên.` });
      dong();
    },
  });
  return (
    <HopForm f={f} ten={`Đổi ngày thu ${p.so}`} nut="Lưu ngày thu" dong={dong} rong={560}>
      <Luoi>
        <O f={f} o="ngay" nhan="Ngày thu" batBuoc kieu="ngay" goiY={`Đang ghi ${dinhDangNgay(p.ngay)}`} />
        <OMatKhauDoiNgay f={f} />
      </Luoi>
      <Typography.Text type="secondary">Số tiền {dinhDangTien(p.soTien)} và quỹ {thuongDau(p.quy)} giữ nguyên. Sổ quỹ và báo cáo của hai ngày tính lại theo ngày mới.</Typography.Text>
    </HopForm>
  );
}

function FormSuaPhieu({ p, dm, dong }: { p: ChiTietPhieu; dm: DanhMuc; dong: () => void }) {
  const { notification } = App.useApp();
  const thu = p.chieu === 'thu';
  const nhieu = p.dong.length > 1;
  const f = useBieuMau({
    schema: QtSuaPhieu,
    dau: { id: p.id, doiTuong: p.doiTuong ?? '', lyDo: p.dienGiai, dong: p.dong.map((d) => ({ id: d.id, nhomId: d.nhomId, noiDung: d.noiDung })) },
    duong: '/thu-chi/sua',
    xong: () => {
      notification.success({ title: `Đã sửa nội dung ${p.so}`, description: 'Số tiền và quỹ giữ nguyên.' });
      dong();
    },
  });
  // Phiếu gắn công nợ thì nhóm do phần mềm chọn, không đổi được. Nhóm cũ đã ngừng dùng vẫn hiện để giữ nguyên.
  const nhom = (i: number) => {
    const d = p.dong[i];
    const ds = chonNhomTay(dm, p.chieu);
    return d && !ds.some((n) => n.value === d.nhomId) ? [{ value: d.nhomId, label: d.nhom }, ...ds] : ds;
  };
  const oNhom = (i: number, anNhan: boolean) => <O f={f} o={`dong.${i}.nhomId`} nhan={thu ? 'Nhóm thu' : 'Nhóm chi'} batBuoc anNhan={anNhan} kieu="chon" luaChon={nhom(i)} khoa={p.coNo} goiY={p.coNo && CAU_THU.nhomGiu} />;
  return (
    <HopForm f={f} ten={`Sửa nội dung ${p.so}`} nut="Lưu thay đổi" dong={dong} rong={nhieu ? 760 : 560}>
      <Luoi>
        <O f={f} o="doiTuong" nhan={thu ? 'Người nộp' : 'Người nhận'} />
        {!nhieu && oNhom(0, false)}
        <O f={f} o="lyDo" nhan="Lý do" batBuoc rong={2} />
      </Luoi>
      {nhieu && <BangNhap f={f} cot={[{ ten: 'Nhóm chi', rong: 210, o: (i) => oNhom(i, true) }, { ten: 'Nội dung', o: (i) => <O f={f} o={`dong.${i}.noiDung`} nhan="Nội dung" anNhan /> }, { ten: 'Số tiền', rong: 130, phai: true, o: (i) => dinhDangTien(p.dong[i]?.soTien ?? 0) }]} />}
      <Typography.Text type="secondary">Số tiền {dinhDangTien(p.soTien)}, quỹ {thuongDau(p.quy)} không sửa được. {CAU_THU.saiTien}</Typography.Text>
    </HopForm>
  );
}

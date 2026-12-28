import {
  CACH_XAC_NHAN, CAU_BAN, chiSo, cong, dinhDangDienThoai, dinhDangSo, dinhDangSoLuong, dinhDangTien, KHI_BO, lucTu, LY_DO_BO, LY_DO_TU_CHOI, ngayGioCua, phanTram, QtDatCoc, QtDoiHang, QtDuyet, QtHoanCoc, QtTuChoi, thuongDau, tinGuiBaoGia, tinPhatSinh,
} from '@garapro/core';
import { PrinterOutlined, SendOutlined } from '@ant-design/icons';
import { Alert, App, Button, Checkbox, Drawer, Flex, Input, Modal, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { Tep } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { OChonHang } from '../../chung/chonHang.tsx';
import { chonQuySoDu, type DanhMuc, tuBang, tuDs } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, Cau, Dong, KhoiKq, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { bayGio, usePhien } from '../../chung/phien.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { type BanBg, type ChiTietBg, type Coc, dongDuyet } from './chung.tsx';

/** Chép chữ vào bộ nhớ tạm. Máy khác mở bằng địa chỉ http nên không có navigator.clipboard, phải dùng cách cũ. */
async function chepChu(s: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch {
    const o = document.createElement('textarea');
    o.value = s;
    o.style.position = 'fixed';
    document.body.append(o);
    o.select();
    const duoc = document.execCommand('copy');
    o.remove();
    return duoc;
  }
}
/** Phần mềm chỉ chép lời nhắn và mở đúng người trên Zalo, không tự gửi. */
export function useMoZalo() {
  const { message } = App.useApp();
  return async (dienThoai: string, tin: string) => {
    const duoc = await chepChu(tin);
    window.open(`https://zalo.me/${chiSo(dienThoai)}`, '_blank', 'noopener');
    void message.info(duoc ? 'Đã chép lời nhắn. Vào Zalo bấm Dán rồi gửi.' : 'Chưa chép được lời nhắn. Bôi đen nội dung tin rồi chép tay.');
  };
}
const loiSo = (s: string) => { const n = chiSo(s).length; return n === 10 && chiSo(s).startsWith('0') ? null : n < 10 ? `Mới có ${n} số, cần đủ 10 số` : 'Số điện thoại cần đủ 10 số, bắt đầu bằng 0'; };

/** Lời nhắn soạn sẵn, sửa được, gửi qua Zalo. */
export function HopTinZalo({ ten, dienThoai, tin, dong }: { ten: string; dienThoai: string | null; tin: string; dong: () => void }) {
  const [nd, datNd] = useState(tin);
  const [so, datSo] = useState(dinhDangDienThoai(dienThoai));
  const mo = useMoZalo();
  const loi = loiSo(so);
  return (
    <Modal open width={560} title={ten} onCancel={dong}
      footer={<Flex gap={8} justify="flex-end"><Button onClick={dong}>Đóng</Button><Button type="primary" icon={<SendOutlined aria-hidden />} disabled={Boolean(loi)} onClick={() => void mo(so, nd)}>Mở Zalo để gửi</Button></Flex>}>
      <Flex vertical gap={12} style={{ paddingTop: 8 }}>
        <label>Zalo, điện thoại<Input value={so} status={loi ? 'error' : ''} onChange={(e) => datSo(e.target.value)} style={{ marginTop: 6 }} />{loi && <Cau>{loi}</Cau>}</label>
        <label>Nội dung tin<Input.TextArea rows={5} value={nd} onChange={(e) => datNd(e.target.value)} style={{ marginTop: 6 }} /></label>
        <Typography.Text type="secondary">Phần mềm chỉ mở Zalo với nội dung có sẵn, không tự gửi thay bạn.</Typography.Text>
      </Flex>
    </Modal>
  );
}

type NguoiNhan = { ma: string; ten: string; vi: string; so: string; chon: boolean };
/** Gửi báo giá hoặc phần phát sinh cho khách. Gửi xong bấm Đã gửi thì phiếu mới chuyển trạng thái. */
export function NganGui({ d, ban, dong }: { d: ChiTietBg; ban: BanBg; dong: () => void }) {
  const { gara } = usePhien();
  const { notification } = App.useApp();
  const gui = useGui();
  const mo = useMoZalo();
  const laPs = ban.loai === 'phat_sinh';
  const chia = !laPs ? d.tien.chia : null;
  const tenGara = gara?.ten ?? 'gara';
  const [ds, datDs] = useState<NguoiNhan[]>([
    ...(d.hoSo && ban.dong.some((x) => x.aiTra === 'bao_hiem') ? [{ ma: 'bh', ten: d.hoSo.giamDinh ?? d.hoSo.congTy, vi: 'Duyệt phần bảo hiểm', so: dinhDangDienThoai(d.hoSo.dienThoaiGiamDinh ?? d.hoSo.dienThoaiCongTy), chon: true }] : []),
    { ma: 'khach', ten: d.chuXe.ten, vi: d.hoSo ? 'Duyệt phần khách trả' : 'Duyệt báo giá', so: dinhDangDienThoai(d.chuXe.dienThoai), chon: true },
  ]);
  const [tin, datTin] = useState(
    laPs
      ? tinPhatSinh({ ten: d.chuXe.ten, so: d.so, moTa: ban.moTa ?? '', them: ban.tien.tong, tong: d.tien.tong + ban.tien.tong, tenGara })
      : tinGuiBaoGia({ ten: d.chuXe.ten, so: d.so, bienSo: d.bienSo, tong: ban.tien.tong, phanKhach: chia?.khach ?? null, hieuLuc: d.hieuLuc, tenGara }),
  );
  const [daBam, datDaBam] = useState(false);
  const [dang, datDang] = useState(false);
  const chon = ds.filter((n) => n.chon);
  const loi = chon.flatMap((n) => { const c = loiSo(n.so); return c ? [{ ...n, cau: c }] : []; });
  const sua = (ma: string, doi: Partial<NguoiNhan>) => datDs(ds.map((n) => (n.ma === ma ? { ...n, ...doi } : n)));
  const anh = [...(laPs ? ban.tep : d.tep.hong)].filter((t) => t.kieu.startsWith('image/'));
  const xong = async () => {
    datDang(true);
    const kq = await gui('/bao-gia/gui', { id: d.id, banId: ban.id, nguoiNhan: chon.map((n) => n.ten) }).finally(() => datDang(false));
    if (!kq) return;
    notification.success({ title: laPs ? 'Đã ghi là gửi báo phát sinh' : `Đã ghi là gửi ${d.so}`, description: 'Phiếu chuyển sang Chờ khách duyệt.' });
    dong();
  };
  const tenPhieu = laPs ? `phát sinh của ${d.so}` : `báo giá ${d.so}`;
  return (
    <Drawer open size={640} title={`Gửi ${tenPhieu}`} onClose={dong}
      footer={
        <Flex gap={8} justify="flex-end" wrap>
          <Button icon={<PrinterOutlined aria-hidden />} href={`/in/bao-gia/${d.id}?ban=${ban.id}`} target="_blank">In</Button>
          <Button href={`/in/bao-gia/${d.id}?ban=${ban.id}&pdf=1`} target="_blank">Tải PDF</Button>
          <Button icon={<SendOutlined aria-hidden />} onClick={() => { datDaBam(true); if (!loi.length && chon.length) for (const n of chon) void mo(n.so, tin); }}>Mở Zalo để gửi</Button>
          <Button type="primary" loading={dang} onClick={() => { datDaBam(true); if (chon.length) void xong(); }}>Đã gửi</Button>
        </Flex>
      }>
      <Flex vertical gap={16}>
        {daBam && loi.length > 0 && <Alert type="error" showIcon title={`Chưa gửi được, còn ${loi.length} chỗ cần sửa`} description={loi.map((n) => `Điện thoại ${n.ma === 'khach' ? 'chủ xe' : 'giám định viên'}`).join(', ')} />}
        {daBam && !chon.length && <Alert type="error" showIcon title="Chọn người nhận" />}
        <Bang<NguoiNhan> rowKey="ma" dataSource={ds}
          columns={[
            { title: '', width: 40, render: (_, n) => <Checkbox aria-label={`Gửi cho ${n.ten}`} checked={n.chon} onChange={(e) => sua(n.ma, { chon: e.target.checked })} /> },
            { title: 'Người nhận', render: (_, n) => <b>{n.ten}</b> },
            { title: 'Để làm gì', dataIndex: 'vi' },
            { title: 'Zalo, điện thoại', width: 200, render: (_, n) => { const c = n.chon && (daBam || n.so) ? loiSo(n.so) : null; return <div><Input aria-label={`Điện thoại của ${n.ten}`} value={n.so} status={c ? 'error' : ''} onChange={(e) => sua(n.ma, { so: e.target.value })} />{c && <Cau>{c}</Cau>}</div>; } },
          ]} />
        <label>Nội dung tin, sửa được<Input.TextArea rows={6} value={tin} onChange={(e) => datTin(e.target.value)} style={{ marginTop: 6 }} /></label>
        <Flex vertical gap={4}>
          <b>File gửi kèm</b>
          <span>{laPs ? 'Phần phát sinh' : `Báo giá ${d.so}`} dạng PDF: bấm Tải PDF rồi thả vào Zalo.</span>
          {anh.length > 0 && <span>{anh.length} ảnh hư hỏng: mở ở khối Ảnh hư hỏng của phiếu.</span>}
          <Cau k="tot">Bản gửi khách không có giá vốn, tồn kho và ghi chú nội bộ.</Cau>
        </Flex>
        <Alert type="info" showIcon title="Gửi xong bấm Đã gửi để phiếu chuyển sang Chờ khách duyệt." description="Phần mềm chỉ mở Zalo với nội dung có sẵn, không tự gửi thay bạn." />
      </Flex>
    </Drawer>
  );
}

export function HopTuChoi({ d, ban, dong }: { d: ChiTietBg; ban: BanBg; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtTuChoi,
    dau: { id: d.id, banId: ban.id, lyDo: null as never, ghiChu: '' },
    duong: '/bao-gia/tu-choi',
    xong: () => { notification.success({ title: ban.loai === 'phat_sinh' ? 'Đã ghi khách từ chối phần phát sinh' : `Đã ghi khách từ chối ${d.so}`, description: ban.loai === 'phat_sinh' ? 'Gara làm tiếp phần đã duyệt.' : 'Kho và quỹ không đổi.' }); dong(); },
  });
  return (
    <HopForm f={f} ten={ban.loai === 'phat_sinh' ? 'Khách từ chối phần phát sinh' : `Khách từ chối ${d.so}`} nut="Ghi khách từ chối" dong={dong} rong={520} nguyHiem>
      <O f={f} o="lyDo" nhan="Vì sao khách từ chối" batBuoc kieu="chon" luaChon={tuDs(LY_DO_TU_CHOI)} />
      <O f={f} o="ghiChu" nhan="Ghi rõ thêm" />
    </HopForm>
  );
}

/** Khách trả lời từng hạng mục. Xong thì giữ hàng, giao việc cho thợ, nhận cọc nếu có. */
export function HopDongY({ d, dm, ban, dong }: { d: ChiTietBg; dm: DanhMuc; ban: BanBg; dong: () => void }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>([]);
  const [luc] = useState(() => ngayGioCua(bayGio()));
  const laPs = ban.loai === 'phat_sinh';
  const f = useBieuMau<typeof QtDuyet, { id: number; tong: number; thieu: unknown[]; coc: { phieuId: number; so: string } | null }>({
    schema: QtDuyet,
    dau: {
      id: d.id, banId: ban.id, dong: ban.dong.map((x) => ({ id: x.id, dongY: true, lyDoBo: null })), cach: null as never, nguoi: '', luc, henXong: ban.henXong ?? d.henXong, tepIds: [],
      coc: laPs ? null : { soTien: 0, quyId: null, maGiaoDich: '', khiBo: null },
    },
    duong: '/bao-gia/duyet',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => ({
      tepIds: gt.cach && (gt.cach === 'dien_thoai' || tep.length > 0) ? undefined : gt.cach === 'ky_giay' ? 'Thêm ảnh báo giá có chữ ký' : 'Thêm ảnh chụp tin nhắn làm bằng chứng',
      luc: Boolean(gt.luc && lucTu(gt.luc) > bayGio() + 60_000) && CAU_BAN.chuaToiGio,
      henXong: Boolean(gt.henXong && lucTu(gt.henXong) <= bayGio()) && CAU_BAN.gioNayQua,
      'coc.soTien': (gt.coc?.soTien ?? 0) > tongY(gt.dong) && CAU_BAN.cocLon(tongY(gt.dong)),
      'coc.maGiaoDich': (gt.coc?.soTien ?? 0) > 0 && dm.quy.find((q) => q.id === gt.coc?.quyId)?.loai === 'ngan_hang' && !gt.coc?.maGiaoDich?.trim() && 'Nhập mã giao dịch sau khi thấy tiền về tài khoản',
    }),
    xong: (kq) => {
      notification.success({
        title: laPs ? 'Đã ghi khách đồng ý phần phát sinh' : `Khách đã đồng ý ${d.so}`,
        description: [`Tổng duyệt ${dinhDangTien(kq.tong)}.`, kq.coc && `Đã nhận cọc, ${kq.coc.so}.`, kq.thieu.length > 0 && `Còn thiếu ${kq.thieu.length} món, bấm Tạo phiếu mua ở báo giá.`].filter(Boolean).join(' '),
        ...(kq.coc ? { btn: <Button size="small" href={`/in/phieu/${kq.coc.phieuId}`} target="_blank">In phiếu thu</Button> } : {}),
      });
      dong();
      void di(kq.thieu.length ? `/bao-gia/${d.id}` : `/phan-cong?xe=${d.bienSo}`);
    },
  });
  const ds = f.gt.dong as { id: number; dongY: boolean; lyDoBo: string | null }[];
  function tongY(dongY: unknown) {
    const y = (dongY as typeof ds).filter((x) => x.dongY).map((x) => x.id);
    const hang = cong(ban.dong.filter((x) => y.includes(x.id)), (x) => thanhTienDong(x));
    return hang - phanTram(hang, ban.chietKhau);
  }
  const soY = ds.filter((x) => x.dongY).length;
  const tatCa = ds.length === soY;
  const cocSo = f.gt.coc?.soTien ?? 0;
  const nhanTep = f.gt.cach === 'ky_giay' ? 'Ảnh báo giá có chữ ký' : f.gt.cach === 'dien_thoai' ? 'Ảnh kèm theo' : 'Ảnh tin nhắn';
  const hangCong = (x: BanBg['dong'][number], y: boolean) => {
    if (!y) return 'Khách không làm';
    if (!x.hang) return 'Công thợ';
    const giu = Math.min(x.soLuong, x.hang.dungDuoc);
    return giu >= x.soLuong ? `Giữ ${dinhDangSoLuong(giu)} ${x.dvt.toLowerCase()} cho phiếu này` : giu > 0 ? `Giữ ${dinhDangSoLuong(giu)}, thiếu ${dinhDangSoLuong(x.soLuong - giu)}, cần mua` : 'Hết hàng, cần mua';
  };
  return (
    <HopForm f={f} ten={laPs ? `Ghi nhận khách đồng ý phần phát sinh, ${d.so}` : `Ghi nhận khách đồng ý, ${d.so}`} nut="Xác nhận và giao thợ" dong={dong} rong={860}>
      <div>
        <table className="bang-nhap">
          <thead><tr>
            <th style={{ width: 40 }}><Checkbox aria-label="Chọn mọi hạng mục" checked={tatCa} indeterminate={!tatCa && soY > 0} onChange={(e) => f.dat({ dong: ds.map((x) => ({ ...x, dongY: e.target.checked })) as never })} /></th>
            <th style={{ textAlign: 'left' }}>Hạng mục</th><th style={{ textAlign: 'right' }}>Thành tiền</th><th style={{ textAlign: 'left' }}>Hàng, công</th>
          </tr></thead>
          <tbody>
            {ban.dong.map((x, i) => {
              const y = ds[i]?.dongY ?? true;
              return (
                <tr key={x.id}>
                  <td><Checkbox aria-label={`Khách làm ${x.ten}`} checked={y} onChange={(e) => f.datO(`dong.${i}`, { ...ds[i], dongY: e.target.checked, lyDoBo: e.target.checked ? null : ds[i]?.lyDoBo })} /></td>
                  <td>{x.ten}{!y && <O f={f} o={`dong.${i}.lyDoBo`} nhan={`Lý do bỏ hạng mục ${i + 1}`} anNhan kieu="chon" cho="Vì sao khách không làm" luaChon={tuDs(LY_DO_BO)} />}</td>
                  <td style={{ textAlign: 'right' }}>{dinhDangSo(thanhTienDong(x))}</td>
                  <td>{hangCong(x, y)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {f.loi.dong && <Cau>{f.loi.dong}</Cau>}
      </div>
      <Flex justify="space-between" align="center"><span>Khách đồng ý {soY} trên {ds.length} hạng mục{ban.chietKhau ? ', đã trừ chiết khấu' : ''}</span><b style={{ fontSize: 18, color: MAU.lam }}>{dinhDangTien(tongY(ds))}</b></Flex>
      <Luoi cot={3}>
        <O f={f} o="cach" nhan="Khách xác nhận bằng" batBuoc kieu="chon" luaChon={tuBang(CACH_XAC_NHAN)} />
        <O f={f} o="nguoi" nhan="Người xác nhận" batBuoc />
        <O f={f} o="tepIds" nhan={nhanTep} batBuoc={f.gt.cach !== 'dien_thoai'} con={(p) => <TaiTep id={p.id} ds={tep} doi={(moi) => { datTep(moi); f.dat({ tepIds: moi.map((t) => t.id) }); }} />} />
        <O f={f} o="luc" nhan={f.gt.cach === 'dien_thoai' ? 'Giờ gọi điện' : 'Thời điểm khách trả lời'} batBuoc kieu="ngayGio" />
        {!laPs && <O f={f} o="coc.soTien" nhan="Tiền đặt cọc" kieu="tien" goiY={d.loaiKhach === 'bao_hiem' ? 'Khách bảo hiểm không cần cọc' : 'Để 0 nếu không cọc'} />}
        <O f={f} o="henXong" nhan="Hẹn xong" batBuoc kieu="ngayGio" />
        {!laPs && cocSo > 0 && (
          <>
            <O f={f} o="coc.quyId" nhan="Vào quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(dm.quy)} />
            {dm.quy.find((q) => q.id === f.gt.coc?.quyId)?.loai === 'ngan_hang' && <O f={f} o="coc.maGiaoDich" nhan="Mã giao dịch" batBuoc />}
            <O f={f} o="coc.khiBo" nhan="Khi khách bỏ không làm" batBuoc kieu="chon" luaChon={tuBang(KHI_BO)} />
          </>
        )}
      </Luoi>
      {d.hieuLuc < homNay && !laPs && <Cau>{CAU_BAN.hetHieuLuc(d.hieuLuc)}</Cau>}
    </HopForm>
  );
}
const thanhTienDong = (x: BanBg['dong'][number]) => { const t = Math.round((x.soLuong * x.donGia) / 1000); return t - phanTram(t, x.giam); };

export function HopNhanCoc({ d, dm, dong }: { d: ChiTietBg; dm: DanhMuc; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const daCoc = cong(d.cacCoc, (c) => c.con);
  const f = useBieuMau<typeof QtDatCoc, { phieuId: number; so: string }>({
    schema: QtDatCoc,
    dau: { baoGiaId: d.id, soTien: null as never, quyId: null as never, maGiaoDich: '', ngay: homNay, khiBo: null as never },
    duong: '/coc/nhan',
    hoiMayChu: true,
    kiemThem: (gt) => ({
      soTien: (gt.soTien ?? 0) + daCoc > d.tong && (daCoc ? `${CAU_BAN.cocLon(d.tong)}, đã cọc ${dinhDangTien(daCoc)}` : CAU_BAN.cocLon(d.tong)),
      maGiaoDich: dm.quy.find((q) => q.id === gt.quyId)?.loai === 'ngan_hang' && !gt.maGiaoDich?.trim() && 'Nhập mã giao dịch sau khi thấy tiền về tài khoản',
      ngay: gt.ngay > homNay && 'Ngày này chưa tới',
    }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã nhận cọc ${dinhDangTien(dl.soTien)}`, description: `Phiếu thu ${kq.so}. Tiền cọc trừ vào đơn khi thu tiền.`, btn: <Button size="small" href={`/in/phieu/${kq.phieuId}`} target="_blank">In phiếu thu</Button> });
      window.open(`/in/phieu/${kq.phieuId}`, '_blank');
      dong();
    },
  });
  const q = dm.quy.find((x) => x.id === f.gt.quyId);
  const nhan = Math.max(0, f.gt.soTien ?? 0);
  return (
    <HopForm f={f} ten="Nhận tiền đặt cọc" nut="Nhận cọc và in phiếu thu" dong={dong}>
      <O f={f} o="baoGiaId" nhan="Báo giá" batBuoc kieu="chon" khoa luaChon={[{ value: d.id, label: `${d.so}, ${dinhDangTien(d.tong)}` }]} />
      <Luoi>
        <O f={f} o="soTien" nhan="Số tiền cọc" batBuoc kieu="tien" />
        <O f={f} o="quyId" nhan="Vào quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(dm.quy)} />
        {q?.loai === 'ngan_hang' && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" batBuoc tot={Boolean(f.gt.maGiaoDich) && f.xem !== null && !f.moiLoi.maGiaoDich && 'Chưa dùng lần nào'} />}
        <O f={f} o="ngay" nhan="Ngày nhận" batBuoc kieu="ngay" />
        <O f={f} o="khiBo" nhan="Khi khách bỏ không làm" batBuoc kieu="chon" luaChon={tuBang(KHI_BO)} rong={2} />
      </Luoi>
      {nhan > 0 && q && (
        <KhoiKq>
          <Dong a={`${q.ten} tăng`} tien={nhan} />
          <Dong a={`Tiền cọc của ${d.chuXe.ten}`} tien={daCoc + nhan} />
          <Dong a="Còn phải thu khi xong xe" tien={Math.max(0, d.tong - daCoc - nhan)} />
        </KhoiKq>
      )}
    </HopForm>
  );
}

/** Hoàn tiền cọc: quỹ giảm phần hoàn, phần giữ lại thành thu nhập khác. Luôn cần chủ gara duyệt. */
export function HopHoanCoc({ coc, ten, dm, dong }: { coc: Pick<Coc, 'khoanId' | 'so' | 'con'>[]; ten: string; dm: DanhMuc; dong: () => void }) {
  const { notification } = App.useApp();
  const { laChu } = usePhien();
  const con = coc.filter((c) => c.con > 0);
  const cua = (id: unknown) => con.find((c) => c.khoanId === id);
  const hoanLai = (gt: { khoanId: unknown; khauTru?: number | null | undefined }) => (cua(gt.khoanId)?.con ?? 0) - Math.max(0, gt.khauTru ?? 0);
  const f = useBieuMau<typeof QtHoanCoc, { phieuId: number | null; so: string | null; hoan: number; choDuyet?: number }>({
    schema: QtHoanCoc,
    dau: { khoanId: con[0]?.khoanId ?? (null as never), khauTru: 0, quyId: null, maGiaoDich: '', lyDo: '' },
    duong: '/coc/hoan',
    hoiMayChu: true,
    kiemThem: (gt) => ({ khauTru: hoanLai(gt) < 0 && CAU_BAN.khauTruLon(cua(gt.khoanId)?.con ?? 0), quyId: hoanLai(gt) > 0 && !gt.quyId && 'Chọn quỹ trả tiền' }),
    xong: (kq) => {
      if (!kq.choDuyet) {
        notification.success({ title: `Đã hoàn ${dinhDangTien(kq.hoan)}`, description: kq.so ? `Phiếu chi ${kq.so}.` : 'Không có tiền ra khỏi quỹ.' });
        if (kq.phieuId) window.open(`/in/phieu/${kq.phieuId}`, '_blank');
      }
      dong();
    },
  });
  const c = cua(f.gt.khoanId);
  const hoan = Math.max(0, hoanLai(f.gt));
  const q = dm.quy.find((x) => x.id === f.gt.quyId);
  return (
    <HopForm f={f} ten="Hoàn tiền cho khách" nut="Hoàn tiền và in phiếu chi" lam="hoàn" dong={dong}>
      <O f={f} o="khoanId" nhan="Hoàn cho" batBuoc kieu="chon" luaChon={con.map((x) => ({ value: x.khoanId, label: `${ten}, cọc ${x.so}` }))} />
      <Luoi>
        <div><div style={{ height: 22, marginBottom: 6 }}>Đã nhận</div><Input disabled value={dinhDangTien(c?.con ?? 0)} aria-label="Đã nhận" /></div>
        <O f={f} o="khauTru" nhan="Khấu trừ" kieu="tien" />
        <div><div style={{ height: 22, marginBottom: 6 }}>Hoàn lại</div><Input disabled value={dinhDangTien(hoan)} aria-label="Hoàn lại" /></div>
        <O f={f} o="quyId" nhan="Trả từ quỹ" batBuoc={hoan > 0} kieu="chon" luaChon={chonQuySoDu(dm.quy)} tot={q && q.soDu >= hoan && 'Đủ tiền'} />
        {q?.loai === 'ngan_hang' && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" />}
      </Luoi>
      <O f={f} o="lyDo" nhan="Lý do" batBuoc kieu="dai" />
      {!laChu && <Typography.Text type="secondary">Hoàn tiền cần chủ gara duyệt. Bấm nút dưới rồi nhờ chủ gara nhập mật khẩu, hoặc gửi chờ duyệt.</Typography.Text>}
      {c && q && (
        <KhoiKq>
          <Dong a={`${q.ten} giảm`} tien={hoan} />
          <Dong a={`Tiền cọc của ${ten} còn`} tien={cong(con.filter((x) => x.khoanId !== c.khoanId), (x) => x.con)} />
          <Dong a={`Phiếu gốc ${c.so}`} b="Giữ nguyên, ghi thêm đã hoàn" />
        </KhoiKq>
      )}
    </HopForm>
  );
}

/** Món khách đã duyệt đang hết thì thay bằng món khác cùng đơn vị, giá với khách giữ nguyên. */
export function HopDoiHang({ d, dm, dong }: { d: ChiTietBg; dm: DanhMuc; dong: () => void }) {
  const { notification } = App.useApp();
  const ds = dongDuyet(d).filter((x) => x.matHangId);
  const thieu = ds.find((x) => d.hangThieu.some((h) => h.matHangId === x.matHangId)) ?? ds[0];
  const f = useBieuMau({
    schema: QtDoiHang,
    dau: { id: d.id, dongId: thieu?.id ?? (null as never), matHangId: null as never },
    duong: '/bao-gia/doi-hang',
    hoiMayChu: true,
    xong: () => { notification.success({ title: 'Đã đổi hàng', description: 'Giá với khách giữ nguyên.' }); dong(); },
  });
  const cu = ds.find((x) => x.id === f.gt.dongId);
  const m = dm.matHang.find((x) => x.id === f.gt.matHangId);
  return (
    <HopForm f={f} ten="Đổi hàng khác" nut="Đổi hàng" lam="đổi" dong={dong} rong={560}>
      <O f={f} o="dongId" nhan="Hàng cần đổi" batBuoc kieu="chon" luaChon={ds.map((x) => ({ value: x.id, label: `${x.ma}, ${x.ten}` }))} />
      <OChonHang f={f} o="matHangId" nhan="Đổi sang" batBuoc ds={dm.matHang.filter((x) => x.dvt === cu?.dvt)} goiY={m && `Kho còn ${dinhDangSoLuong(Math.max(0, m.ton - m.giu))}, giá vốn ${dinhDangTien(m.giaVon)}`} />
      {cu && <Dong a={`Giá với khách, ${dinhDangSoLuong(cu.soLuong)} ${thuongDau(cu.dvt)}`} tien={thanhTienDong(cu)} />}
    </HopForm>
  );
}

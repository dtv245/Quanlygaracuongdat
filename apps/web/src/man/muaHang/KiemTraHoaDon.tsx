import {
  CAU, CAU_HOA_DON, CAU_MUA, congNgay, dinhDangNgay, dinhDangNgayNgan, dinhDangSo, dinhDangSoLuong, dinhDangTien, type DongDien, gioCua, gopDong, lechTongHoaDon, ngayCua, type QtHoaDonVao, taoQtHoaDonVao, tienDongHoaDon, trungDong,
} from '@garapro/core';
import { CheckCircleFilled } from '@ant-design/icons';
import { Alert, App, Button, Flex, Image, Modal, Result, Tag, Typography } from 'antd';
import { type ReactNode, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { Tep } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { OChonHang } from '../../chung/chonHang.tsx';
import { chonDvtMua, chonNcc, type DanhMuc, type MatHang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, Cau, HaiCot, KhoiKq, Luoi, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { duongTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormNcc } from '../nhaCungCap/NhaCungCap.tsx';
import { chonCachTra, type NccNo, useNcc } from './chung.tsx';
import { CACH_NHAP, type FormHoaDon, type HoaDonXem, useHoaDon, useHoaDonCho } from './chungHoaDon.tsx';
import { HopSoSanh, lucNgan } from './HoaDon.tsx';
import { HopHangMoi } from './hopHangMoi.tsx';
import { boDvtTrong } from './TaoPhieu.tsx';

const { Text } = Typography;
type KetQua = {
  id: number; so: string; tong: number; soHoaDon: string; luc: number; nguoi: string; ncc: string; nccId: number;
  kho: { id: number; ma: string; tu: number; den: number }[]; no: { tu: number; den: number }; quy: { ten: string; tu: number; den: number } | null; tepId: number | null;
};
const DONG_TRONG: DongDien = { tenHoaDon: null, tienHoaDon: null, dvtHoaDon: null, matHangId: null, dvt: null as never, soLuong: null, donGia: null, giam: 0, baoGiaId: null, nho: true };

export function KiemTraHoaDon() {
  const { id } = useParams();
  const { data: h, error } = useHoaDon(id);
  const { data: dm } = useDanhMuc();
  const { data: ncc } = useNcc();
  const [xong, datXong] = useState<KetQua | null>(null);
  const ve = <Link to="/hoa-don"><Button type="primary">Về danh sách hóa đơn</Button></Link>;
  if (error) return <Result status="404" title={error.message} extra={ve} />;
  if (!h || !dm || !ncc) return null;
  if (xong) return <DaLuu kq={xong} idCu={h.id} />;
  if (h.trangThai === 'da_luu') return <Result status="success" title="Hóa đơn này đã lưu và nhập kho" extra={<Flex gap={8} justify="center"><Link to={`/mua-hang/${h.phieuMuaId}`}><Button>Mở phiếu mua</Button></Link>{ve}</Flex>} />;
  if (h.trangThai === 'da_bo') return <Result status="info" title="Hóa đơn này đã bỏ" extra={ve} />;
  if (h.trangThai === 'dang_doc') return <Result status="info" title="AI đang đọc hóa đơn này" subTitle="Thường mất dưới 30 giây. Màn này tự mở khi đọc xong." extra={ve} />;
  return <Form key={`${h.id}-${h.trangThai}`} h={h} dm={dm} dsNcc={ncc} xong={datXong} />;
}

/** Ảnh gốc để so với số. Bấm vào ảnh để phóng to. */
export function AnhGoc({ tep, cao = 560 }: { tep: Tep[]; cao?: number }) {
  return (
    <Flex vertical gap={12}>
      <Image.PreviewGroup>
        {tep.map((t) => (t.kieu.startsWith('image/') && t.kieu !== 'image/heic'
          ? <Image key={t.id} src={duongTep(t.id)} alt={`Ảnh hóa đơn ${t.ten}`} width="100%" style={{ borderRadius: 6, border: '1px solid #f0f0f0' }} />
          : t.kieu === 'application/pdf'
            // oxlint-disable-next-line react/iframe-missing-sandbox -- file do chính phần mềm trả về, thêm sandbox thì trình duyệt không mở được PDF
            ? <iframe key={t.id} src={duongTep(t.id)} title={t.ten} style={{ width: '100%', height: cao, border: '1px solid #f0f0f0', borderRadius: 6 }} />
            : <a key={t.id} href={duongTep(t.id)} target="_blank" rel="noreferrer">Mở file gốc {t.ten}</a>))}
      </Image.PreviewGroup>
      {!tep.length && <Text type="secondary">Phiếu này không có file kèm theo.</Text>}
    </Flex>
  );
}

function Form({ h, dm, dsNcc, xong }: { h: HoaDonXem; dm: DanhMuc; dsNcc: NccNo[]; xong: (kq: KetQua) => void }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  const gui = useGui();
  const { modal, notification } = App.useApp();
  const [mo, datMo] = useState<'ncc' | 'so-sanh' | null>(null);
  const [hangMoi, datHangMoi] = useState<number | null>(null);
  const [daXong, datDaXong] = useState(false);
  const daDoc = h.trangThai === 'doc_xong';
  const nguonDien = h.nguon === 'xml' ? 'Từ XML' : 'AI điền';
  const lech = dm.quyTac.lechHoaDon;
  const dau: FormHoaDon = { ...h.form, dong: h.form.dong.length ? h.form.dong.map((d) => ({ ...d, dvt: d.dvt || (null as never) })) : [{ ...DONG_TRONG }], hanTra: h.form.hanTra ?? congNgay(homNay, 30) };

  const schema = useMemo(() => boDvtTrong(taoQtHoaDonVao(dm.donVi)), [dm.donVi]);
  const f = useBieuMau<typeof QtHoaDonVao, KetQua>({
    schema,
    dau: { id: h.id, ...dau } as never,
    duong: '/hoa-don/luu',
    hoiMayChu: true,
    hienLoiNgay: daDoc || h.coNhap,
    kiemThem: (gt) => {
      const g = gt as unknown as FormHoaDon;
      const trung = h.trung && g.soHoaDon === h.form.soHoaDon && g.kyHieu === h.form.kyHieu && g.nccId === h.form.nccId;
      return {
        nccId: !g.nccId && h.tenNcc ? `Chưa có ${h.tenNcc} trong danh sách. Chọn, hoặc thêm mới` : undefined,
        soHoaDon: Boolean(trung) && CAU_HOA_DON.daNhap(g.soHoaDon, dinhDangNgayNgan(h.trung?.ngayDat ?? '')),
        ngayHoaDon: Boolean(g.ngayHoaDon && g.ngayHoaDon > homNay) && CAU.chuaToi,
        tongHoaDon: lechTongHoaDon(g.dong, g.tongHoaDon, lech).cau ?? undefined,
        ...Object.fromEntries(g.dong.flatMap((d, i) => {
          const m = dm.matHang.find((x) => x.id === d.matHangId);
          const t = trungDong(g.dong, i);
          return [[`dong.${i}.matHangId`, t && m ? CAU_MUA.trungDong(m.ma, t) : !d.matHangId && d.tenHoaDon ? CAU_HOA_DON.chuaCoMa : undefined]];
        })),
      };
    },
    xong: (kq) => {
      datDaXong(true);
      // Khung kết quả hiện ngay sau đây, bỏ các thông báo cũ để không che.
      notification.destroy();
      xong(kq);
    },
  });
  const gt = f.gt as unknown as FormHoaDon;
  const { dong } = gt;
  const n = dsNcc.find((x) => x.id === gt.nccId);
  const hangCua = (i: number) => dm.matHang.find((m) => m.id === dong[i]?.matHangId);
  const { tong, cau: cauTong } = lechTongHoaDon(dong, gt.tongHoaDon, lech);
  const quyChon = dm.quy.find((q) => q.id === gt.cachTra);

  /** Ô AI đọc chưa chắc thì tô cam, đến khi người dùng sửa hoặc bấm Đúng rồi. */
  const [daXem, datDaXem] = useState<ReadonlySet<string>>(new Set());
  const goc = (o: string): unknown => o.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], h.goc);
  const hien = (o: string): unknown => o.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], gt);
  const chuaChac = (o: string) => h.xemLai.includes(o) && !daXem.has(o) && JSON.stringify(goc(o)) === JSON.stringify(hien(o));
  const cam = (o: string): ReactNode => chuaChac(o) && <>AI đọc chưa chắc, so lại với ảnh. <Button type="link" size="small" style={{ padding: 0, height: 'auto' }} onClick={() => datDaXem((cu) => new Set(cu).add(o))}>Đúng rồi</Button></>;
  const theAi = (o: string) => daDoc && goc(o) !== null && goc(o) !== '' && JSON.stringify(goc(o)) === JSON.stringify(hien(o)) && <Tag color={h.nguon === 'xml' ? 'blue' : 'geekblue'} style={{ margin: 0 }}>{nguonDien}</Tag>;
  const soMst = gt.maSoThue.replace(/\D/g, '').length;

  const o = (cot: string, i: number, ten: string) => ({ f, o: `dong.${i}.${cot}`, nhan: `Dòng ${i + 1}, ${ten}`, anNhan: true });
  const datHang = (i: number, m: MatHang | undefined) => {
    if (!m) return;
    const d = dong[i] ?? DONG_TRONG;
    const co = [m.dvt, ...dm.quyDoi.filter((q) => q.matHangId === m.id).map((q) => q.dvtMua)];
    const theoGiay = co.find((x) => x.toLowerCase() === (d.dvtHoaDon ?? '').toLowerCase());
    f.datO(`dong.${i}`, { ...d, matHangId: m.id, dvt: theoGiay ?? m.dvt, soLuong: d.soLuong ?? 1000, donGia: d.donGia ?? (m.tungCo ? m.giaVon : null) });
    // Hóa đơn ghi hộp mà kho tính theo tờ thì phải biết một hộp bằng mấy tờ, không thì số lượng vào kho bị sai.
    if (d.dvtHoaDon && !theoGiay) datHangMoi(i);
  };
  const luuNhap = async () => {
    const kq = await gui('/hoa-don/luu-nhap', { id: h.id, form: gt });
    if (kq) {
      f.daCat();
      notification.success({ title: 'Đã lưu nháp', description: 'Kho, quỹ và công nợ chưa thay đổi.' });
    }
    return kq;
  };
  const bo = () => modal.confirm({
    title: `Bỏ hóa đơn ${gt.soHoaDon || 'này'}?`, content: 'Hóa đơn ra khỏi danh sách chờ. Kho, quỹ và công nợ không đổi.', okText: 'Bỏ hóa đơn', okButtonProps: { danger: true }, cancelText: 'Giữ lại',
    onOk: async () => { if (await gui('/hoa-don/bo', { id: h.id })) { datDaXong(true); void di('/hoa-don', { state: DA_LUU }); } },
  });
  const ten = gt.soHoaDon ? `Kiểm tra hóa đơn ${gt.soHoaDon}` : 'Nhập hóa đơn';
  return (
    <Trang duong={[<Link key="h" to="/hoa-don">Hóa đơn mua vào</Link>]} ten={ten} phu={`${h.nguon === 'xml' ? 'File nhận' : 'Ảnh nhận'} lúc ${gioCua(h.luc)}, ${dinhDangNgay(ngayCua(h.luc))}, người gửi ${h.nguoi}`}
      nut={
        <>
          <Button onClick={bo}>Bỏ hóa đơn</Button>
          <Button onClick={() => void luuNhap()}>Lưu nháp</Button>
          <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu và nhập kho</Button>
        </>
      }>
      {h.loi && <Alert type="warning" showIcon title={h.loi} description="Xem ảnh gốc bên trái và gõ vào các ô bên phải." />}
      {h.thieu.length > 0 && <Alert type="warning" showIcon title={`${h.thieu.join(', ')}. Chụp lại, hoặc nhập tay phần còn thiếu.`} />}
      {h.trung && f.moiLoi.soHoaDon && <Alert type="error" showIcon title={CAU_HOA_DON.daNhap(gt.soHoaDon, dinhDangNgayNgan(h.trung.ngayDat))} description={CAU_HOA_DON.khongLuuTrung} action={<Button size="small" onClick={() => datMo('so-sanh')}>So sánh</Button>} />}
      <KhungLoi f={f} />
      {daDoc && !Object.keys(f.moiLoi).length && <KhoiKq><Flex gap={8}><CheckCircleFilled style={{ color: '#237804' }} />Các số đã khớp với hóa đơn, có thể lưu</Flex></KhoiKq>}
      <HaiCot rong={760}
        trai={<Vung ten={h.nguon === 'xml' ? 'File gốc' : 'Ảnh gốc'} phai={<Text type="secondary">{CACH_NHAP[h.nguon]}</Text>}>{h.nguon === 'xml' && daDoc && <TomXml h={h} />}<AnhGoc tep={h.tep} /></Vung>}
        phai={
          <Vung ten="Thông tin nhập vào phần mềm" phai={<Button type="link" size="small" onClick={() => datMo('ncc')}>Thêm nhà cung cấp</Button>}>
            <Flex vertical gap={16}>
              <Luoi>
                <O f={f} o="nccId" nhan="Nhà cung cấp" nhanLoi="Chưa chọn nhà cung cấp" batBuoc kieu="chon" luaChon={chonNcc(dm.ncc)} phai={theAi('nccId')} canhBao={cam('nccId')} goiY={n && `Đang nợ ${dinhDangTien(n.dangNo)}`} khiDoi={(v) => gt.cachTra === 'ghi_no' && f.dat({ hanTra: congNgay(gt.ngayHoaDon ?? homNay, dsNcc.find((x) => x.id === v)?.soNgayNo ?? 30) } as never)} />
                <O f={f} o="maSoThue" nhan="Mã số thuế" nhanLoi={soMst < 10 ? `Mã số thuế thiếu ${10 - soMst} số` : 'Mã số thuế'} phai={theAi('maSoThue')} canhBao={cam('maSoThue')} chuan={(s) => s.replace(/[\s.-]/g, '')} tot={Boolean(gt.maSoThue) && n?.maSoThue === gt.maSoThue && 'Khớp với hồ sơ nhà cung cấp'} />
                <O f={f} o="kyHieu" nhan="Ký hiệu hóa đơn" batBuoc phai={theAi('kyHieu')} canhBao={cam('kyHieu')} chuan={(s) => s.toUpperCase().replace(/\s/g, '')} />
                <O f={f} o="soHoaDon" nhan="Số hóa đơn" nhanLoi={h.trung ? 'Số hóa đơn bị trùng' : 'Số hóa đơn'} batBuoc phai={theAi('soHoaDon')} canhBao={cam('soHoaDon')} tot={Boolean(gt.nccId && gt.soHoaDon) && !f.moiLoi.soHoaDon && 'Chưa nhập lần nào'} />
                <O f={f} o="ngayHoaDon" nhan="Ngày hóa đơn" batBuoc kieu="ngay" phai={theAi('ngayHoaDon')} canhBao={cam('ngayHoaDon')} khiDoi={(v) => gt.cachTra === 'ghi_no' && typeof v === 'string' && /^\d{4}-/.test(v) && f.dat({ hanTra: congNgay(v, n?.soNgayNo ?? 30) } as never)} />
                <O f={f} o="tongHoaDon" nhan="Tổng tiền ghi trên hóa đơn" nhanLoi={cauTong ? `Tổng tiền lệch ${dinhDangTien(Math.abs(tong - (gt.tongHoaDon ?? 0)))}` : 'Tổng tiền ghi trên hóa đơn'} batBuoc kieu="tien" phai={theAi('tongHoaDon')} canhBao={cam('tongHoaDon')} />
              </Luoi>
              {h.daCongThue && <Cau k="tot">Đơn giá đã tính cả thuế và chiết khấu ghi trên hóa đơn, để giá vốn và công nợ đúng số phải trả.</Cau>}
              <BangNhap f={f} dongMoi={() => ({ ...DONG_TRONG })}
                cot={[
                  {
                    ten: 'Hàng', rong: 236,
                    o: (i) => (
                      <Flex vertical gap={6}>
                        {dong[i]?.tenHoaDon && <b>{dong[i]?.tenHoaDon}</b>}
                        <OChonHang {...o('matHangId', i, 'mã hàng')} nhanLoi={`Dòng ${i + 1} chưa có mã hàng`} ds={dm.matHang} cho="Chọn mã" khiDoi={(m) => datHang(i, m)} />
                        {!dong[i]?.matHangId && dong[i]?.tenHoaDon && <Button size="small" type="primary" ghost style={{ alignSelf: 'flex-start' }} onClick={() => datHangMoi(i)}>Ghép mã hoặc tạo mới</Button>}
                        {trungDong(dong, i) !== null && <Button size="small" style={{ alignSelf: 'flex-start' }} onClick={() => f.datO('dong', gopDong(dong, i, (trungDong(dong, i) ?? 1) - 1))}>Gộp hai dòng</Button>}
                        {chuaChac(`dong.${i}`) && <Cau k="canhBao">AI đọc chưa chắc dòng này. <Button type="link" size="small" style={{ padding: 0, height: 'auto' }} onClick={() => datDaXem((cu) => new Set(cu).add(`dong.${i}`))}>Đúng rồi</Button></Cau>}
                      </Flex>
                    ),
                  },
                  { ten: 'ĐVT', rong: 76, o: (i) => <O {...o('dvt', i, 'đơn vị')} kieu="chon" luaChon={chonDvtMua(dm, hangCua(i))} cho="" /> },
                  { ten: 'SL', rong: 62, phai: true, o: (i) => <O {...o('soLuong', i, 'số lượng')} nhanLoi={`Dòng ${i + 1} sai số lượng`} kieu="sl" giauCau={tienDongHoaDon(dong[i] ?? DONG_TRONG).lech} /> },
                  { ten: 'Đơn giá', rong: 98, phai: true, o: (i) => <O {...o('donGia', i, 'đơn giá')} nhanLoi={`Dòng ${i + 1} sai đơn giá`} kieu="tien" hauTo="" giauCau={tienDongHoaDon(dong[i] ?? DONG_TRONG).lech} /> },
                  { ten: 'Thành tiền', rong: 96, phai: true, o: (i) => <OTien d={dong[i] ?? DONG_TRONG} /> },
                ]} />
              <Luoi cot={quyChon?.loai === 'ngan_hang' || gt.cachTra === 'ghi_no' ? 2 : 1}>
                <O f={f} o="cachTra" nhan="Thanh toán" batBuoc kieu="chon" luaChon={chonCachTra(dm, n?.traTruoc ?? 0)} khiDoi={(v) => f.dat({ hanTra: v === 'ghi_no' ? congNgay(gt.ngayHoaDon ?? homNay, n?.soNgayNo ?? 30) : null } as never)} />
                {gt.cachTra === 'ghi_no' && <O f={f} o="hanTra" nhan="Hạn trả" batBuoc kieu="ngay" />}
                {quyChon?.loai === 'ngan_hang' && <O f={f} o="maGiaoDich" nhan="Mã giao dịch" batBuoc chuan={(s) => s.toUpperCase().replace(/\s/g, '')} />}
              </Luoi>
              <KhoiKq sai={Boolean(cauTong)}>
                <Flex justify="space-between" align="baseline"><Text strong>Tổng tiền</Text><Text strong style={{ fontSize: 20 }}>{dinhDangTien(tong)}</Text></Flex>
                {cauTong && <Cau>{cauTong}</Cau>}
              </KhoiKq>
            </Flex>
          </Vung>
        } />
      {mo === 'ncc' && <FormNcc dau={{ ten: gt.nccId ? '' : (h.tenNcc ?? ''), maSoThue: gt.nccId ? '' : gt.maSoThue }} dong={() => datMo(null)} xong={(kq) => f.dat({ nccId: kq.id } as never)} />}
      {mo === 'so-sanh' && <HopSoSanh id={h.id} dong={() => datMo(null)} />}
      {hangMoi !== null && dong[hangMoi] && <HopHangMoi dm={dm} d={dong[hangMoi]} ncc={n?.ten ?? h.tenNcc ?? 'nhà cung cấp này'} dong={() => datHangMoi(null)} xong={(tc) => f.datO(`dong.${hangMoi}`, { ...dong[hangMoi], ...tc })} />}
      <RoiTrang chan={f.daDoi && !daXong} ke={`Hóa đơn ${gt.soHoaDon} đang sửa chưa lưu.`} luuNhap={luuNhap} />
    </Trang>
  );
}

function OTien({ d }: { d: DongDien }) {
  const { tien, lech } = tienDongHoaDon(d);
  return (
    <div style={{ lineHeight: '20px', paddingTop: 6 }}>
      <b>{dinhDangSo(tien)}</b>
      {lech && d.tienHoaDon !== null && <Cau>{CAU_HOA_DON.dongLech(d.tienHoaDon)}</Cau>}
    </div>
  );
}

/** Nội dung file XML viết lại cho dễ đọc, vì file gốc là mã máy. */
function TomXml({ h }: { h: HoaDonXem }) {
  const g = h.goc;
  return (
    <Flex vertical gap={4} style={{ marginBottom: 16 }}>
      <Text>Ký hiệu {g.kyHieu}, số {g.soHoaDon}{g.ngayHoaDon && `, ngày ${dinhDangNgay(g.ngayHoaDon)}`}</Text>
      <Text>Bên bán: {h.tenNcc}</Text>
      <Text>Mã số thuế: {g.maSoThue}</Text>
      <Bang size="small" rowKey={(d) => g.dong.indexOf(d)} dataSource={g.dong} scroll={{}} columns={[{ title: 'Tên hàng', render: (_, d) => d.tenHoaDon }, { title: 'SL', align: 'right', render: (_, d) => dinhDangSoLuong(d.soLuong ?? 0) }, { title: 'Thành tiền', align: 'right', render: (_, d) => dinhDangSo(d.tienHoaDon ?? 0) }]} />
      <Flex justify="space-between"><Text strong>Tổng thanh toán</Text><Text strong>{dinhDangTien(g.tongHoaDon ?? 0)}</Text></Flex>
    </Flex>
  );
}

/** Lưu xong thì chỉ ra từng nơi đã đổi, để kế toán thấy ngay kho và công nợ. */
function DaLuu({ kq, idCu }: { kq: KetQua; idCu: number }) {
  const di = useNavigate();
  const { data: cho } = useHoaDonCho();
  const tiep = (cho ?? []).find((h) => h.id !== idCu && ['can_sua', 'cho_xac_nhan'].includes(h.tinhTrang));
  const sl = dinhDangSoLuong;
  const dong: { ten: string; doi: ReactNode; nut?: ReactNode }[] = [
    { ten: 'Kho', doi: <Flex vertical>{kq.kho.map((k) => <span key={k.id}>{k.ma} từ {sl(k.tu)} lên {sl(k.den)}</span>)}</Flex>, nut: <Link to={`/kho?the=${kq.kho[0]?.id}`}>Thẻ kho</Link> },
    { ten: 'Công nợ', doi: kq.no.den === kq.no.tu ? 'Không đổi, vì phiếu này đã trả tiền' : `${kq.ncc} từ ${dinhDangSo(kq.no.tu)} lên ${dinhDangTien(kq.no.den)}`, nut: kq.no.den !== kq.no.tu && <Link to={`/nha-cung-cap/${kq.nccId}`}>Sổ công nợ</Link> },
    { ten: 'Quỹ tiền', doi: kq.quy ? `${kq.quy.ten} từ ${dinhDangSo(kq.quy.tu)} xuống ${dinhDangTien(kq.quy.den)}` : 'Không đổi, vì phiếu này ghi nợ', nut: kq.quy && <Link to="/quy-tien/thu-chi">Sổ thu chi</Link> },
    { ten: 'Hóa đơn', doi: `File gốc lưu kèm ${kq.so}`, nut: kq.tepId && <a href={duongTep(kq.tepId)} target="_blank" rel="noreferrer">Mở ảnh</a> },
    { ten: 'Nhật ký', doi: `${kq.nguoi} lưu lúc ${gioCua(kq.luc)}, ${dinhDangNgay(ngayCua(kq.luc))}`, nut: <Link to="/cai-dat/nhat-ky">Xem nhật ký</Link> },
  ];
  return (
    <Trang duong={[<Link key="h" to="/hoa-don">Hóa đơn mua vào</Link>]} ten={`Hóa đơn ${kq.soHoaDon}`} phu={`Tổng ${dinhDangTien(kq.tong)}`}>
      <Modal open width={760} title={`Đã lưu phiếu mua ${kq.so}`} closable={false} mask={{ closable: false }} keyboard={false}
        footer={
          <Flex gap={8} justify="flex-end" wrap>
            <Button href={`/in/phieu-nhap/${kq.id}`} target="_blank">In phiếu nhập</Button>
            <Button onClick={() => void di(`/mua-hang/${kq.id}`)}>Xem phiếu</Button>
            <Button type="primary" onClick={() => void di(tiep ? `/hoa-don/${tiep.id}` : '/hoa-don')}>{tiep ? `Nhập hóa đơn tiếp theo, ${tiep.soHoaDon ?? lucNgan(tiep.luc)}` : 'Nhập hóa đơn tiếp theo'}</Button>
          </Flex>
        }>
        <Flex vertical gap={12}>
          <Bang rowKey="ten" dataSource={dong} scroll={{}} columns={[{ title: 'Nơi cập nhật', render: (_, d) => <b>{d.ten}</b> }, { title: 'Thay đổi', render: (_, d) => d.doi }, { title: '', align: 'right', render: (_, d) => d.nut }]} />
          <Text type="secondary">Nhập nhầm? Bấm Hủy phiếu trong màn {kq.so}, mọi thay đổi ở trên sẽ được trả lại.</Text>
        </Flex>
      </Modal>
    </Trang>
  );
}

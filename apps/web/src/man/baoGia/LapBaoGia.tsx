import { boDau, cachNgay, CAU_BAN, chiaBaoHiem, congNgay, dinhDangDienThoai, dinhDangNgay, dinhDangTien, ganGiamTien, LOAI_KHACH, lucTu, type QtBaoGia, taoQtBaoGia, thuongDau, tongBan } from '@garapro/core';
import { AppstoreOutlined, InboxOutlined, ToolOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Divider, Flex, Result, Typography } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { type BanNhap, useBanNhap, useLuuNhap } from '../../chung/banNhap.tsx';
import { lay, type Tep } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { type DanhMuc, tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { Cau, Dong, HaiCot, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { OCauAi, useAi } from '../../chung/oAi.tsx';
import { bayGio, usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { TaiTep, XemTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import type { GoiYAi, HangGoiY } from '../troLy/kieu.ts';
import { OCongTyBh } from '../khachXe/form.tsx';
import { type LichSuSua, loiKm, OXeKhach, TheNhac, useDienXe, useTraBien, useXeOXuong } from '../tiepNhan/chung.tsx';
import { BangHangMuc, banChinh, boDongTrong, boTrongTruoc, canhBaoGiaBan, cauDongSai, type ChiTietBg, dongCong, type DongForm, dongCu, dongHang, dongNhap, dongSai, dongTinh, giaTruoc, loiGia, OGiamTien, useBaoGia, useGiaTruoc } from './chung.tsx';
import { type ChiaForm, HopChiaTien, HopChonPhuTung, HopGoiMau, HopThemCong } from './hopThem.tsx';

const CHIA_TRONG: ChiaForm = { mucTuTra: 0, giamDinh: null, dienThoaiGiamDinh: null, tepIds: [] };

export function LapBaoGia() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const { state } = useLocation();
  const maNhap = q.get('nhap');
  const tu = q.get('tu');
  const { data: dm } = useDanhMuc();
  const { data: cu, error } = useBaoGia(id ?? tu);
  const { data: nhap } = useBanNhap('bao_gia', Boolean(maNhap));
  const { data: soTiep } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  if (error) return <Result status="404" title={error.message} extra={<Link to="/bao-gia"><Button type="primary">Về danh sách báo giá</Button></Link>} />;
  if (!dm || ((id || tu) && !cu) || (maNhap && !nhap)) return null;
  if (id && cu && cu.trangThai !== 'nhap') return <Result status="info" title={`${cu.so} đã gửi khách, không sửa thẳng được`} extra={<Link to={`/bao-gia/${id}`}><Button type="primary">Mở báo giá {cu.so}</Button></Link>} />;
  const n = nhap?.find((x) => x.id === Number(maNhap));
  // Hạng mục người dùng bấm đưa sang từ màn Trợ lý AI. Chỉ điền vào form mới, chưa lưu gì.
  const tuTroLy = id || tu || n ? [] : ((state as { hangMuc?: HangGoiY[] } | null)?.hangMuc ?? []);
  return <Form key={`${id ?? ''}-${tu ?? ''}-${n?.id ?? ''}`} dm={dm} cu={cu} sua={Boolean(id)} nhap={n} soTiep={soTiep?.BG} bien={q.get('bien') ?? ''} tuTroLy={tuTroLy} />;
}

/** Món vừa làm hoặc còn bảo hành mà nay lại báo giá: nhắc hỏi có phải va chạm mới không. */
function monVuaLam(lichSu: LichSuSua[], dong: DongForm[], homNay: string) {
  const loi = (ten: string) => boDau(ten.replace(/^(thay|sơn|gò nắn|gò)\s+/i, '')).split(/\s+/).slice(0, 2).join(' ');
  return lichSu
    .flatMap((l) => l.dong.map((d) => ({ ...d, ngay: l.ngay })))
    .filter((d) => (d.denNgay ? d.denNgay >= homNay : d.ngay >= congNgay(homNay, -90)) && dong.some((x) => x.ten && loi(x.ten) === loi(d.ten)))
    .slice(0, 2);
}

function Form({ dm, cu, sua, nhap, soTiep, bien: bienDau, tuTroLy }: { dm: DanhMuc; cu?: ChiTietBg | undefined; sua: boolean; nhap?: BanNhap | undefined; soTiep?: string | undefined; bien: string; tuTroLy: HangGoiY[] }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  const { notification } = App.useApp();
  const gia = useGiaTruoc();
  const { data: dsXuong } = useXeOXuong();
  const [mo, datMo] = useState<'cong' | 'phu-tung' | 'goi' | 'chia' | null>(null);
  const [tep, datTep] = useState<Tep[]>((nhap?.duLieu.tep as Tep[]) ?? []);
  const [tepBl, datTepBl] = useState<Tep[]>((nhap?.duLieu.tepBl as Tep[]) ?? []);
  const [xong, datXong] = useState(false);
  const ai = useAi<GoiYAi>('goi-y-bao-gia');
  const [goiY, datGoiY] = useState<(GoiYAi & { them: number }) | null>(null);
  const formNhap = nhap?.duLieu.form as Record<string, unknown> | undefined;
  const b = cu?.baoGia;
  const banCu = cu && banChinh(cu);
  const [bien, datBien] = useState<string>((formNhap?.bienSo as string | undefined) ?? cu?.bienSo ?? bienDau);
  const tra = useTraBien(bien);
  const phieu = tra?.xe ? tra.phieu : null;
  const ngayLap = sua && b ? b.ngay : homNay;
  const anhCu = sua ? (cu?.tep.hong ?? []) : (phieu?.tep ?? []);

  const schema = useMemo(() => boTrongTruoc(taoQtBaoGia(dm.donVi)), [dm.donVi]);
  const f = useBieuMau<typeof QtBaoGia, { id: number; so: string; tong: number }>({
    schema,
    dau: {
      tiepNhanId: sua ? (b?.tiepNhanId ?? null) : null, bienSo: cu?.bienSo ?? bienDau, tenKhach: cu?.chuXe.ten ?? '', dienThoai: dinhDangDienThoai(cu?.chuXe.dienThoai), dongXe: '', soKm: b?.soKm ?? null, thayDongHo: false,
      loaiKhach: b?.loaiKhach ?? 'le', congTyBhId: cu?.hoSo?.congTyId ?? null, soHoSo: sua ? (cu?.hoSo?.soHoSo ?? '') : '',
      dong: (banCu?.dong.map((d) => ({ ...dongCu(d), ...(sua ? { gocId: d.gocId } : { gocId: null, giam: 0 }) })) ?? []) as never, chietKhau: banCu?.chietKhau ?? 0, giamTien: banCu?.tien.giamTien ?? 0,
      diaChi: b?.diaChi ?? '', tinhTrang: b?.tinhTrang ?? '', hieuLucNgay: sua && b ? cachNgay(b.ngay, b.hieuLuc) : 15, henXong: sua && b ? b.henXong : `${congNgay(homNay, 1)}T17:00`, ghiChuNoiBo: b?.ghiChuNoiBo ?? '', ghiChuKhach: banCu?.ghiChuKhach ?? '', nhacKm: b?.nhacKm ?? null,
      ...formNhap,
      ...(formNhap?.dong ? { dong: dongNhap(formNhap.dong as DongForm[]) as never } : {}),
      chia: ((formNhap?.chia as ChiaForm | undefined) ?? (cu?.hoSo ? { mucTuTra: cu.hoSo.mucTuTra, giamDinh: cu.hoSo.giamDinh, dienThoaiGiamDinh: cu.hoSo.dienThoaiGiamDinh, tepIds: [] } : CHIA_TRONG)) as never,
      id: sua ? (b?.id ?? null) : null, nhapId: nhap?.id ?? null, tepIds: [],
    },
    duong: '/bao-gia/luu',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, dong: boDongTrong(gt.dong as DongForm[]), tepIds: tep.map((t) => t.id), chia: gt.loaiKhach === 'bao_hiem' ? { ...(gt.chia as ChiaForm), tepIds: tepBl.map((t) => t.id) } : null }),
    kiemThem: (gt) => ({
      dongXe: tra && !tra.xe && !gt.dongXe?.trim() && 'Chọn loại xe',
      soKm: loiKm(tra, gt),
      henXong: Boolean(gt.henXong && lucTu(gt.henXong) <= bayGio()) && CAU_BAN.gioNayQua,
      ...loiGia(dm, gia, boDongTrong(gt.dong as DongForm[])),
    }),
    canhBaoThem: (gt) => canhBaoGiaBan(dm, gia, gt.dong as DongForm[], gt.chietKhau ?? 0, gt.giamTien ?? 0),
    xong: (kq) => {
      notification.success({ title: `Đã lưu báo giá ${kq.so}`, description: `Tổng ${dinhDangTien(kq.tong)}. Xem lại rồi gửi cho khách.` });
      datXong(true);
      void di(`/bao-gia/${kq.id}`, { replace: true, state: DA_LUU });
    },
  });
  useDienXe(f, tra, (x) => ({
    tiepNhanId: x.phieu?.id ?? null,
    ...(x.phieu ? { soKm: x.phieu.soKm } : {}),
    loaiKhach: x.loaiKhach, congTyBhId: x.congTyBhId,
  }));
  const tenXe = tra?.xe ? tra.xe.dongXe : (f.gt.dongXe ?? '');
  const dong = f.gt.dong as DongForm[];
  const laBh = f.gt.loaiKhach === 'bao_hiem';
  const them = (ds: DongForm[]) => {
    const co = boDongTrong(dong);
    const ai = laBh ? (co.at(-1)?.aiTra ?? null) : ('khach' as const);
    f.dat({ dong: [...co, ...ds.map((d) => ({ ...d, aiTra: d.aiTra ?? ai }))] as never });
  };
  const themHangMuc = (ds: HangGoiY[]): number => {
    const moi = ds.flatMap((x): DongForm[] => {
      const c = x.loai === 'cong' ? dm.congTho.find((y) => y.id === x.id) : undefined;
      const m = x.loai === 'hang' ? dm.matHang.find((y) => y.id === x.id) : undefined;
      if (dong.some((d) => (c && d.congThoId === c.id) || (m && d.matHangId === m.id))) return [];
      if (c) return [dongCong(c, { soLuong: x.soLuong, donGia: giaTruoc(dm, gia, { congThoId: c.id, matHangId: null }) })];
      return m ? [dongHang(m, { soLuong: x.soLuong, donGia: giaTruoc(dm, gia, { congThoId: null, matHangId: m.id }) })] : [];
    });
    if (moi.length) them(moi);
    return moi.length;
  };
  /** AI chỉ chọn việc và phụ tùng trong danh mục. Giá lấy theo lần báo trước, không để AI đặt giá. */
  const goiYTu = async (moTa: string) => {
    const kq = await ai.goi({ moTa, dongXe: tenXe, tepIds: [...anhCu, ...tep].filter((x) => x.kieu.startsWith('image/')).slice(0, 5).map((x) => x.id) });
    if (!kq) return;
    datGoiY({ ...kq, them: themHangMuc(kq.hangMuc) });
  };
  // Biển số có sẵn thì chờ tra xong xe, để biết khách lẻ hay bảo hiểm rồi mới điền, không điền nhầm người trả tiền.
  const giaDaCo = useQueryClient().getQueryData(['bao-gia', 'gia-truoc']) !== undefined;
  const sanDien = tuTroLy.length > 0 && giaDaCo && (!bienDau || (tra !== undefined && (!tra.xe || f.gt.loaiKhach === tra.loaiKhach)));
  const daDien = useRef(false);
  const dienTuTroLy = useRef(() => {});
  useEffect(() => void (dienTuTroLy.current = () => datGoiY({ hangMuc: tuTroLy, canThem: [], luuY: null, them: themHangMuc(tuTroLy) })));
  useEffect(() => {
    if (!sanDien || daDien.current) return;
    daDien.current = true;
    dienTuTroLy.current();
  }, [sanDien]);
  const tinh = dongTinh(dong);
  const vuaThay = tra?.xe ? monVuaLam(tra.lichSu, dong, homNay) : [];
  const daGiam = ganGiamTien(tinh, f.gt.chietKhau ?? 0, f.gt.giamTien ?? 0);
  const t = tongBan(daGiam, f.gt.chietKhau ?? 0);
  const chia = f.gt.chia as ChiaForm;
  const c = chiaBaoHiem(daGiam, f.gt.chietKhau ?? 0, chia.mucTuTra ?? 0);
  const sai = dongSai(f, dong);
  const soDong = (loai: string) => tinh.filter((d) => d.loai === loai).length;
  const tenKhachTra = dong.filter((d) => d.aiTra === 'khach' && d.ten).map((d) => thuongDau(d.ten)).join(', ');
  const luuNhap = useLuuNhap({
    f, loai: 'bao_gia', xong: xong || sua, ten: `Báo giá ${f.gt.bienSo || 'chưa có biển số'}, ${tinh.length} hạng mục, ${dinhDangTien(t.tong)}`,
    duLieu: { form: { ...f.gt, id: null, tepIds: [] }, tep, tepBl },
  });
  const ten = sua ? `Sửa báo giá ${cu?.so ?? ''}` : `Lập báo giá ${soTiep ?? ''}`.trim();
  return (
    <Trang duong={[<Link key="b" to="/bao-gia">Báo giá</Link>, ...(sua && cu ? [<Link key="c" to={`/bao-gia/${cu.id}`}>{cu.so}</Link>] : [])]} ten={ten}
      phu={phieu ? `Lấy khách và xe từ phiếu tiếp nhận ${phieu.so}` : cu && !sua ? `Chép từ ${cu.so}` : undefined}
      nut={
        <>
          <Button onClick={() => void di(sua && cu ? `/bao-gia/${cu.id}` : '/bao-gia')}>Hủy</Button>
          {!sua && <Button onClick={() => void luuNhap().then((kq) => { if (kq) { datXong(true); void di('/bao-gia', { state: DA_LUU }); } })}>Lưu nháp</Button>}
          <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu và xem trước</Button>
        </>
      }>
      <KhungLoi f={f} />
      <Vung ten="Khách và xe" phai={tra?.xe && <Link to={`/khach-xe/xe/${tra.xe.id}`}>Mở hồ sơ xe</Link>}>
        <Luoi cot={4}>
          <O f={f} o="tiepNhanId" nhan="Phiếu tiếp nhận" kieu="chon" goiY="Để trống nếu khách chỉ hỏi giá" chon={{ allowClear: true }}
            luaChon={[
              ...(dsXuong ?? []).map((x) => ({ value: x.tiepNhanId, label: `${x.bienSo}, ${x.khach}` })),
              ...(cu?.tiepNhan && !(dsXuong ?? []).some((x) => x.tiepNhanId === cu.tiepNhan?.id) ? [{ value: cu.tiepNhan.id, label: cu.tiepNhan.so }] : []),
            ]}
            khiDoi={(v) => { const x = dsXuong?.find((y) => y.tiepNhanId === v); if (x) { f.dat({ bienSo: x.bienSo }); datBien(x.bienSo); } }} />
          <OXeKhach f={f} dm={dm} tra={tra} doiBien={datBien} thu={(n) => `${tenXe}${n ? `, vào lần thứ ${n}` : ''}`} />
          <O f={f} o="loaiKhach" nhan="Loại khách" batBuoc kieu="chon" luaChon={tuBang(LOAI_KHACH)} khiDoi={(v) => f.dat({ dong: dong.map((d) => ({ ...d, aiTra: v === 'bao_hiem' ? null : 'khach' })) as never })} />
          {laBh && <OCongTyBh f={f} dm={dm} />}
          {laBh && <O f={f} o="soHoSo" nhan="Số hồ sơ bồi thường" batBuoc />}
          <O f={f} o="diaChi" nhan="Địa chỉ" cho="Không bắt buộc" />
          <O f={f} o="tinhTrang" nhan="Tình trạng xe" cho="Không bắt buộc" />
        </Luoi>
      </Vung>
      <OCauAi ten="AI gợi ý hạng mục từ ảnh hoặc mô tả" vd="va nhẹ phía trước, móp cản và tai xe bên lái, xước sơn cản" nut="Gợi ý" gui={(c) => void goiYTu(c)} dang={ai.dang} loi={ai.loi}>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>{anhCu.length + tep.length ? `Gửi kèm ${Math.min(5, anhCu.length + tep.length)} ảnh tình trạng xe của phiếu này.` : 'Thêm ảnh tình trạng xe ở dưới thì AI xem cả ảnh.'}</Typography.Text>
        {goiY && (
          <Flex vertical gap={4}>
            <span>{goiY.them ? `Đã thêm ${goiY.them} hạng mục theo giá các báo giá trước. Xem lại từng dòng.` : 'Không tìm thấy hạng mục nào mới trong bảng giá công và kho.'}{goiY.canThem.length > 0 && ` Có thể cần thêm: ${goiY.canThem.join(', ')}.`}</span>
            {goiY.luuY && <Cau k="canhBao">{goiY.luuY}</Cau>}
            <Button size="small" style={{ alignSelf: 'flex-start' }} onClick={() => datGoiY(null)}>Bỏ qua</Button>
          </Flex>
        )}
      </OCauAi>
      <Vung ten="Hạng mục" phai={
        <Flex gap={8} wrap>
          <Button icon={<ToolOutlined aria-hidden />} onClick={() => datMo('cong')}>Thêm công thợ</Button>
          <Button icon={<InboxOutlined aria-hidden />} onClick={() => datMo('phu-tung')}>Thêm phụ tùng</Button>
          <Button icon={<AppstoreOutlined aria-hidden />} onClick={() => datMo('goi')}>Lấy từ gói mẫu</Button>
        </Flex>
      }>
        <BangHangMuc f={f} dm={dm} baoHiem={laBh} />
        {vuaThay.length > 0 && <div style={{ marginTop: 16 }}><TheNhac ten="AI nhắc">{vuaThay.map((v) => <div key={v.id}>{v.ten} mới {v.loai === 'hang_hoa' ? 'thay' : 'làm'} ngày {dinhDangNgay(v.ngay)}. Hỏi khách có phải va chạm mới không, vì liên quan đến bảo hành.</div>)}</TheNhac></div>}
        {!dong.length && !f.loi.dong && <Typography.Paragraph type="secondary" style={{ margin: '12px 0 0' }}>Chưa có hạng mục nào. Bấm Thêm công thợ hoặc Thêm phụ tùng.</Typography.Paragraph>}
      </Vung>
      <HaiCot rong={380}
        trai={
          <>
            <Vung ten="Thời hạn và ghi chú">
              <Luoi cot={3}>
                <O f={f} o="hieuLucNgay" nhan="Hiệu lực" batBuoc kieu="so" hauTo="ngày" goiY={f.gt.hieuLucNgay > 0 && f.gt.hieuLucNgay <= 365 ? `Đến hết ${dinhDangNgay(congNgay(ngayLap, f.gt.hieuLucNgay))}` : undefined} />
                <O f={f} o="henXong" nhan="Hẹn xong" batBuoc kieu="ngayGio" />
                <O f={f} o="nhacKm" nhan="Nhắc bảo dưỡng khi xe đi đến" kieu="tien" hauTo="km" />
                <O f={f} o="ghiChuNoiBo" nhan="Ghi chú nội bộ" rong={3} goiY="Không in cho khách" />
                <O f={f} o="ghiChuKhach" nhan="Ghi chú in cho khách" kieu="dai" rong={3} />
              </Luoi>
            </Vung>
            <Vung ten="Ảnh tình trạng xe, không bắt buộc">
              {anhCu.length > 0 && <Flex gap={8} wrap style={{ marginBottom: 12 }}>{anhCu.map((x) => <XemTep key={x.id} tep={x} rong={96} />)}</Flex>}
              <O f={f} o="tepIds" nhan="Ảnh tình trạng xe" anNhan con={(p) => <TaiTep anhXe id={p.id} ds={tep} doi={datTep} nhanFile="image/*" />} />
            </Vung>
          </>
        }
        phai={
          <Vung ten="Tổng báo giá">
            <Dong a={`Công thợ, ${soDong('dich_vu')} dòng`} tien={t.congTho} />
            <Dong a={`Phụ tùng, ${soDong('hang_hoa')} dòng`} tien={t.phuTung} />
            {sai.length > 0 ? <Cau>{cauDongSai(sai)}</Cau> : (
              <>
                <Flex gap={12} align="flex-start" justify="space-between" style={{ padding: '4px 0' }}>
                  <div style={{ width: 150 }}><O f={f} o="chietKhau" nhan="Giảm giá" kieu="pt" /></div>
                  <span style={{ paddingTop: 32 }}>{t.chietKhau ? '-' : ''}{dinhDangTien(t.chietKhau)}</span>
                </Flex>
                <OGiamTien f={f} tong={t.tong} />
                <Dong a="Tổng báo giá" tien={t.tong} dam mau={MAU.lam} />
                {laBh && (
                  <>
                    <Divider style={{ margin: '8px 0' }} />
                    <Dong a="Bảo hiểm trả" tien={c.baoHiem} />
                    <Dong a="Khách trả" tien={c.khach} />
                    <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                      {c.khach > 0 ? `Khách trả ${[c.tuTra && `${dinhDangTien(c.tuTra)} tự trả theo hợp đồng`, c.khongTra && `${dinhDangTien(c.khongTra)} ${tenKhachTra}`.trim()].filter(Boolean).join(' và ')}. ` : 'Bảo hiểm trả hết. '}
                      <Button type="link" size="small" style={{ padding: 0, height: 'auto' }} onClick={() => datMo('chia')}>Sửa cách chia</Button>
                    </Typography.Text>
                    {f.loi['chia.mucTuTra'] && <Cau>{f.loi['chia.mucTuTra']}</Cau>}
                  </>
                )}
              </>
            )}
            <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 13 }}>Ngày lập {dinhDangNgay(ngayLap)}. Chưa trừ kho, kho chỉ trừ khi lưu đơn bán.</Typography.Text>
          </Vung>
        } />
      {mo === 'cong' && <HopThemCong dm={dm} dong={() => datMo(null)} them={(d) => them([d])} />}
      {mo === 'phu-tung' && <HopChonPhuTung dm={dm} dongXe={tenXe} dong={() => datMo(null)} them={them} />}
      {mo === 'goi' && <HopGoiMau dm={dm} dongXe={tra?.xe?.dongXe ?? f.gt.dongXe ?? ''} dong={() => datMo(null)} them={(ds, g) => { them(ds); if (g.nhacKm && f.gt.soKm) f.dat({ nhacKm: f.gt.soKm + g.nhacKm }); }} />}
      {mo === 'chia' && <HopChiaTien tong={t.tong} khongTra={c.khongTra} tenKhongTra={tenKhachTra} cu={chia} tepCu={tepBl} daCo={sua ? (cu?.tep.baoLanh.length ?? 0) : 0} dong={() => datMo(null)} xong={(v, ds) => { f.dat({ chia: { ...v, tepIds: [] } as never }); datTepBl(ds); }} />}
      <RoiTrang chan={f.daDoi && !xong} ke={`Báo giá đang nhập có ${tinh.length} hạng mục chưa lưu.`} luuNhap={sua ? undefined : luuNhap} />
    </Trang>
  );
}

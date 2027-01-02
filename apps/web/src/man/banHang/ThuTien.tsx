import { CAU, CAU_BAN, CAU_THU, cong, congNgay, dinhDangPhanTram, dinhDangSo, dinhDangTien, maVietQr, NGAN_HANG, noiDungChuyenKhoan, phanTram, QtThuDon, thuongDau } from '@garapro/core';
import { App, Button, Flex, QRCode, Typography } from 'antd';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { type DanhMuc, tuBang } from '../../chung/danhMuc.ts';
import { Dong, KhoiKq, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { loiPin, OMatKhauDoiNgay } from '../../chung/matKhau6So.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { type ChiTietDon, type KhoanDon, quyThu } from './chung.tsx';

type DongThu = { khoanId: number | null; cach: number | string | null; soTien: number | null; maGiaoDich: string; khachDua: number | null; hanTra: string | null };
const MOI: DongThu = { khoanId: null, cach: null, soTien: null, maGiaoDich: '', khachDua: null, hanTra: null };
const XU_LY = { giu_coc: 'Giữ làm tiền cọc', tra_lai: 'Trả lại từ quỹ' };
const laCoc = (c: DongThu['cach']) => typeof c === 'string' && c.startsWith('coc:');
const tenKhoan = (k: KhoanDon, nhieu: boolean) => (nhieu ? `${k.ten}, ${k.loaiKhach === 'cong_ty_bh' ? 'phần bảo hiểm' : 'phần khách tự trả'}` : k.ten);

/** Các mệnh giá khách hay đưa: đúng số phải thu, rồi tròn trăm nghìn và tròn 500 nghìn phía trên. */
const goiYDua = (n: number) => [...new Set([n, Math.ceil(n / 100_000) * 100_000, Math.ceil((n + 1) / 100_000) * 100_000, Math.ceil((n + 1) / 500_000) * 500_000])].filter((x) => x > 0).slice(0, 3);

/** Thu tiền một đơn: nhiều người trả, nhiều cách trả, phần chưa trả thì ghi nợ có hạn. */
export function ThuTien({ d, dm, dong }: { d: ChiTietDon; dm: DanhMuc; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const cho = d.khoan.filter((k) => k.con > 0 && !k.hanTra);
  const quy = quyThu(dm);
  const tienMat = quy.find((q) => q.loai === 'tien_mat');
  const phaiThu = cong(cho, (k) => k.con);
  const nhieu = cho.length > 1 || cho.some((k) => k.loaiKhach === 'cong_ty_bh');
  const dau = (): DongThu[] =>
    cho.flatMap((k) => {
      if (k.loaiKhach === 'cong_ty_bh') return [{ ...MOI, khoanId: k.id, cach: 'ghi_no', soTien: k.con, hanTra: congNgay(homNay, 15) }];
      let con = k.con;
      const coc = d.coc.filter((c) => c.khachId === k.khachId && c.con > 0).flatMap((c) => {
        const lay = Math.min(con, c.con);
        con -= lay;
        return lay > 0 ? [{ ...MOI, khoanId: k.id, cach: `coc:${c.khoanId}`, soTien: lay }] : [];
      });
      return [...coc, ...(con > 0 ? [{ ...MOI, khoanId: k.id, cach: tienMat?.id ?? null, soTien: con }] : [])];
    });
  const loaiCua = (c: DongThu['cach']) => (typeof c === 'number' ? quy.find((q) => q.id === c)?.loai : null);
  const chiaCua = (ds: DongThu[], id: number) => cong(ds.filter((x) => x.khoanId === id), (x) => x.soTien ?? 0);
  /** Phần khách trả thừa bằng tiền thật. */
  const thuaCua = (ds: DongThu[], k: KhoanDon) => {
    const cua = ds.filter((x) => x.khoanId === k.id);
    const du = chiaCua(ds, k.id) - k.con;
    return du > 0 && !cua.some((x) => x.cach === 'ghi_no') && cong(cua.filter((x) => !laCoc(x.cach)), (x) => x.soTien ?? 0) >= du ? du : 0;
  };
  const f = useBieuMau<typeof QtThuDon, { id: number; so: string; phieu: { id: number; so: string }[]; thuNgay: number; ghiNo: number; choDuyet?: number }>({
    schema: QtThuDon,
    dau: { donBanId: d.id, ngay: homNay, matKhau: '', dong: dau() as never, xuLyThua: null },
    duong: '/don-ban/thu',
    // Thu hôm nay thì để máy chủ lấy ngày, lỡ chờ duyệt sang hôm sau vẫn đúng ngày ghi tiền.
    doi: (gt) => (gt.ngay === homNay ? { ...gt, ngay: null, matKhau: null } : gt),
    hoiMayChu: true,
    kiemThem: (gt) => {
      const ds = gt.dong as DongThu[];
      const loi: Record<string, string | undefined | false> = { ngay: !gt.ngay ? 'Nhập ngày thu' : gt.ngay > homNay ? CAU.chuaToi : gt.ngay < d.ngay && CAU_THU.truocBan(d.so, d.ngay), matKhau: loiPin(gt, Boolean(gt.ngay) && (gt.ngay as string) < homNay) };
      ds.forEach((x, i) => {
        const l = loaiCua(x.cach);
        if (l === 'ngan_hang' && !x.maGiaoDich?.trim()) loi[`dong.${i}.maGiaoDich`] = 'Nhập mã giao dịch sau khi thấy tiền về tài khoản';
        if (l === 'tien_mat' && x.khachDua !== null && x.soTien && x.khachDua < x.soTien) loi[`dong.${i}.khachDua`] = CAU_BAN.khachThieu(x.khachDua, x.soTien - x.khachDua);
        if (x.cach === 'ghi_no' && x.hanTra && x.hanTra < d.ngay) loi[`dong.${i}.hanTra`] = CAU_BAN.hanTruocBan(x.hanTra);
        if (laCoc(x.cach)) {
          const c = d.coc.find((y) => `coc:${y.khoanId}` === x.cach);
          if (c && x.soTien && x.soTien > c.con) loi[`dong.${i}.soTien`] = CAU_BAN.cocThieu(c.con, x.soTien);
        }
      });
      let thua = 0;
      for (const k of cho) {
        const chia = chiaCua(ds, k.id);
        const i = ds.findLastIndex((x) => x.khoanId === k.id);
        if (chia === k.con) continue;
        const du = thuaCua(ds, k);
        if (du) thua += du;
        else if (i >= 0 && ds[i]?.soTien) loi[`dong.${i}.soTien`] ??= CAU_BAN.phaiTra(k.ten, k.con);
        else if (i < 0) loi.dong = CAU_BAN.phaiTra(k.ten, k.con);
      }
      if (thua && !gt.xuLyThua) loi.xuLyThua = CAU_BAN.xuLyThua(thua);
      return loi;
    },
    xong: (kq) => {
      if (!kq.choDuyet) {
        const thu = kq.phieu.filter((p) => p.so.startsWith('PT'));
        notification.success({
          title: `Đã thu tiền đơn ${kq.so}`,
          description: [kq.thuNgay > 0 && `Thu ngay ${dinhDangTien(kq.thuNgay)}.`, kq.ghiNo > 0 && `Ghi nợ ${dinhDangTien(kq.ghiNo)}.`].filter(Boolean).join(' '),
          btn: thu.length > 0 && <Flex gap={8}>{thu.map((p) => <Button key={p.id} size="small" href={`/in/phieu/${p.id}`} target="_blank">In {p.so}</Button>)}</Flex>,
        });
        if (thu[0]) window.open(`/in/phieu/${thu[0].id}`, '_blank');
      }
      dong();
    },
  });
  const ds = f.gt.dong as DongThu[];
  const chonCach = (k: KhoanDon | undefined) => [
    ...quy.map((q) => ({ value: q.id, label: q.loai === 'tien_mat' ? q.ten : `Chuyển khoản, ${q.ten}`, tim: q.ten })),
    { value: 'the', label: 'Quẹt thẻ' },
    { value: 'ghi_no', label: 'Ghi nợ' },
    ...d.coc.filter((c) => c.khachId === k?.khachId && c.con > 0).map((c) => ({ value: `coc:${c.khoanId}`, label: `Trừ cọc ${c.so}` })),
  ];
  const [thuNgay, ghiNo, truCoc] = [ds.filter((x) => x.cach !== 'ghi_no' && !laCoc(x.cach)), ds.filter((x) => x.cach === 'ghi_no'), ds.filter((x) => laCoc(x.cach))].map((a) => cong(a, (x) => x.soTien ?? 0)) as [number, number, number];
  const daChia = thuNgay + ghiNo + truCoc;
  const thua = cong(cho, (k) => thuaCua(ds, k));
  const lech = phaiThu - daChia;
  const ck = ds.find((x) => loaiCua(x.cach) === 'ngan_hang' && (x.soTien ?? 0) > 0);
  const qCk = quy.find((q) => q.id === ck?.cach);
  const bin = qCk?.nganHang ? NGAN_HANG[qCk.nganHang as keyof typeof NGAN_HANG] : undefined;
  const noiDung = noiDungChuyenKhoan(d.so, d.bienSo);
  const quyVao = [...new Set(ds.filter((x) => (x.soTien ?? 0) > 0 && x.cach !== 'ghi_no' && !laCoc(x.cach)).map((x) => x.cach))];
  const tenQuyVao = quyVao.length === 1 ? quy.find((q) => q.id === quyVao[0])?.ten : undefined;
  const phi = (n: number) => phanTram(n, d.phiThe);

  const thongTin = (i: number) => {
    const x = ds[i] as DongThu;
    const o = (cot: string, ten: string) => ({ f, o: `dong.${i}.${cot}`, nhan: `Dòng ${i + 1}, ${ten}`, anNhan: true });
    if (x.cach === 'ghi_no') {
      const k = cho.find((y) => y.id === x.khoanId);
      const cu = k?.noCu?.quaHan ?? [];
      return <O {...o('hanTra', 'hạn trả')} kieu="ngay" cho="Hạn trả" canhBao={k && cu[0] && !f.canhBao[`dong.${i}.hanTra`] && `${k.ten} ${CAU_BAN.quaHan(cong(cu, (y) => y.con), cu[0].gocSo)}`} />;
    }
    if (x.cach === 'the') return <O {...o('maGiaoDich', 'mã chuẩn chi')} cho="Mã chuẩn chi" goiY={`Phí thẻ ${dinhDangTien(phi(x.soTien ?? 0))}, ${dinhDangPhanTram(d.phiThe)}%, sửa trong Cài đặt. Tiền về tài khoản sau 1 đến 2 ngày, chưa cộng vào số dư hôm nay`} />;
    if (laCoc(x.cach)) return <Typography.Text type="secondary">Cọc còn lại {dinhDangTien(d.coc.find((c) => `coc:${c.khoanId}` === x.cach)?.con ?? 0)}</Typography.Text>;
    if (loaiCua(x.cach) === 'ngan_hang') return <O {...o('maGiaoDich', 'mã giao dịch')} cho="Mã giao dịch" tot={Boolean(x.maGiaoDich) && f.xem !== null && !f.moiLoi[`dong.${i}.maGiaoDich`] && 'Chưa dùng lần nào'} />;
    if (loaiCua(x.cach) !== 'tien_mat') return null;
    const can = x.soTien ?? 0;
    const thoi = x.khachDua === null ? 0 : x.khachDua - can;
    return (
      <>
        <O {...o('khachDua', 'khách đưa')} kieu="tien" cho="Khách đưa" tot={x.khachDua !== null && thoi >= 0 && (thoi ? `Thối lại ${dinhDangTien(thoi)}` : `Khách đưa ${dinhDangTien(x.khachDua)}, không phải trả lại`)} />
        {can > 0 && <Flex gap={6} wrap style={{ marginTop: 6 }}>{goiYDua(can).map((n) => <Button key={n} size="small" onClick={() => f.datO(`dong.${i}.khachDua`, n)}>{dinhDangSo(n)}</Button>)}</Flex>}
      </>
    );
  };
  return (
    <HopForm f={f} ten={`Thu tiền đơn ${d.so}`} nut="Xác nhận và in phiếu thu" dong={dong} rong={980}>
      <Flex gap={32} wrap><span>Tổng đơn <b>{dinhDangTien(d.tong)}</b></span><span>Đã đặt cọc <b>{dinhDangTien(cong(d.coc, (c) => c.con))}</b></span><span>Phải thu <b style={{ color: MAU.lam }}>{dinhDangTien(phaiThu)}</b></span></Flex>
      <Luoi>
        <O f={f} o="ngay" nhan="Ngày thu" batBuoc kieu="ngay" />
        <OMatKhauDoiNgay f={f} hien={Boolean(f.gt.ngay) && (f.gt.ngay as string) < homNay} />
      </Luoi>
      <BangNhap f={f} nutThem="Thêm nguồn thu" dongMoi={() => { const k = cho.find((y) => chiaCua(ds, y.id) < y.con) ?? cho[0]; return { ...MOI, khoanId: k?.id ?? null, soTien: k ? Math.max(0, k.con - chiaCua(ds, k.id)) || null : null }; }}
        cot={[
          { ten: 'Ai trả', rong: 210, o: (i) => <O f={f} o={`dong.${i}.khoanId`} nhan={`Dòng ${i + 1}, ai trả`} anNhan kieu="chon" luaChon={cho.map((k) => ({ value: k.id, label: tenKhoan(k, nhieu) }))} khoa={cho.length === 1} /> },
          { ten: 'Cách trả', rong: 170, o: (i) => <O f={f} o={`dong.${i}.cach`} nhan={`Dòng ${i + 1}, cách trả`} anNhan kieu="chon" luaChon={chonCach(cho.find((k) => k.id === ds[i]?.khoanId))} khiDoi={(cach) => f.datO(`dong.${i}`, { ...ds[i], cach, maGiaoDich: '', khachDua: null, hanTra: null })} /> },
          { ten: 'Số tiền', rong: 140, phai: true, o: (i) => <O f={f} o={`dong.${i}.soTien`} nhan={`Dòng ${i + 1}, số tiền`} anNhan kieu="tien" /> },
          { ten: 'Thông tin kèm theo', rong: 250, o: thongTin },
        ]} />
      <Luoi>
        <Flex vertical gap={8} align="flex-start">
          {ck && qCk ? (
            <Flex gap={16} align="center" wrap>
              {bin && qCk.soTaiKhoan && <QRCode value={maVietQr({ bin, soTaiKhoan: qCk.soTaiKhoan, soTien: ck.soTien ?? 0, noiDung })} size={170} errorLevel="M" />}
              <Flex vertical gap={4}><b>{qCk.nganHang}</b><span>{qCk.soTaiKhoan}</span><span>{qCk.chuTaiKhoan}</span><span>{dinhDangTien(ck.soTien ?? 0)}</span><span>Nội dung: {noiDung}</span><Typography.Text type="secondary" style={{ maxWidth: 230 }}>Khách quét mã. Thấy tiền về tài khoản rồi mới nhập mã giao dịch và xác nhận.</Typography.Text></Flex>
            </Flex>
          ) : <Typography.Text type="secondary">Mã QR hiện ở đây khi chọn chuyển khoản</Typography.Text>}
          {thua > 0 && <div style={{ width: '100%' }}><O f={f} o="xuLyThua" nhan={`Xử lý phần thừa ${dinhDangTien(thua)}`} batBuoc kieu="chon" luaChon={tuBang(XU_LY)} goiY={f.gt.xuLyThua === 'tra_lai' && 'Trả lại từ quỹ thì phần mềm lập thêm phiếu chi'} /></div>}
        </Flex>
        <KhoiKq sai={lech > 0 || (lech < 0 && !thua)}>
          <Dong a="Phải thu" tien={phaiThu} />
          {lech > 0 && <Dong a="Đã chia" tien={daChia} />}
          <Dong a={tenQuyVao ? `Thu ngay, vào quỹ ${thuongDau(tenQuyVao)}` : 'Thu ngay'} tien={thuNgay} />
          {truCoc > 0 && <Dong a="Trừ tiền đặt cọc" tien={truCoc} />}
          <Dong a="Ghi vào công nợ" tien={ghiNo} />
          {lech > 0 ? <Dong a="Còn thiếu" tien={lech} dam mau={MAU.do} /> : <Dong a={thua ? 'Khách trả thừa' : 'Chênh lệch'} tien={Math.abs(lech)} />}
        </KhoiKq>
      </Luoi>
    </HopForm>
  );
}

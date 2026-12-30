import { boDau, CAU, CAU_MUA, congNgay, cong, dinhDangSo, dinhDangTien, docDoanHang, khopTim, type QtNhapNhanh, taoQtNhapNhanh, TEN_KHO, trungDong } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, AutoComplete, Button, Flex, Input, Typography } from 'antd';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { guiTho, lay, type Tep } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { maGan } from '../../chung/chonHang.tsx';
import { chonNcc, type DanhMuc, type MatHang, useDanhMuc } from '../../chung/danhMuc.ts';
import { Dong, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormNcc } from '../nhaCungCap/NhaCungCap.tsx';
import { chonCachTra, type NccNo, useNcc } from './chung.tsx';
import { boDvtTrong, canhBaoGia, DONG_TRONG, type DongMuaForm, giaLanTruoc, tienDong } from './TaoPhieu.tsx';

/** go là chữ đang gõ ở ô mã, chưa chắc đã khớp mã nào. */
type DongNhanh = DongMuaForm & { go: string };
const TRONG: DongNhanh = { ...DONG_TRONG, go: '' };
const laTrong = (d: DongNhanh) => !d.go.trim() && !d.matHangId && !d.soLuong && !d.donGia;
/** Dòng trống ở cuối bảng chỉ để gõ tiếp, không tính là một món. */
const boCuoi = (ds: DongNhanh[]) => ds.slice(0, ds.findLastIndex((d) => !laTrong(d)) + 1);
const taoSchema = (donVi: DanhMuc['donVi']) =>
  z.preprocess((v) => {
    const x = v as { dong: DongNhanh[] };
    const dong = boCuoi(x.dong);
    return { ...x, dong: dong.length ? dong : x.dong.slice(0, 1) };
  }, boDvtTrong(taoQtNhapNhanh(donVi))) as unknown as typeof QtNhapNhanh;
type Nhap = { id: number; duLieu: { form: object; tep: Tep[] } };
const COT = ['matHangId', 'soLuong', 'donGia'] as const;

export function NhapNhanh() {
  const { data: dm } = useDanhMuc();
  const { data: ncc } = useNcc();
  const { data: nhap } = useQuery({ queryKey: ['nhap', 'nhap_nhanh'], queryFn: () => lay<Nhap[]>('/nhap?loai=nhap_nhanh'), refetchOnWindowFocus: false });
  return dm && ncc && nhap ? <Form dm={dm} dsNcc={ncc} nhap={nhap[0]} /> : null;
}

function Form({ dm, dsNcc, nhap }: { dm: DanhMuc; dsNcc: NccNo[]; nhap?: Nhap | undefined }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  const { notification } = App.useApp();
  const [tep, datTep] = useState<Tep[]>(nhap?.duLieu.tep ?? []);
  const [doan, datDoan] = useState('');
  const [them, datThem] = useState(false);
  const [xong, datXong] = useState(false);
  const [luuLuc, datLuuLuc] = useState<string | null>(null);
  const maNhap = useRef(nhap?.id ?? null);
  const khung = useRef<HTMLDivElement>(null);
  const schema = useMemo(() => taoSchema(dm.donVi), [dm.donVi]);
  const f = useBieuMau<typeof QtNhapNhanh, { id: number; so: string; tong: number; soMon: number }>({
    schema,
    dau: { nccId: null as never, ngayDat: homNay, cachTra: dm.quy.find((q) => q.hoatDong && q.loai === 'tien_mat')?.id ?? ('ghi_no' as const), hanTra: null, maGiaoDich: '', dong: [{ ...TRONG }] as never, ...(nhap?.duLieu.form as object | undefined), nhapId: null, tepIds: [] },
    duong: '/mua-hang/nhap-nhanh',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, dong: boCuoi(gt.dong as never), nhapId: maNhap.current, tepIds: tep.map((t) => t.id) }),
    kiemThem: (gt) => {
      const ds = gt.dong as DongNhanh[];
      return {
        ngayDat: gt.ngayDat > homNay && CAU.chuaToi,
        maGiaoDich: dm.quy.find((q) => q.id === gt.cachTra)?.loai === 'ngan_hang' && !gt.maGiaoDich && CAU_MUA.thieuMaGd,
        ...Object.fromEntries(ds.flatMap((d, i) => {
          const m = dm.matHang.find((x) => x.id === d.matHangId);
          const [trung, truoc] = [trungDong(ds, i), giaLanTruoc(dm, d)];
          const gan = !m && d.go.trim() ? dm.matHang.find((x) => x.ma === maGan(dm.matHang, d.go)) : undefined;
          return [
            [`dong.${i}.matHangId`, trung && m ? CAU_MUA.trungDong(m.ma, trung) : !m && d.go.trim() ? `Không có mã ${d.go.trim()}.${gan ? ` Có phải ${gan.ma}, ${gan.ten}?` : ''}` : undefined],
            [`dong.${i}.donGia`, m && d.donGia === null && truoc !== null ? CAU_MUA.thieuGia(truoc) : undefined],
          ];
        })),
      };
    },
    canhBaoThem: (gt) => canhBaoGia(dm, gt.dong as DongMuaForm[]),
    xong: (kq) => {
      notification.success({ title: `Đã lưu ${kq.so} và nhập kho`, description: `${kq.soMon} món, ${dinhDangTien(kq.tong)}. Kho, quỹ và công nợ đã cập nhật.` });
      datXong(true);
      void di(`/mua-hang/${kq.id}`, { replace: true, state: DA_LUU });
    },
  });
  const dong = f.gt.dong as DongNhanh[];
  const n = dsNcc.find((x) => x.id === f.gt.nccId);
  const hang = (i: number) => dm.matHang.find((m) => m.id === dong[i]?.matHangId);
  const tam = cong(dong, tienDong);
  const datDong = (i: number, doi: Partial<DongNhanh>) => {
    const ds = dong.map((d, j) => (j === i ? { ...d, ...doi } : d));
    f.dat({ dong: (ds.at(-1) && laTrong(ds.at(-1) as DongNhanh) ? ds : [...ds, { ...TRONG }]) as never });
  };
  const goMa = (i: number, go: string, chac?: MatHang) => {
    const m = chac ?? dm.matHang.find((x) => x.hoatDong && boDau(x.ma) === boDau(go.trim()));
    datDong(i, m ? { go: m.ma, matHangId: m.id, dvt: m.dvt, donGia: m.tungCo ? m.giaVon : (dong[i]?.donGia ?? null) } : { go, matHangId: null, dvt: null });
  };

  // Lưu nháp: tự động mỗi 10 giây khi có thay đổi, hoặc khi bấm nút.
  const hien = JSON.stringify({ form: { ...f.gt, tepIds: [] }, tep });
  const daLuu = useRef(hien);
  const luuNhap = async (): Promise<unknown> => {
    const soMon = boCuoi(dong).length;
    const kq = await guiTho<{ id: number }>('/nhap/luu', { dl: { id: maNhap.current, loai: 'nhap_nhanh', ten: `Nhập nhanh ${n?.ten ?? 'chưa chọn nhà cung cấp'}, ${soMon} món, ${dinhDangTien(tam)}`, duLieu: JSON.parse(hien) } });
    maNhap.current = kq.id;
    daLuu.current = hien;
    f.daCat();
    datLuuLuc(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }));
    return kq;
  };
  const tuLuu = useRef(luuNhap);
  useEffect(() => {
    tuLuu.current = async () => (!xong && !f.dangGui && daLuu.current !== hien ? luuNhap() : undefined);
  });
  useEffect(() => {
    // Mất mạng thì lần sau lưu tiếp, nội dung vẫn còn trên màn hình.
    const h = setInterval(() => void tuLuu.current().catch(() => undefined), 10_000);
    return () => clearInterval(h);
  }, []);

  const toiO = (i: number, cot: string) => setTimeout(() => { const el = document.getElementById(`${f.ma}-dong.${i}.${cot}`) as HTMLInputElement | null; el?.focus(); el?.select?.(); }, 30);
  const phim = (e: KeyboardEvent) => {
    if (e.ctrlKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      return void f.gui();
    }
    const m = /dong\.(\d+)\.(\w+)$/.exec((e.target as HTMLElement).id);
    if (!m) return;
    const [i, cot] = [Number(m[1]), m[2] as (typeof COT)[number]];
    if (e.key === 'F2') {
      e.preventDefault();
      (e.target as HTMLInputElement).select?.();
    } else if (e.ctrlKey && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      if (i > 0 && dong[i - 1]) datDong(i, { ...(dong[i - 1] as DongNhanh) });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const k = COT.indexOf(cot);
      if (k < COT.length - 1) toiO(i, COT[k + 1] as string);
      else {
        if (i === dong.length - 1) f.dat({ dong: [...dong, { ...TRONG }] as never });
        toiO(i + 1, COT[0]);
      }
    }
  };
  const dien = () => {
    const moi = docDoanHang(doan, dm.matHang).map((d): DongNhanh => {
      const m = dm.matHang.find((x) => x.id === d.matHangId);
      return { ...TRONG, go: m?.ma ?? d.chu, matHangId: m?.id ?? null, dvt: m?.dvt ?? null, soLuong: d.soLuong, donGia: d.donGia ?? (m?.tungCo ? m.giaVon : null) };
    });
    if (!moi.length) return;
    f.dat({ dong: [...boCuoi(dong), ...moi, { ...TRONG }] as never });
    datDoan('');
  };
  return (
    <Trang duong={[<Link key="h" to="/mua-hang">Mua hàng</Link>]} ten="Nhập nhanh" phu="Dùng cho hàng mua lẻ, không có hóa đơn"
      nut={<><Button onClick={() => void luuNhap().then(() => notification.success({ title: 'Đã lưu nháp', description: 'Mở lại màn này là thấy. Kho chưa thay đổi.' }))}>Lưu nháp</Button><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu và nhập kho</Button></>}>
      <KhungLoi f={f} />
      <Vung>
        <Luoi cot={4}>
          <O f={f} o="nccId" nhan="Nhà cung cấp" batBuoc kieu="chon" luaChon={chonNcc(dm.ncc)} tot={n && `Đang nợ ${dinhDangTien(n.dangNo)}`} phai={<Button type="link" size="small" style={{ padding: 0 }} onClick={() => datThem(true)}>Thêm mới</Button>} />
          <O f={f} o="ngayDat" nhan="Ngày mua" batBuoc kieu="ngay" />
          <O f={f} o="cachTra" nhan="Thanh toán" batBuoc kieu="chon" luaChon={chonCachTra(dm, n?.traTruoc ?? 0)} khiDoi={(v) => f.dat({ hanTra: v === 'ghi_no' ? congNgay(f.gt.ngayDat, n?.soNgayNo ?? 30) : null })} />
          {f.gt.cachTra === 'ghi_no' ? <O f={f} o="hanTra" nhan="Hạn trả" batBuoc kieu="ngay" /> : dm.quy.find((q) => q.id === f.gt.cachTra)?.loai === 'ngan_hang' ? <O f={f} o="maGiaoDich" nhan="Mã giao dịch" batBuoc /> : null}
          <div>
            <label htmlFor="anh-phieu" style={{ display: 'block', height: 22, marginBottom: 6 }}>Chứng từ</label>
            <TaiTep id="anh-phieu" ds={tep} doi={datTep} />
            {!tep.length && <Typography.Text type="secondary" style={{ fontSize: 13 }}>Có thể chụp phiếu giao hàng để lưu</Typography.Text>}
          </div>
        </Luoi>
      </Vung>
      <Vung>
        <div ref={khung} role="presentation" onKeyDown={phim}>
          <BangNhap f={f} dongMoi={() => ({ ...TRONG })} anNut
            cot={[
              { ten: 'Số', rong: 40, o: (i) => i + 1 },
              {
                ten: 'Mã hoặc tên hàng', rong: 230,
                o: (i) => <O f={f} o={`dong.${i}.matHangId`} nhan={`Dòng ${i + 1}, mã hàng`} anNhan con={(p) => (
                  <AutoComplete id={p.id} status={p.status} style={{ width: '100%' }} aria-label={`Dòng ${i + 1}, mã hàng`} placeholder="Gõ 2 chữ để tìm" value={dong[i]?.go ?? ''} popupMatchSelectWidth={320} defaultActiveFirstOption
                    options={(dong[i]?.go.trim().length ?? 0) >= 2 && !dong[i]?.matHangId ? dm.matHang.filter((m) => m.hoatDong && khopTim(`${m.ma} ${m.ten}`, dong[i]?.go ?? '')).slice(0, 8).map((m) => ({ value: m.ma, label: `${m.ma}, ${m.ten}` })) : []}
                    onChange={(v) => goMa(i, v ?? '')} onSelect={(v) => goMa(i, v, dm.matHang.find((m) => m.ma === v))} onBlur={p.onBlur} />
                )} />,
              },
              { ten: 'Tên hàng', rong: 200, o: (i) => <span style={{ color: hang(i) ? undefined : MAU.xam }}>{hang(i)?.ten ?? 'Tự điền theo mã'}</span> },
              { ten: 'Kho', rong: 90, o: (i) => { const m = hang(i); return m ? TEN_KHO[m.kho].replace('Kho ', '') : ''; } },
              { ten: 'Số lượng', rong: 110, phai: true, o: (i) => <O f={f} o={`dong.${i}.soLuong`} nhan={`Dòng ${i + 1}, số lượng`} anNhan kieu="sl" hauTo={hang(i)?.dvt.toLowerCase()} khiDoi={(v) => datDong(i, { soLuong: v })} /> },
              { ten: 'Đơn giá', rong: 140, phai: true, o: (i) => <O f={f} o={`dong.${i}.donGia`} nhan={`Dòng ${i + 1}, đơn giá`} anNhan kieu="tien" hauTo="" khiDoi={(v) => datDong(i, { donGia: v })} /> },
              { ten: 'Thành tiền', rong: 120, phai: true, o: (i) => (laTrong(dong[i] ?? TRONG) ? '' : <b>{dinhDangSo(tienDong(dong[i]))}</b>) },
            ]} />
        </div>
        <Flex justify="space-between" align="center" gap={16} wrap style={{ marginTop: 12 }}>
          <Flex gap={16} wrap>
            {[['Enter', 'ô tiếp theo'], ['Ctrl + D', 'chép dòng trên'], ['F2', 'sửa ô'], ['Ctrl + S', 'lưu phiếu']].map(([k, v]) => <span key={k}><Typography.Text keyboard>{k}</Typography.Text> {v}</span>)}
          </Flex>
          <div style={{ minWidth: 220 }}><Dong a="Tạm tính" tien={tam} dam /></div>
        </Flex>
        {luuLuc && <Typography.Text type="secondary" style={{ fontSize: 13 }}>Đã tự lưu nháp lúc {luuLuc}</Typography.Text>}
      </Vung>
      <Vung ten="Gõ hoặc dán cả đoạn, phần mềm chia thành từng dòng">
        <Flex gap={8} align="flex-start" wrap>
          <Input.TextArea aria-label="Đoạn cần chia" autoSize={{ minRows: 1, maxRows: 6 }} style={{ flex: '1 1 360px' }} value={doan} onChange={(e) => datDoan(e.target.value)} placeholder="Ví dụ: 10 lọc dầu vios 85k, 4 bugi denso 150k, 2 lít dầu bóng 340k" />
          <Button disabled={!doan.trim()} onClick={dien}>Điền vào bảng</Button>
        </Flex>
      </Vung>
      {them && <FormNcc dong={() => datThem(false)} xong={(kq) => f.datO('nccId', kq.id)} />}
      <RoiTrang chan={f.daDoi && !xong && dong.some((d) => !laTrong(d))} luuNhap={luuNhap} ke={`Phiếu nhập nhanh đang có ${boCuoi(dong).length} dòng hàng chưa lưu.`} />
    </Trang>
  );
}

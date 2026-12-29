import { boDau, CAU_BAN, congNgay, dinhDangLuc, dinhDangNgay, GOC_CHUP, type GocChup, KIEM_KHI_NHAN, lucTu, MUC_XANG, QtTiepNhan, thuongDau } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Checkbox, Flex } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { lay, type Tep } from '../../chung/api.ts';
import { type BanNhap, useBanNhap, useLuuNhap } from '../../chung/banNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { type DanhMuc, tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { HaiCot, Luoi, Vung } from '../../chung/hienThi.tsx';
import { bayGio, usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { LichSuXe, loiKm, OXeKhach, TheNhac, type TraBien, useChupBien, useDienXe, useTraBien } from './chung.tsx';

const GOC = Object.keys(GOC_CHUP) as GocChup[];

export function NhanXe() {
  const [q] = useSearchParams();
  const maNhap = q.get('nhap');
  const { data: dm } = useDanhMuc();
  const { data: nhap } = useBanNhap('tiep_nhan', Boolean(maNhap));
  const { data: soTiep } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  if (!dm || (maNhap && !nhap)) return null;
  const n = nhap?.find((x) => x.id === Number(maNhap));
  return <Form key={n?.id ?? 0} dm={dm} nhap={n} soTiep={soTiep?.TN ?? ''} bien={q.get('bien') ?? ''} />;
}

/** Món vừa thay mà khách lại yêu cầu làm: nhắc hỏi có phải va chạm mới không. */
function monVuaThay(tra: TraBien | undefined, yeuCau: string, homNay: string) {
  if (!tra?.xe || yeuCau.length < 5) return [];
  const yc = boDau(yeuCau);
  return tra.lichSu
    .flatMap((l) => l.dong.map((d) => ({ ...d, ngay: l.ngay })))
    .filter((d) => (d.denNgay ? d.denNgay >= homNay : d.ngay >= congNgay(homNay, -90)) && yc.includes(boDau(d.ten.replace(/^(thay|sơn|gò nắn|gò)\s+/i, '')).split(/\s+/).slice(0, 2).join(' ')))
    .slice(0, 2);
}

function Form({ dm, nhap, soTiep, bien: bienDau }: { dm: DanhMuc; nhap?: BanNhap | undefined; soTiep: string; bien: string }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  const { notification } = App.useApp();
  const cu = nhap?.duLieu as { form: Record<string, unknown>; anh: Partial<Record<GocChup, Tep>>; hong: Tep[] } | undefined;
  const [anh, datAnh] = useState<Partial<Record<GocChup, Tep>>>(cu?.anh ?? {});
  const [hong, datHong] = useState<Tep[]>(cu?.hong ?? []);
  const [bien, datBien] = useState((cu?.form.bienSo as string | undefined) ?? bienDau);
  const [xong, datXong] = useState(false);
  const [moLuc] = useState(bayGio);
  const tra = useTraBien(bien);
  const f = useBieuMau<typeof QtTiepNhan, { id: number; so: string }>({
    schema: QtTiepNhan,
    dau: {
      bienSo: bienDau, tenKhach: '', dienThoai: '', dongXe: '', soKm: null as never, thayDongHo: false, mucXang: null as never, henTra: null as never, yeuCau: '', doDeLai: '', kiemTra: [],
      ...cu?.form, nhapId: nhap?.id ?? null, anh: Object.fromEntries(GOC.map((g) => [g, anh[g]?.id ?? null])) as never, anhHong: hong.map((t) => t.id),
    },
    duong: '/tiep-nhan/nhan',
    kiemThem: (gt) => ({
      bienSo: Boolean(tra?.xe && tra.phieu) && CAU_BAN.dangOXuong(tra?.xe ? (tra.phieu?.so ?? '') : ''),
      dongXe: tra && !tra.xe && !gt.dongXe?.trim() && 'Chọn dòng xe',
      soKm: loiKm(tra, gt),
      henTra: Boolean(gt.henTra && lucTu(gt.henTra) <= bayGio()) && CAU_BAN.gioQua,
    }),
    xong: (kq, dl) => {
      notification.success({ title: `Đã nhận xe ${dl.bienSo}, phiếu ${kq.so}`, btn: <Button size="small" onClick={() => void di(`/bao-gia/lap?bien=${dl.bienSo}`)}>Lập báo giá</Button> });
      window.open(`/in/bien-nhan/${kq.id}`, '_blank');
      datXong(true);
      void di('/tiep-nhan', { replace: true, state: DA_LUU });
    },
  });
  useDienXe(f, tra);
  const chupBien = useChupBien(f, datBien);
  const luuNhap = useLuuNhap({ f, loai: 'tiep_nhan', xong, ten: `Nhận xe ${f.gt.bienSo || 'chưa có biển số'}`, duLieu: { form: { ...f.gt, anh: undefined, anhHong: undefined }, anh, hong } });
  const datGoc = (g: GocChup, t: Tep | undefined) => {
    datAnh((a) => ({ ...a, [g]: t }));
    // Ghi đúng ô của góc này. Hai ảnh tải xong cùng lúc mà ghi cả nhóm thì ảnh sau làm mất ảnh trước.
    f.datO(`anh.${g}`, t?.id ?? null);
  };
  const vuaThay = monVuaThay(tra, f.gt.yeuCau ?? '', homNay);
  const kiem = f.gt.kiemTra ?? [];
  const xe = tra?.xe;
  return (
    <Trang duong={[<Link key="t" to="/tiep-nhan">Tiếp nhận xe</Link>]} ten="Tiếp nhận xe" phu={`Phiếu ${soTiep}, ${dinhDangLuc(moLuc)}`}
      nut={
        <>
          <Button onClick={() => void di('/tiep-nhan')}>Hủy</Button>
          <Button onClick={() => void luuNhap().then((kq) => { if (kq) { datXong(true); void di('/tiep-nhan', { state: DA_LUU }); } })}>Lưu nháp</Button>
          <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Nhận xe, in biên nhận</Button>
        </>
      }>
      <KhungLoi f={f} />
      <HaiCot rong={360}
        trai={
          <>
            <Vung ten="Xe và khách">
              <Luoi cot={3}>
                <OXeKhach f={f} dm={dm} tra={tra} doiBien={(v) => datBien(v ?? '')} chupBien={chupBien} thu={(n) => `${xe?.dongXe}${xe?.namSx ? ` ${xe.namSx}` : ''}. Đã có hồ sơ, vào lần thứ ${n + 1}`} />
                <O f={f} o="mucXang" nhan="Mức xăng" batBuoc kieu="chon" luaChon={tuBang(MUC_XANG)} />
                <O f={f} o="henTra" nhan="Hẹn trả xe" batBuoc kieu="ngayGio" />
                <O f={f} o="yeuCau" nhan="Yêu cầu của khách" batBuoc kieu="dai" rong={3} />
                <O f={f} o="doDeLai" nhan="Đồ khách để lại" rong={3} />
              </Luoi>
            </Vung>
            <Vung ten={`Ảnh xe lúc nhận, ${GOC.filter((g) => anh[g]).length} trên 4`}>
              <O f={f} o="anh" nhan="Ảnh xe lúc nhận" anNhan
                con={(p) => (
                  <Flex gap={16} wrap>
                    {GOC.map((g, i) => (
                      <Flex key={g} vertical gap={6} align="center" style={{ border: '1px dashed #d9d9d9', borderRadius: 8, padding: 12, minWidth: 130 }}>
                        <span>{GOC_CHUP[g]}</span>
                        <TaiTep {...(i ? {} : { id: p.id })} ds={anh[g] ? [anh[g]] : []} nhieu={false} nhan={anh[g] ? 'Chụp lại' : 'Thêm ảnh'} nhanFile="image/*" doi={(ds) => datGoc(g, ds[0])} />
                      </Flex>
                    ))}
                  </Flex>
                )} />
            </Vung>
            <Vung ten="Ảnh chỗ hỏng">
              <O f={f} o="anhHong" nhan="Ảnh chỗ hỏng" anNhan goiY="Báo giá cho bảo hiểm lấy ảnh từ đây" con={(p) => <TaiTep id={p.id} ds={hong} nhanFile="image/*" doi={(ds) => { datHong(ds); f.dat({ anhHong: ds.map((t) => t.id) }); }} />} />
            </Vung>
          </>
        }
        phai={
          <>
            <Vung ten="Kiểm tra cùng khách">
              <Flex vertical gap={10}>{KIEM_KHI_NHAN.map((k) => <Checkbox key={k} checked={kiem.includes(k)} onChange={(e) => f.dat({ kiemTra: e.target.checked ? [...kiem, k] : kiem.filter((x) => x !== k) })}>{k}</Checkbox>)}</Flex>
            </Vung>
            <Vung ten="Lịch sử xe"><LichSuXe tra={tra} /></Vung>
            {vuaThay.length > 0 && <TheNhac ten="AI nhắc">{vuaThay.map((v) => <div key={v.id}>{v.ten} mới {v.loai === 'hang_hoa' ? 'thay' : 'làm'} ngày {dinhDangNgay(v.ngay)}. Hỏi khách có phải va chạm mới không, vì liên quan đến bảo hành.</div>)}</TheNhac>}
          </>
        } />
      <RoiTrang chan={f.daDoi && !xong} ke={`Phiếu nhận xe ${thuongDau(f.gt.bienSo ?? '').toUpperCase() || 'đang nhập'} chưa lưu.`} luuNhap={luuNhap} />
    </Trang>
  );
}

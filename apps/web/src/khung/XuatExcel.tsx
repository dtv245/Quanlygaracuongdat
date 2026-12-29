import { cuoiThang, dauThang, PHAN_EXCEL, type PhanExcel, QtXuatExcel, thangCua } from '@garapro/core';
import { hoi } from '../chung/api.ts';
import { O, useBieuMau } from '../chung/bieuMau.tsx';
import { tuBang } from '../chung/danhMuc.ts';
import { Dong, KhoiKq, Luoi } from '../chung/hienThi.tsx';
import { HopForm } from '../chung/hopForm.tsx';
import { usePhien } from '../chung/phien.tsx';

const viet = (s: string) => s.split('-').toReversed().join('-');
const tenTep = (tu: string, den: string) => (tu === dauThang(thangCua(tu)) && den === cuoiThang(thangCua(tu)) ? `GaraPro_${viet(thangCua(tu))}.xlsx` : `GaraPro_${viet(tu)}_${viet(den)}.xlsx`);

/** Xuất nhiều phần ra một file Excel, mỗi phần một trang. */
export function XuatExcel({ dong }: { dong: () => void }) {
  const { homNay } = usePhien();
  const t = thangCua(homNay);
  const f = useBieuMau({
    schema: QtXuatExcel,
    dau: { phan: [] as PhanExcel[], tu: dauThang(t), den: cuoiThang(t), giaVon: null as never },
    khiGui: async (dl) => { window.location.assign(`/api${hoi('/xuat-excel', { ...dl, phan: dl.phan.join(',') })}`); return {}; },
    xong: dong,
  });
  const du = f.gt.phan.length === Object.keys(PHAN_EXCEL).length;
  return (
    <HopForm f={f} ten="Xuất Excel" nut="Xuất file" lam="xuất" dong={dong} rong={600}>
      <Luoi>
        <O f={f} o="phan" nhan="Xuất phần nào" batBuoc rong={2} kieu="chonNhieu" luaChon={tuBang(PHAN_EXCEL)} phai={<a href="#tat-ca" onClick={(e) => { e.preventDefault(); f.dat({ phan: du ? [] : (Object.keys(PHAN_EXCEL) as PhanExcel[]) }); }}>{du ? 'Bỏ chọn hết' : 'Chọn tất cả'}</a>} />
        <O f={f} o="tu" nhan="Từ ngày" batBuoc kieu="ngay" />
        <O f={f} o="den" nhan="Đến ngày" batBuoc kieu="ngay" />
        <O f={f} o="giaVon" nhan="Cột giá vốn và lãi" batBuoc kieu="chon" luaChon={[{ value: 'co', label: 'Có' }, { value: 'khong', label: 'Không' }]} goiY="Gửi file cho người ngoài thì chọn Không" />
      </Luoi>
      {f.gt.phan.length > 0 && f.gt.tu && f.gt.den && <KhoiKq><Dong a="Số trang trong file" b={f.gt.phan.length} /><Dong a="Tên file" b={tenTep(f.gt.tu, f.gt.den)} /></KhoiKq>}
    </HopForm>
  );
}

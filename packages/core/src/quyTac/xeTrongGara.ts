import { z } from 'zod';
import { CAU_XE } from '../xeTrongGara.ts';
import { ngayGio, QtGiaoXe } from './banHang.ts';
import { chu, ma, ngay } from './chung.ts';
import { bienSo } from './danhMuc.ts';

const tiepNhanId = ma(CAU_XE.chonXe);
const henVe = ngayGio('Chọn giờ hẹn mới');
export const QtRaTam = z.object({ tiepNhanId, nguoiLai: chu(CAU_XE.nguoiLai, 2, 80), henVe });
export const QtDaVe = z.object({ tiepNhanId });
export const QtSuaHenVe = z.object({ tiepNhanId, henVe });
export const QtKhongSua = z.object({ tiepNhanId });
/** Xe bảo hành mà khách không trả tiền thì không có đơn bán. Vẫn ghi người nhận, số km, giờ giao như form Giao xe. */
export const QtGiaoBaoHanh = QtGiaoXe.pick({ nguoiNhan: true, dienThoaiNhan: true, soKm: true, luc: true }).extend({ tiepNhanId });

/** Phiếu nào đã thấy xe, và biển số các xe lạ ngoài bãi. Xe trong sổ mà không có trong danh sách thấy là không thấy. */
export const QtKiemXe = z.object({ thay: z.array(z.number().int().positive()).max(500), xeLa: z.array(bienSo).max(100) });
export const QtXuLyLech = z.object({ dongId: ma('Chọn xe'), cach: z.enum(['da_thay', 'bo_qua']) });
export const QtNgayXe = z.object({ ngay: ngay() });

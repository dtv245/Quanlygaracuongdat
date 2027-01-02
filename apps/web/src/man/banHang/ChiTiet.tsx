import { CACH_TRA_HANG, cong, congThangNgay, dinhDangDienThoai, dinhDangLuc, dinhDangNgay, dinhDangSo, dinhDangSoLuong, dinhDangTien, LOAI_KHACH, LY_DO_HUY_DON, LY_DO_HUY_THU, ngayCua, PHU_TUNG_CU, TEN_AI_TRA, thuongDau, TINH_TRANG_HANG_TRA, TRANG_THAI_DON, VI_SAO_KHOA } from '@garapro/core';
import { Alert, Button, Checkbox, Dropdown, Flex, Result, Steps, Table, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, BienSo, cotTien, Dong, HaiCot, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { XemTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { NhatKyXem } from '../baoGia/ChiTiet.tsx';
import { cotPhuongAn, GiamCu, TheDon, useBaoGia, vietTienDong } from '../baoGia/chung.tsx';
import { HanTra } from '../congNo/CongNo.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { HopHuy } from '../quy/form.tsx';
import { lucPhieu } from '../thuChi/chung.tsx';
import { type ChiTietDon, type DongDon, type PhieuTra, useDon } from './chung.tsx';
import { cauThanhToan, GiaoXe } from './GiaoXe.tsx';
import { ThuTien } from './ThuTien.tsx';

type ThanhToan = { khoa: string; ngay: string; luc: number; phieu: string; idPhieu: number | null; ten: string; nguon: string; soTien: number; huy: boolean };

export function DonBanChiTiet() {
  const { id } = useParams();
  const [q, datQ] = useSearchParams();
  const { homNay } = usePhien();
  const { data: d, error } = useDon(id);
  const { data: dm } = useDanhMuc();
  const { data: bg } = useBaoGia(d?.baoGiaId);
  const [mo, datMo] = useState<'giao' | 'huy' | 'huy-thu' | null>(null);
  const [kiem, datKiem] = useState<string[]>([]);
  const [huyTra, datHuyTra] = useState<PhieuTra | null>(null);
  const di = useNavigate();
  if (error) return <Result status="404" title={error.message} extra={<Link to="/ban-hang"><Button type="primary">Về danh sách đơn bán</Button></Link>} />;
  if (!d || !dm) return null;
  const t = d.trangThai;
  const huy = t === 'da_huy';
  const phieuThu = d.phieu.filter((p) => p.chieu === 'thu' && p.trangThai === 'da_ghi');
  const thu = q.get('thu') === '1' && t === 'cho_thu';
  const coXe = d.xe !== null;
  const conNo = d.khoan.filter((k) => k.con > 0 && k.hanTra);
  const soCot = 3 + (d.baoGia ? 2 : 0) + (d.loaiKhach === 'bao_hiem' ? 1 : 0);
  const giamTien = cong(d.dong, (x) => x.giamTien);
  const giamGia = d.don.tienHang - d.tong - giamTien;
  const buoc = t === 'cho_thu' ? 3 : d.giao ? 5 : 4;
  const buocLe = t === 'cho_thu' ? 1 : d.giao || !coXe ? 3 : 2;
  const thanhToan: ThanhToan[] = [
    ...d.phieu.map((p) => ({ khoa: `p${p.id}`, ngay: p.ngay, luc: p.luc, phieu: p.so, idPhieu: p.id, ten: p.doiTuong ?? p.dienGiai ?? '', nguon: `${p.quy}${p.maGiaoDich ? `, mã ${p.maGiaoDich}` : ''}`, soTien: p.chieu === 'thu' ? p.soTien : -p.soTien, huy: p.trangThai !== 'da_ghi' })),
    ...d.truCoc.map((c, i) => ({ khoa: `c${i}`, ngay: c.ngay, luc: c.luc, phieu: '', idPhieu: null, ten: c.ten ?? '', nguon: 'Trừ tiền đặt cọc', soTien: c.soTien, huy: false })),
    ...d.khoan.filter((k) => k.con > 0 && k.hanTra).map((k) => ({ khoa: `n${k.id}`, ngay: ngayCua(d.don.thuLuc ?? d.luc), luc: d.don.thuLuc ?? d.luc, phieu: '', idPhieu: null, ten: k.ten, nguon: 'Ghi nợ', soTien: k.con, huy: false })),
  ].toSorted((a, b) => a.ngay.localeCompare(b.ngay) || a.luc - b.luc);
  return (
    <Trang duong={[<Link key="b" to="/ban-hang">Bán hàng</Link>]} ten={`Đơn bán ${d.so}`} phu={`${dinhDangLuc(d.luc)}, ${d.nguoiLap} lập${d.ngay !== homNay ? `, ngày bán ${dinhDangNgay(d.ngay)}` : ''}`}
      nut={!huy ? (
        <>
          <Button danger onClick={() => datMo('huy')}>Hủy đơn</Button>
          <NutKhoa khoa={VI_SAO_KHOA.daGhiSo} onClick={() => undefined}>Sửa đơn</NutKhoa>
          <NutKhoa khoa={t === 'cho_thu' && VI_SAO_KHOA.chuaThu} onClick={() => void di(`/ban-hang/${d.id}/tra-hang`)}>Trả hàng</NutKhoa>
          {phieuThu.length > 1 ? <Dropdown menu={{ items: phieuThu.map((p) => ({ key: p.id, label: <a href={`/in/phieu/${p.id}`} target="_blank" rel="noreferrer">{p.so}, {dinhDangTien(p.soTien)}</a> })) }}><Button>In phiếu thu</Button></Dropdown> : phieuThu[0] && <Button href={`/in/phieu/${phieuThu[0].id}`} target="_blank">In phiếu thu</Button>}
          {(d.truCoc.length > 0 || d.phieu.some((p) => p.trangThai === 'da_ghi' && p.nguonLoai === 'don_ban')) && <Button danger onClick={() => datMo('huy-thu')}>Hủy lần thu tiền</Button>}
          {conNo.length > 0 && t === 'con_no' && (conNo.length > 1
            ? <Dropdown trigger={['click']} menu={{ items: conNo.map((k) => ({ key: k.khachId as number, label: `${k.ten}, ${dinhDangTien(k.con)}` })), onClick: ({ key }) => void di(`/cong-no/khach/${key}?mo=thu`) }}><Button>Thu nợ</Button></Dropdown>
            : <Button onClick={() => void di(`/cong-no/khach/${conNo[0]?.khachId}?mo=thu`)}>Thu nợ</Button>)}
          {t === 'con_no' && <Button onClick={() => void di(`/cong-no/khach/${(conNo.find((k) => k.hanTra && k.hanTra < homNay) ?? conNo[0])?.khachId}?mo=nhac`)}>Nhắc nợ</Button>}
          {t === 'thu_du' && <NutKhoa khoa={VI_SAO_KHOA.hetPhaiThu} onClick={() => undefined}>Thu tiền</NutKhoa>}
          {t === 'cho_thu' && <Button type="primary" onClick={() => datQ({ thu: '1' }, { replace: true })}>Thu tiền</Button>}
          {coXe && (d.giao ? <Button href={`/in/giao-xe/${d.id}`} target="_blank">In phiếu giao xe</Button> : <NutKhoa chinh={t !== 'cho_thu'} khoa={t === 'cho_thu' && VI_SAO_KHOA.chuaThu} onClick={() => datMo('giao')}>Giao xe</NutKhoa>)}
        </>
      ) : (
        <Button onClick={() => void di(d.baoGia ? `/ban-hang/tu-bao-gia/${d.baoGia.id}` : `/ban-hang/ban-le?tu=${d.id}`)}>Sao chép thành phiếu mới</Button>
      )}>
      <Vung>
        {huy ? <Typography.Text type="danger">Đã hủy lúc {d.don.huyLuc && dinhDangLuc(d.don.huyLuc)}, {d.don.huyNguoi}. Lý do: {d.don.huyLyDo}. {VI_SAO_KHOA.daHuy}</Typography.Text>
          : d.baoGia ? <Steps size="small" current={buoc} items={[{ title: 'Lập báo giá' }, { title: 'Khách duyệt' }, { title: 'Đang làm' }, { title: 'Thu tiền' }, { title: 'Giao xe' }]} />
            : <Steps size="small" current={buocLe} items={[{ title: 'Lập đơn' }, { title: 'Thu tiền' }, ...(coXe ? [{ title: 'Giao xe' }] : [])]} />}
      </Vung>
      {t === 'cho_thu' && <Alert type="warning" showIcon title={`Còn phải thu ${dinhDangTien(d.conNo)}`} description="Thu tiền hoặc ghi nợ có hạn trả rồi mới giao xe." />}
      <HaiCot rong={360}
        trai={
          <>
            <Vung ten="Nội dung đơn" phai={<TheDon t={t} ten={TRANG_THAI_DON[t]} />}>
              <Bang<DongDon> dataSource={d.dong}
                columns={[
                  { title: 'Hạng mục', render: (_, x) => <Flex vertical><span>{x.ten}{x.ma && <Typography.Text type="secondary"> {x.ma}</Typography.Text>}</span>{x.tho && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{x.tho} làm</Typography.Text>}{x.daTra > 0 && <span style={{ color: MAU.cam, fontSize: 13 }}>Khách đã trả {dinhDangSoLuong(x.daTra)}</span>}</Flex> },
                  ...(d.baoGia ? cotPhuongAn<DongDon>() : []),
                  { title: 'SL', align: 'right', render: (_, x) => dinhDangSoLuong(x.soLuong) },
                  { title: 'Đơn giá', align: 'right', render: (_, x) => <>{dinhDangSo(x.donGia)}<GiamCu giam={x.giam} /></> },
                  ...(d.loaiKhach === 'bao_hiem' ? [{ title: 'Ai trả', render: (_: unknown, x: DongDon) => TEN_AI_TRA[x.aiTra] }] : []),
                  { title: 'Thành tiền', align: 'right', render: (_, x) => vietTienDong(x, x.thanhTien) },
                ]}
                summary={() => (
                  <>
                    {([['Giảm giá', giamGia], ['Giảm tiền', giamTien]] as const).filter((x) => x[1]).map(([ten, so]) => <Table.Summary.Row key={ten}><Table.Summary.Cell index={0} colSpan={soCot}>{ten}</Table.Summary.Cell><Table.Summary.Cell index={1} align="right">-{dinhDangSo(so)}</Table.Summary.Cell></Table.Summary.Row>)}
                    <Table.Summary.Row><Table.Summary.Cell index={0} colSpan={soCot}><b>Tổng đơn</b></Table.Summary.Cell><Table.Summary.Cell index={1} align="right"><b style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(d.tong)}</b></Table.Summary.Cell></Table.Summary.Row>
                  </>
                )} />
            </Vung>
            <Vung ten="Thanh toán">
              <Bang<ThanhToan> rowKey="khoa" dataSource={thanhToan} rowClassName={(x) => (x.huy ? 'da-huy' : '')} locale={{ emptyText: 'Chưa thu tiền' }}
                columns={[
                  { title: 'Thời gian', render: (_, x) => lucPhieu(x) }, { title: 'Phiếu', render: (_, x) => (x.idPhieu ? <Link to={`/quy-tien/thu-chi?phieu=${x.idPhieu}`}>{x.phieu}</Link> : '') },
                  { title: 'Người trả', dataIndex: 'ten' }, { title: 'Nguồn', dataIndex: 'nguon' }, cotTien('Số tiền', (x) => x.soTien),
                ]} />
              {!huy && d.khoan.filter((k) => k.con > 0 && k.hanTra).map((k) => <Dong key={k.id} a={`${k.ten} còn nợ ${dinhDangTien(k.con)}, hạn trả`} b={<HanTra han={k.hanTra} homNay={homNay} />} />)}
            </Vung>
            {d.traHang.length > 0 && (
              <Vung ten="Hàng khách trả">
                <Bang<PhieuTra> scroll={{ x: 560 }} dataSource={d.traHang} rowClassName={(x) => (x.trangThai === 'da_huy' ? 'da-huy' : '')}
                  columns={[
                    { title: 'Phiếu', render: (_, x) => <span style={{ whiteSpace: 'nowrap' }}>{x.so}</span> }, { title: 'Ngày', render: (_, x) => dinhDangNgay(x.ngay) },
                    { title: 'Hàng', render: (_, x) => <Flex vertical>{x.dong.map((y) => <span key={y.id}>{dinhDangSoLuong(y.soLuong)} {y.dvt.toLowerCase()} {thuongDau(y.ten)}{y.tinhTrang && <Typography.Text type="secondary">, {thuongDau(TINH_TRANG_HANG_TRA[y.tinhTrang])}</Typography.Text>}</span>)}</Flex> },
                    { title: 'Lý do', dataIndex: 'lyDo' }, { title: 'Cách xử lý', render: (_, x) => CACH_TRA_HANG[x.cachXuLy] }, cotTien('Số tiền', (x) => (x.cachXuLy === 'doi' ? null : x.soTien)),
                    { title: '', align: 'right', render: (_, x) => x.trangThai === 'da_ghi' && !huy && <Button size="small" onClick={() => datHuyTra(x)}>Hủy</Button> },
                  ]} />
              </Vung>
            )}
            <Vung ten="Lịch sử"><NhatKyXem ds={d.nhatKy} /></Vung>
          </>
        }
        phai={
          <>
            <Vung ten="Khách và xe" phai={d.xe && <Link to={`/khach-xe/xe/${d.xe.id}`}>Mở hồ sơ xe</Link>}>
              <Flex vertical gap={8}>
                {d.bienSo && <Flex gap={10} align="center"><BienSo so={d.bienSo} /><span>{d.dongXe}</span></Flex>}
                {d.congTy && <span>{d.congTy}</span>}
                <span>{[d.khach, dinhDangDienThoai(d.chuXe.dienThoai)].filter(Boolean).join(', ')}</span>
                <span>{LOAI_KHACH[d.loaiKhach]}</span>
                {d.baoGia && <span>Từ báo giá <Link to={`/bao-gia/${d.baoGia.id}`}>{d.baoGia.so}</Link></span>}
                {d.don.ghiChu && <Typography.Text type="secondary">{d.don.ghiChu}</Typography.Text>}
              </Flex>
            </Vung>
            {coXe && !huy && !d.giao && (
              <Vung ten="Kiểm tra trước khi giao">
                <Flex vertical gap={10}>{d.kiemGiao.map((k) => <Checkbox key={k} checked={kiem.includes(k)} onChange={(e) => datKiem(e.target.checked ? [...kiem, k] : kiem.filter((x) => x !== k))}>{k}</Checkbox>)}</Flex>
              </Vung>
            )}
            {d.giao && (
              <Vung ten="Đã giao xe">
                <Flex vertical gap={6}>
                  <span>{d.giao.nguoiNhan}{d.giao.dienThoaiNhan ? `, ${dinhDangDienThoai(d.giao.dienThoaiNhan)}` : ''} nhận lúc {dinhDangLuc(d.giao.giaoLuc)}</span>
                  {d.giao.soKm !== null && <span>{dinhDangSo(d.giao.soKm)} km</span>}
                  <span>Phụ tùng cũ: {thuongDau(PHU_TUNG_CU[d.giao.phuTungCu])}</span>
                  <Flex gap={8} wrap>{d.giao.tep.map((x) => <XemTep key={x.id} tep={x} />)}</Flex>
                </Flex>
              </Vung>
            )}
            <BaoHanh d={d} />
            {d.lai && (
              <Vung ten="Lãi của xe này">
                <Dong a={d.congTy ? 'Khách và bảo hiểm trả' : 'Khách trả'} tien={d.lai.khachTra} />
                <Dong a="Phụ tùng đã lắp" tien={-d.lai.phuTung} />
                <Dong a="Vật tư đã dùng" tien={-d.lai.vatTu} />
                {d.lai.chiRieng !== 0 && <Dong a="Chi riêng cho xe này" tien={-d.lai.chiRieng} />}
                {d.lai.thuKhac !== 0 && <Dong a="Thu khác" tien={d.lai.thuKhac} />}
                {d.lai.haoHut !== 0 && <Dong a="Hao hụt, bảo hành, giảm nợ" tien={-d.lai.haoHut} />}
                <Dong a="Còn lại" tien={d.lai.conLai} dam mau={d.lai.conLai < 0 ? MAU.do : MAU.xanh} />
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>Chưa trừ lương thợ, tiền nhà, điện nước. Các khoản này trừ chung cả tháng.</Typography.Text>
              </Vung>
            )}
            {!huy && (
              <Vung ten="Đã tự cập nhật">
                <Flex vertical gap={6}>
                  {d.doiLai.kho.length > 0 && <span>Kho trừ {d.doiLai.kho.join(', ')}</span>}
                  {d.doiLai.quy.map((x) => <span key={x.ten}>Quỹ {thuongDau(x.ten)} {x.soTien < 0 ? 'trừ' : 'cộng'} {dinhDangTien(Math.abs(x.soTien))}</span>)}
                  {d.doiLai.no.map((x) => <span key={x.ten}>Công nợ {x.ten} cộng {dinhDangTien(x.soTien)}</span>)}
                  {!d.doiLai.kho.length && !d.doiLai.quy.length && !d.doiLai.no.length && <Typography.Text type="secondary">Đơn này không đổi kho và quỹ</Typography.Text>}
                </Flex>
              </Vung>
            )}
          </>
        } />
      {thu && <ThuTien d={d} dm={dm} dong={() => datQ({}, { replace: true })} />}
      {mo === 'giao' && <GiaoXe d={d} kiem={kiem} nhacKm={bg?.baoGia.nhacKm ?? null} dong={() => datMo(null)} />}
      {mo === 'huy' && (
        <HopHuy duong="/don-ban/huy" id={d.id} ten={`Hủy đơn ${d.so}?`} nut="Hủy đơn" dsLyDo={LY_DO_HUY_DON} dong={() => datMo(null)}>
          <Flex vertical gap={4}>
            <span>Đơn {d.so}, {[d.bienSo, d.khach].filter(Boolean).join(', ')}, {dinhDangTien(d.tong)}. {cauThanhToan(d).cau}.</span>
            {d.doiLai.kho.length > 0 && <span>Kho cộng lại {d.doiLai.kho.join(', ')}.</span>}
            {d.doiLai.quy.map((x) => <span key={x.ten}>Quỹ {thuongDau(x.ten)} trừ {dinhDangTien(x.soTien)}.</span>)}
            {d.doiLai.no.map((x) => <span key={x.ten}>Công nợ {x.ten} giảm {dinhDangTien(x.soTien)}.</span>)}
            <span>Đơn vẫn giữ lại để tra cứu.</span>
          </Flex>
        </HopHuy>
      )}
      {mo === 'huy-thu' && (
        <HopHuy duong="/don-ban/huy-thu" id={d.id} ten={`Hủy lần thu tiền đơn ${d.so}?`} nut="Hủy lần thu tiền" dsLyDo={LY_DO_HUY_THU} dong={() => datMo(null)}>
          <Flex vertical gap={4}>
            {d.phieu.filter((p) => p.trangThai === 'da_ghi' && p.nguonLoai === 'don_ban').map((p) => <span key={p.id}>{p.so}: {p.quy} {p.chieu === 'thu' ? 'giảm' : 'tăng lại'} {dinhDangTien(p.tongPhieu)}. Số phiếu giữ lại, ghi Đã hủy.</span>)}
            <span>Đơn {d.so} trở lại Chưa thu tiền. Hàng đã xuất và doanh thu giữ nguyên.</span>
            {d.phieu.some((p) => p.trangThai === 'da_ghi' && p.nguonLoai === 'phieu') && <span>Phiếu thu nợ ghi sau đó thì hủy riêng ở Sổ thu chi.</span>}
          </Flex>
        </HopHuy>
      )}
      {huyTra && (
        <HopHuy duong="/don-ban/huy-tra-hang" id={huyTra.id} ten={`Hủy phiếu trả hàng ${huyTra.so}?`} nut="Hủy phiếu trả hàng" dong={() => datHuyTra(null)}>
          Kho, quỹ và công nợ trở lại như trước khi khách trả hàng.
        </HopHuy>
      )}
    </Trang>
  );
}

function BaoHanh({ d }: { d: ChiTietDon }) {
  const { homNay } = usePhien();
  const ds = d.dong.filter((x) => x.baoHanhThang > 0);
  if (!ds.length || d.trangThai === 'da_huy') return null;
  return (
    <Vung ten="Bảo hành">
      <Flex vertical gap={6}>
        {ds.map((x) => <span key={x.id}>{x.ten} {x.baoHanhThang} tháng, đến {dinhDangNgay(d.baoHanh.find((b) => b.donBanDongId === x.id)?.denNgay ?? congThangNgay(homNay, x.baoHanhThang))}</span>)}
        {!d.giao && d.xe && <Typography.Text type="secondary">Tính từ ngày giao xe.</Typography.Text>}
      </Flex>
    </Vung>
  );
}

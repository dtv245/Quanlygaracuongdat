import { AI_CHIU_CHENH, CAU_THU, cuoiThang, dauThang, dinhDangDienThoai, dinhDangLuc, dinhDangNgay, dinhDangTien, LOAI_KHACH, thangCua, thuongDau } from '@garapro/core';
import { Button, DatePicker, Flex, Modal, Result, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { hoi } from '../../chung/api.ts';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, BienSo, cotTien, HaiCot, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { HopHuy } from '../quy/form.tsx';
import { daGhiNo, type KhachNo as DuLieu, type KhoanKhach, useKhachNo } from './chung.tsx';
import { HanTra } from './CongNo.tsx';
import { FormDoiHan, FormGiamNo, FormHoSo, FormNhacNo, FormThuNo } from './form.tsx';

type Mo = { k: 'thu' | 'nhac' | 'in' } | { k: 'doi-han' | 'giam' | 'ho-so' | 'thu-don' | 'nhac-don'; khoan: KhoanKhach } | { k: 'huy-giam'; g: DuLieu['giamNo'][number] };

/** Sổ công nợ của một khách: nợ chia theo tuổi, từng đơn, giấy tờ bảo hiểm còn thiếu, lịch sử thu và nhắc. */
export function KhachNo() {
  const { id } = useParams();
  const { homNay } = usePhien();
  const { data: d, error } = useKhachNo(id);
  const { data: dm } = useDanhMuc();
  const [q, datQ] = useSearchParams();
  // Mở từ đơn bán hoặc từ bảng công nợ thì vào thẳng form cần làm.
  const [mo, datMoTrong] = useState<Mo | null>(null);
  const di = useNavigate();
  const gui = useGui();
  if (error) return <Result status="404" title={error.message} extra={<Link to="/cong-no"><Button type="primary">Về Công nợ</Button></Link>} />;
  if (!d || !dm) return null;
  const tuDuong = q.get('mo');
  const dang: Mo | null = mo ?? (d.khoan.length && (tuDuong === 'thu' || tuDuong === 'nhac') ? { k: tuDuong } : null);
  const datMo = (m: Mo | null) => {
    datMoTrong(m);
    if (!m && tuDuong) datQ({}, { replace: true });
  };
  const dong = () => datMo(null);
  const { tatCa, chuaDenHan, duoi30, tren30 } = d.tuoi;
  const ke = (n: { don: string[] }) => n.don.join(', ') || 'Không có';
  const coBh = d.khoan.some((k) => k.hoSo);
  const khoanCham = d.khoan.find((k) => k.so === d.cham?.so);
  const daCoViec = d.viec.some((v) => v.loai === 'bo_sung_ho_so' && v.khoanId === khoanCham?.id);
  const { khach } = d;
  return (
    <Trang duong={[<Link key="c" to="/cong-no">Công nợ</Link>]} ten={khach.ten} phu={[khach.loai === 'cong_ty_bh' ? 'Công ty bảo hiểm' : LOAI_KHACH[khach.loai], dinhDangDienThoai(khach.dienThoai)].filter(Boolean).join(', ')}
      nut={
        <>
          <Button onClick={() => datMo({ k: 'in' })}>In đối chiếu công nợ</Button>
          <NutKhoa khoa={!d.khoan.length && CAU_THU.hetPhaiThu} onClick={() => datMo({ k: 'nhac' })}>Nhắc nợ</NutKhoa>
          <NutKhoa chinh khoa={!d.khoan.length && CAU_THU.hetPhaiThu} onClick={() => datMo({ k: 'thu' })}>Thu tiền</NutKhoa>
        </>
      }>
      <Luoi cot={4}>
        <The ten="Đang nợ" so={dinhDangTien(tatCa.tong)} phu={tatCa.don.length ? `${tatCa.don.length} đơn` : 'Không nợ'} mau={tatCa.tong ? MAU.cam : undefined} />
        <The ten="Chưa đến hạn" so={dinhDangTien(chuaDenHan.tong)} phu={ke(chuaDenHan)} />
        <The ten="Quá hạn dưới 30 ngày" so={dinhDangTien(duoi30.tong)} phu={ke(duoi30)} mau={duoi30.tong ? MAU.do : undefined} />
        <The ten="Quá hạn trên 30 ngày" so={dinhDangTien(tren30.tong)} phu={ke(tren30)} mau={tren30.tong ? MAU.do : undefined} />
      </Luoi>
      <Vung ten="Đơn còn nợ">
        <Bang<KhoanKhach> dataSource={d.khoan} locale={{ emptyText: 'Khách này không nợ khoản nào' }}
          columns={[
            { title: 'Mã đơn', render: (_, k) => (k.donId ? <Link to={`/ban-hang/${k.donId}`}>{k.so}</Link> : k.so) },
            { title: 'Ngày', render: (_, k) => dinhDangNgay(k.ngay) },
            { title: 'Biển số', render: (_, k) => <BienSo so={k.bienSo} /> },
            { title: 'Còn nợ', align: 'right', render: (_, k) => <b style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(k.con)}</b> },
            { title: 'Hạn trả', render: (_, k) => (daGhiNo(k) ? <HanTra han={k.hanTra} homNay={homNay} /> : <span style={{ color: MAU.cam }}>Chưa thu tiền</span>) },
            ...(coBh ? [{ title: 'Hồ sơ bảo hiểm', render: (_: unknown, k: KhoanKhach) => k.hoSo && <Button type="link" style={{ padding: 0, height: 'auto', whiteSpace: 'normal', textAlign: 'left', maxWidth: 260, color: k.hoSo.thieu.length ? MAU.do : MAU.xanh }} onClick={() => datMo({ k: 'ho-so', khoan: k })}>{k.hoSo.thieu.length ? `Thiếu ${k.hoSo.thieu.map(thuongDau).join(', ')}` : `Đã đủ ${k.hoSo.giay.length} giấy tờ`}</Button> }] : []),
            {
              title: '', align: 'right', render: (_, k) => (
                <Flex gap={8} justify="flex-end">
                  {daGhiNo(k) ? (
                    <>
                      <Button size="small" onClick={() => datMo({ k: 'thu-don', khoan: k })}>Thu tiền</Button>
                      {(k.quaHan ?? 0) > 0 && <Button size="small" onClick={() => datMo({ k: 'nhac-don', khoan: k })}>Nhắc nợ</Button>}
                      <Button size="small" onClick={() => datMo({ k: 'doi-han', khoan: k })}>Đổi hạn</Button>
                      <Button size="small" onClick={() => datMo({ k: 'giam', khoan: k })}>Giảm nợ</Button>
                    </>
                  ) : <Button size="small" onClick={() => void di(`/ban-hang/${k.donId}?thu=1`)}>Thu tiền</Button>}
                </Flex>
              ),
            },
          ]} />
        {d.khoan.length > 0 && <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12 }}>{CAU_THU.noTheoDon}</Typography.Text>}
      </Vung>
      <HaiCot rong={360}
        trai={
          <Vung ten="Lịch sử thu và nhắc nợ">
            <Flex vertical gap={6}>
              {d.lichSu.map((l) => <span key={`${l.luc}-${l.cau}`}>{l.ngay && thangCua(l.ngay) !== thangCua(homNay) ? dinhDangNgay(l.ngay) : dinhDangLuc(l.luc)}: {l.cau}</span>)}
              {!d.lichSu.length && <Typography.Text type="secondary">Chưa có gì</Typography.Text>}
            </Flex>
          </Vung>
        }
        phai={
          <>
            {d.cham && (
              <Vung ten="Vì sao chậm trả">
                <Flex vertical gap={12} align="flex-start">
                  <span>{d.cham.cau}</span>
                  {khoanCham && <NutKhoa khoa={daCoViec && 'Đã có việc bổ sung hồ sơ cho đơn này'} onClick={() => void gui('/cong-no/viec-ho-so', { khoanId: khoanCham.id })}>Tạo việc bổ sung hồ sơ</NutKhoa>}
                </Flex>
              </Vung>
            )}
            {d.viec.length > 0 && (
              <Vung ten="Việc cần nhớ">
                <Flex vertical gap={10}>
                  {d.viec.map((v) => (
                    <Flex key={v.id} justify="space-between" gap={12} align="flex-start">
                      <span>{v.noiDung}<Typography.Text type={v.ngay <= homNay ? 'danger' : 'secondary'} style={{ display: 'block', fontSize: 13 }}>Ngày {dinhDangNgay(v.ngay)}</Typography.Text></span>
                      <Button size="small" onClick={() => void gui('/viec-nho/xong', { id: v.id })}>Đã làm</Button>
                    </Flex>
                  ))}
                </Flex>
              </Vung>
            )}
            {d.coc.length > 0 && <Vung ten="Tiền khách gửi trước"><Flex vertical gap={6}>{d.coc.map((c) => <span key={c.khoanId}>{dinhDangTien(c.con)} giữ làm tiền cọc, phiếu {c.so}. Trừ vào đơn sau, hoặc hoàn lại ở màn Bán hàng.</span>)}</Flex></Vung>}
            {d.giamNo.length > 0 && (
              <Vung ten="Đã giảm nợ">
                <Bang<DuLieu['giamNo'][number]> size="small" scroll={{ x: 300 }} dataSource={d.giamNo} rowClassName={(g) => (g.trangThai === 'da_huy' ? 'da-huy' : '')}
                  columns={[
                    { title: 'Đơn', render: (_, g) => <>{g.so}<Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>{AI_CHIU_CHENH[g.aiChiu]}, {thuongDau(g.lyDo)}</Typography.Text></> }, cotTien('Số tiền', (g) => g.soTien),
                    { title: '', align: 'right', render: (_, g) => (g.trangThai === 'da_huy' ? <Tag style={{ margin: 0 }}>Đã hủy</Tag> : <Button size="small" onClick={() => datMo({ k: 'huy-giam', g })}>Hủy</Button>) },
                  ]} />
              </Vung>
            )}
            {d.daTra.length > 0 && <Vung ten="Đã trả đủ"><Flex gap="6px 14px" wrap>{d.daTra.map((k) => (k.donId ? <Link key={k.id} to={`/ban-hang/${k.donId}`}>{k.so}</Link> : <span key={k.id}>{k.so}</span>))}</Flex></Vung>}
          </>
        } />
      {dang?.k === 'thu' && <FormThuNo d={d} dm={dm} dong={dong} />}
      {dang?.k === 'thu-don' && <FormThuNo d={d} dm={dm} dau={dang.khoan} dong={dong} />}
      {dang?.k === 'nhac' && <FormNhacNo d={d} dong={dong} />}
      {dang?.k === 'nhac-don' && <FormNhacNo d={d} dau={dang.khoan} dong={dong} />}
      {dang?.k === 'doi-han' && <FormDoiHan d={d} k={dang.khoan} dong={dong} />}
      {dang?.k === 'giam' && <FormGiamNo d={d} k={dang.khoan} dong={dong} />}
      {dang?.k === 'ho-so' && dang.khoan.hoSo && <FormHoSo hs={dang.khoan.hoSo} giayTo={khach.giayTo} khachId={khach.id} dong={dong} />}
      {dang?.k === 'in' && <HopInDoiChieu id={khach.id} dong={dong} />}
      {dang?.k === 'huy-giam' && <HopHuy duong="/cong-no/huy-giam" id={dang.g.id} ten={`Hủy giảm nợ đơn ${dang.g.so}?`} nut="Hủy giảm nợ" dong={dong}>{dang.g.so} nợ lại {dinhDangTien(dang.g.soTien)}. Quỹ tiền không đổi.</HopHuy>}
    </Trang>
  );
}

function HopInDoiChieu({ id, dong }: { id: number; dong: () => void }) {
  const { homNay } = usePhien();
  const [ky, datKy] = useState({ tu: dauThang(thangCua(homNay)), den: cuoiThang(thangCua(homNay)) });
  return (
    <Modal open width={460} title="In đối chiếu công nợ" onCancel={dong}
      footer={<Flex gap={8} justify="flex-end"><Button onClick={dong}>Hủy</Button><Button type="primary" href={hoi(`/in/doi-chieu-khach/${id}`, ky)} target="_blank" onClick={dong}>Mở bản in</Button></Flex>}>
      <label htmlFor="ky-doi-chieu" style={{ display: 'block', margin: '8px 0 6px' }}>Từ ngày đến ngày</label>
      <DatePicker.RangePicker id="ky-doi-chieu" style={{ width: '100%' }} allowClear={false} format="DD/MM/YYYY" value={[dayjs(ky.tu), dayjs(ky.den)]} onChange={(v) => v?.[0] && v[1] && datKy({ tu: v[0].format('YYYY-MM-DD'), den: v[1].format('YYYY-MM-DD') })} />
    </Modal>
  );
}

import { CACH_TRA_NCC, cong, dinhDangLuc, dinhDangNgay, dinhDangPhanTram, dinhDangSoLuong, dinhDangTien, LY_DO_HUY, thanhTien } from '@garapro/core';
import { Button, Descriptions, Dropdown, Flex, Modal, Result, Steps, Table, Timeline, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Dong, HaiCot, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { XemTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { HanTra } from '../congNo/CongNo.tsx';
import { HopHuy } from '../quy/form.tsx';
import { type ChiTietMua, type DongPhieu, NutKhoa, slDvt, TheGiao, usePhieuMua } from './chung.tsx';
import { FormHuyMua, FormTraHang, FormTraPhieu } from './form.tsx';

type Mo = 'tra-tien' | 'tra-hang' | 'huy' | 'dong' | null;

export function PhieuMua() {
  const { id } = useParams();
  const { homNay } = usePhien();
  const { data: d, error } = usePhieuMua(id);
  const { data: dm } = useDanhMuc();
  const [mo, datMo] = useState<Mo>(null);
  const [huyTra, datHuyTra] = useState<ChiTietMua['traHang'][number] | null>(null);
  const di = useNavigate();
  if (error) return <Result status="404" title={error.message} extra={<Link to="/mua-hang"><Button type="primary">Về danh sách phiếu mua</Button></Link>} />;
  if (!d || !dm) return null;
  const { phieu: p, dong, khoan } = d;
  const [cho, motPhan, daNhap, daHuy] = [p.trangThai === 'cho_giao', p.trangThai === 'nhan_mot_phan', p.trangThai === 'da_nhap', p.trangThai === 'da_huy'];
  const conNo = khoan?.conNo ?? 0;
  const buoc = cho ? 1 : motPhan ? 2 : conNo > 0 ? 3 : 4;
  return (
    <Trang duong={[<Link key="m" to="/mua-hang">Mua hàng</Link>]} ten={`Phiếu mua ${p.so}`} phu={`${d.ncc.ten}, đặt ngày ${dinhDangNgay(p.ngayDat)}`}
      nut={!daHuy && (
        <>
          <NutKhoa khoa={!cho && 'Muốn sửa thì hủy phiếu khi hàng còn nguyên.'} onClick={() => void di(`/mua-hang/${p.id}/sua`)}>Sửa</NutKhoa>
          <NutKhoa nguyHiem khoa={motPhan && 'Đã có hàng vào kho.'} onClick={() => datMo('huy')}>Hủy phiếu</NutKhoa>
          {motPhan && <Button onClick={() => datMo('dong')}>Đóng phiếu</Button>}
          <NutKhoa khoa={cho && 'Hàng chưa vào kho.'} onClick={() => datMo('tra-hang')}>Trả hàng</NutKhoa>
          {cho ? <NutKhoa khoa="Hàng chưa vào kho." onClick={() => undefined}>In phiếu nhập</NutKhoa> : d.lanNhan.length > 1
            ? <Dropdown menu={{ items: d.lanNhan.map((l, i) => ({ key: l.id, label: <a href={`/in/phieu-nhap/${p.id}?lan=${l.id}`} target="_blank" rel="noreferrer">Lần {i + 1}, ngày {dinhDangNgay(l.ngay)}</a> })) }}><Button>In phiếu nhập</Button></Dropdown>
            : <Button href={`/in/phieu-nhap/${p.id}`} target="_blank">In phiếu nhập</Button>}
          <NutKhoa chinh={daNhap && conNo > 0} khoa={cho ? 'Hàng chưa vào kho.' : conNo <= 0 && 'Không còn nợ phiếu này.'} onClick={() => datMo('tra-tien')}>Trả tiền</NutKhoa>
          {(cho || motPhan) && <Button type="primary" onClick={() => void di(`/mua-hang/${p.id}/nhan`)}>{cho ? 'Nhận hàng' : 'Nhận tiếp'}</Button>}
        </>
      )}>
      <Vung>
        {daHuy ? <Typography.Text type="danger">Đã hủy lúc {p.huyLuc && dinhDangLuc(p.huyLuc)}, {p.huyNguoi}. Lý do: {p.huyLyDo}</Typography.Text> : <Steps size="small" current={buoc} items={[{ title: 'Đặt hàng' }, { title: 'Nhận hàng' }, { title: 'Nhập kho' }, { title: 'Trả tiền' }]} />}
      </Vung>
      <HaiCot rong={360}
        trai={
          <>
            <Vung ten="Hàng mua" phai={<TheGiao t={p.trangThai} />}>
              <Bang<DongPhieu> dataSource={dong}
                columns={[
                  { title: 'Mã hàng', render: (_, x) => <Link to={`/kho?the=${x.matHangId}`}>{x.ma}</Link> },
                  { title: 'Tên hàng', render: (_, x) => <>{x.ten}{x.muaCho && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>Mua cho <Link to={`/bao-gia/${x.muaCho.id}`}>{x.muaCho.so}</Link>, {x.muaCho.bienSo}</Typography.Text>}</> },
                  { title: 'Đặt', align: 'right', render: (_, x) => slDvt(x.soLuong, x.dvt) },
                  { title: 'Đã nhận', align: 'right', render: (_, x) => dinhDangSoLuong(x.daNhan) },
                  { title: 'Chờ giao', align: 'right', render: (_, x) => <span style={{ color: x.choGiao > 0 && !daHuy ? MAU.cam : undefined }}>{daHuy ? '' : dinhDangSoLuong(x.choGiao)}{x.choDoi > 0 && !daHuy && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>đổi {dinhDangSoLuong(x.choDoi)}</Typography.Text>}</span> },
                  cotTien('Giá nhập', (x) => x.donGia),
                  { title: 'Giảm', align: 'right', render: (_, x) => (x.giam ? `${dinhDangPhanTram(x.giam)}%` : '') },
                  cotTien('Thành tiền', (x) => x.tienDaNhan + thanhTien(Math.max(0, x.choGiao - x.choDoi), x.donGia, x.giam)),
                ]}
                summary={() => (
                  <>
                    {p.vanChuyen > 0 && <Table.Summary.Row><Table.Summary.Cell index={0} colSpan={7}>Vận chuyển</Table.Summary.Cell><Table.Summary.Cell index={7} align="right">{dinhDangTien(p.vanChuyen)}</Table.Summary.Cell></Table.Summary.Row>}
                    <Table.Summary.Row><Table.Summary.Cell index={0} colSpan={7}><b>Tổng phiếu mua</b></Table.Summary.Cell><Table.Summary.Cell index={7} align="right"><b style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(d.tong)}</b></Table.Summary.Cell></Table.Summary.Row>
                  </>
                )} />
            </Vung>
            {d.lanNhan.length > 0 && (
              <Vung ten="Các lần nhận hàng">
                <Flex vertical gap={12}>
                  {d.lanNhan.map((l, i) => (
                    <Flex key={l.id} vertical gap={2}>
                      <b>Lần {i + 1}, ngày {dinhDangNgay(l.ngay)}{l.nguoiNhan ? `, ${l.nguoiNhan} đếm hàng` : ''}{l.nguoiGiao ? `, ${l.nguoiGiao} giao` : ''}</b>
                      {l.dong.map((x) => {
                        const g = dong.find((y) => y.id === x.phieuMuaDongId);
                        return <span key={x.id}>{g?.ten}: vào kho {slDvt(x.vaoKho, g?.dvt ?? '')}{x.loi > 0 && <span style={{ color: MAU.cam }}>, lỗi {dinhDangSoLuong(x.loi)} ({x.loiGi}), {l.xuLyLoi === 'tra' ? 'đã trả lại' : 'chờ đổi'}</span>}{x.hangDoi > 0 && `, trong đó ${dinhDangSoLuong(x.hangDoi)} là hàng đổi, không tính tiền`}</span>;
                      })}
                    </Flex>
                  ))}
                </Flex>
              </Vung>
            )}
            {d.traHang.length > 0 && (
              <Vung ten="Hàng đã trả nhà cung cấp">
                <Bang<ChiTietMua['traHang'][number]> dataSource={d.traHang} rowClassName={(t) => (t.trangThai === 'da_huy' ? 'da-huy' : '')}
                  columns={[
                    { title: 'Phiếu', dataIndex: 'so' }, { title: 'Ngày', render: (_, t) => dinhDangNgay(t.ngay) }, { title: 'Hàng', render: (_, t) => `${t.ten}, ${slDvt(t.soLuong, t.dvt)}` }, { title: 'Lý do', dataIndex: 'lyDo' },
                    { title: 'Cách xử lý', render: (_, t) => `${CACH_TRA_NCC[t.cachXuLy]}${t.quy ? ` vào ${t.quy}` : ''}` }, cotTien('Số tiền', (t) => (t.cachXuLy === 'doi' ? null : t.soTien)),
                    { title: '', align: 'right', render: (_, t) => t.trangThai === 'da_ghi' && !daHuy && <Button size="small" onClick={() => datHuyTra(t)}>Hủy</Button> },
                  ]} />
              </Vung>
            )}
            <Vung ten="Nhật ký">
              <Timeline items={d.nhatKy.map((n) => ({ key: n.id, children: <Flex vertical><span><b>{n.viec}</b>, {n.nguoi}, {dinhDangLuc(n.luc)}</span>{n.truocSau && <Typography.Text type="secondary">{n.truocSau}</Typography.Text>}{n.lyDo && <Typography.Text type="secondary">Lý do: {n.lyDo}</Typography.Text>}</Flex> }))} />
            </Vung>
          </>
        }
        phai={
          <>
            <Vung ten="Thanh toán">
              <Dong a="Tổng phiếu mua" tien={d.tong} />
              {d.lanTra.map((l) => <Dong key={l.id} a={`${l.ctSo.startsWith('MH') ? (l.quy[0]?.phieu ?? 'Tiền trả trước') : l.ctSo}, ${dinhDangNgay(l.ngay)}, ${l.quy[0]?.ten ?? 'trả trước'}`} tien={-l.soTien} />)}
              {d.traHang.filter((t) => t.trangThai === 'da_ghi' && t.cachXuLy === 'tru_no').map((t) => <Dong key={t.id} a={`${t.so}, trả hàng trừ nợ`} tien={-t.soTien} />)}
              {khoan && !daHuy ? <Dong a="Còn nợ" tien={conNo} dam mau={conNo ? MAU.do : MAU.xanh} /> : !daHuy && <Typography.Text type="secondary">Hàng chưa về nên chưa tính vào nợ.</Typography.Text>}
              {conNo > 0 && <Dong a="Hạn trả" b={<HanTra han={khoan?.hanTra ?? null} homNay={homNay} />} />}
            </Vung>
            <Vung ten="Thông tin phiếu">
              <Descriptions column={1} size="small" items={[
                { key: 'ncc', label: 'Nhà cung cấp', children: <Link to={`/nha-cung-cap/${d.ncc.id}`}>{d.ncc.ten}</Link> },
                { key: 'hen', label: 'Hẹn giao', children: dinhDangNgay(p.henGiao) },
                { key: 'hd', label: 'Hóa đơn', children: p.soHoaDon ? `${[p.kyHieu, p.soHoaDon].filter(Boolean).join(', số ')}, ngày ${p.ngayHoaDon && dinhDangNgay(p.ngayHoaDon)}` : 'Chưa có' },
                { key: 'dat', label: 'Người đặt', children: d.nguoiDat ?? 'Chưa ghi' },
                { key: 'lap', label: 'Người lập phiếu', children: d.nguoiLap },
                ...(p.ghiChu ? [{ key: 'gc', label: 'Ghi chú', children: p.ghiChu }] : []),
              ]} />
            </Vung>
            <Vung ten="Ảnh hóa đơn, phiếu giao hàng">
              {d.tep.length ? <Flex gap={8} wrap>{d.tep.map((t) => <XemTep key={t.id} tep={t} />)}</Flex> : <Typography.Text type="secondary">Chưa có ảnh</Typography.Text>}
            </Vung>
          </>
        } />
      {mo === 'tra-tien' && <FormTraPhieu dm={dm} d={d} dong={() => datMo(null)} />}
      {mo === 'tra-hang' && <FormTraHang dm={dm} d={d} dong={() => datMo(null)} />}
      {mo === 'huy' && <FormHuyMua dm={dm} d={d} dong={() => datMo(null)} />}
      {mo === 'dong' && <HopDong d={d} dong={() => datMo(null)} />}
      {huyTra && (
        <HopHuy duong="/mua-hang/huy-tra-hang" id={huyTra.id} ten={`Hủy phiếu trả hàng ${huyTra.so}?`} nut="Hủy phiếu trả hàng" dsLyDo={LY_DO_HUY} dong={() => datHuyTra(null)}>
          Kho cộng lại {slDvt(huyTra.soLuong, huyTra.dvt)} {huyTra.ten}. {huyTra.cachXuLy === 'tru_no' ? `Nợ ${d.ncc.ten} tăng lại ${dinhDangTien(huyTra.soTien)}.` : huyTra.cachXuLy === 'nhan_tien' ? `${huyTra.quy} trừ lại ${dinhDangTien(huyTra.soTien)}.` : 'Công nợ không đổi.'}
        </HopHuy>
      )}
    </Trang>
  );
}

function HopDong({ d, dong }: { d: ChiTietMua; dong: () => void }) {
  const gui = useGui();
  const [dang, datDang] = useState(false);
  const cho = d.dong.filter((x) => x.choGiao > 0);
  const lam = async () => {
    datDang(true);
    await gui('/mua-hang/dong', { id: d.phieu.id }).finally(() => datDang(false));
    dong();
  };
  return (
    <Modal open width={480} title={`Đóng phiếu ${d.phieu.so}?`} onCancel={dong} mask={{ closable: false }} cancelText="Quay lại" okText="Đóng phiếu" confirmLoading={dang} onOk={() => void lam()}>
      <Typography.Text>Không chờ giao nữa: {cho.map((x) => `${slDvt(x.choGiao, x.dvt)} ${x.ten}`).join(', ')}. Tổng phiếu giảm {dinhDangTien(cong(cho, (x) => thanhTien(x.choGiao, x.donGia, x.giam)))}. Hàng đã nhận và tiền nợ giữ nguyên.</Typography.Text>
    </Modal>
  );
}

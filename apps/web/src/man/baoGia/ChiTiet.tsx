import { dinhDangDienThoai, dinhDangLuc, dinhDangNgay, dinhDangNgayGio, dinhDangPhanTram, dinhDangSo, dinhDangSoLuong, dinhDangTien, LOAI_KHACH, LY_DO_HUY_BG, TEN_AI_TRA, TEN_LOAI_DONG, tienDongBan, TRANG_THAI_VIEC, VI_SAO_KHOA } from '@garapro/core';
import { Alert, Button, Descriptions, Flex, Result, Steps, Timeline, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, BienSo, cotTien, Dong, HaiCot, MAU, Vung } from '../../chung/hienThi.tsx';
import { XemTep } from '../../chung/TaiTep.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { HopHuy } from '../quy/form.tsx';
import { type BanBg, banChinh, banCho, type ChiTietBg, type DongBg, dongDuyet, type NhatKyDong, TheBg, useBaoGia } from './chung.tsx';
import { HopDoiHang, HopDongY, HopHoanCoc, HopNhanCoc, HopTuChoi, NganGui } from './hopKhach.tsx';

type Mo = { k: 'gui' | 'dong-y' | 'tu-choi'; ban: BanBg } | { k: 'coc' | 'hoan-coc' | 'doi-hang' | 'huy' } | null;

export const NhatKyXem = ({ ds }: { ds: NhatKyDong[] }) => (
  <Timeline items={ds.map((n) => ({ key: n.id, children: <Flex vertical><span><b>{n.viec}</b>, {n.nguoi}, {dinhDangLuc(n.luc)}</span>{n.truocSau && <Typography.Text type="secondary">{n.truocSau}</Typography.Text>}{n.lyDo && <Typography.Text type="secondary">Lý do: {n.lyDo}</Typography.Text>}</Flex> }))} />
);

const conKho = (d: DongBg) => {
  if (!d.hang) return null;
  const con = d.hang.dungDuoc;
  return <span style={{ color: con <= 0 ? MAU.do : con < d.soLuong ? MAU.cam : MAU.xanh, whiteSpace: 'nowrap' }}>{con <= 0 ? 'Hết hàng' : `Còn ${dinhDangSoLuong(con)}`}{d.hang.giuXeKhac > 0 && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>xe khác giữ {dinhDangSoLuong(d.hang.giuXeKhac)}</Typography.Text>}</span>;
};

function BangDong({ ds, baoHiem }: { ds: DongBg[]; baoHiem: boolean }) {
  return (
    <Bang<DongBg> dataSource={ds} rowClassName={(d) => (d.dongY === false ? 'da-huy' : '')}
      columns={[
        { title: 'Loại', render: (_, d) => TEN_LOAI_DONG[d.loai] },
        { title: 'Hạng mục', render: (_, d) => <Flex vertical><span>{d.ten}{d.ma && <Typography.Text type="secondary"> {d.ma}</Typography.Text>}</span>{d.dongY === false && <Typography.Text type="secondary" style={{ fontSize: 13 }}>Khách không làm: {d.lyDoBo}</Typography.Text>}{d.ghiChuTho && <Typography.Text type="secondary" style={{ fontSize: 13 }}>Dặn thợ: {d.ghiChuTho}</Typography.Text>}</Flex> },
        { title: 'SL', align: 'right', render: (_, d) => dinhDangSoLuong(d.soLuong) },
        { title: 'Đơn giá', align: 'right', render: (_, d) => <span>{dinhDangSo(d.donGia)}{d.giam > 0 && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>giảm {dinhDangPhanTram(d.giam)}%</Typography.Text>}</span> },
        { title: 'Thành tiền', align: 'right', render: (_, d) => dinhDangSo(tienDongBan(d)) },
        ...(baoHiem ? [{ title: 'Ai trả', render: (_: unknown, d: DongBg) => TEN_AI_TRA[d.aiTra] }] : []),
        { title: 'Kho', render: (_, d) => conKho(d) },
      ]} />
  );
}

export function BaoGiaChiTiet() {
  const { id } = useParams();
  const { data: d, error } = useBaoGia(id);
  const { data: dm } = useDanhMuc();
  const [mo, datMo] = useState<Mo>(null);
  const di = useNavigate();
  if (error) return <Result status="404" title={error.message} extra={<Link to="/bao-gia"><Button type="primary">Về danh sách báo giá</Button></Link>} />;
  if (!d || !dm) return null;
  const t = d.trangThai;
  const chinh = banChinh(d);
  const ps = banCho(d);
  const conCoc = d.cacCoc.filter((c) => c.con > 0);
  const dong = () => datMo(null);
  const laBh = d.loaiKhach === 'bao_hiem';
  const xongViec = d.viec.every((v) => v.trangThai === 'da_xong');
  const khoaTao = t === 'nhap' || t === 'cho_duyet' || t === 'tu_choi' ? VI_SAO_KHOA.chuaDuyet : ps ? 'Khách chưa trả lời phần phát sinh.' : !xongViec ? VI_SAO_KHOA.chuaXong : d.hangThieu.length ? VI_SAO_KHOA.thieuHang : false;
  const mua = () => void di(`/mua-hang/tao?bao-gia=${d.id}`);
  const buoc = d.donBan ? (t === 'da_xong' ? 4 : 3) : t === 'nhap' ? 0 : t === 'cho_duyet' || t === 'tu_choi' ? 1 : t === 'cho_thu' ? 3 : 2;
  const daDuyet = !['nhap', 'cho_duyet', 'tu_choi', 'da_huy'].includes(t);
  const coDon = d.donBan;
  return (
    <Trang duong={[<Link key="b" to="/bao-gia">Báo giá</Link>]} ten={`Báo giá ${d.so}`} phu={`Lập ngày ${dinhDangNgay(d.ngay)} bởi ${d.nguoiLap}${chinh.ban > 1 ? `, bản ${chinh.ban}` : ''}`}
      nut={
        <>
          <Button href={`/in/bao-gia/${d.id}?ban=${chinh.id}`} target="_blank">In phiếu</Button>
          {t === 'nhap' && (
            <>
              {!coDon && <Button danger onClick={() => datMo({ k: 'huy' })}>Xóa</Button>}
              <Button onClick={() => void di(`/bao-gia/${d.id}/sua`)}>Sửa</Button>
              <NutKhoa khoa={VI_SAO_KHOA.khachDongY} onClick={() => undefined}>Khách đồng ý</NutKhoa>
              <Button type="primary" onClick={() => datMo({ k: 'gui', ban: chinh })}>Lưu và gửi khách</Button>
            </>
          )}
          {t === 'cho_duyet' && (
            <>
              <Button danger onClick={() => datMo({ k: 'huy' })}>Hủy báo giá</Button>
              <Button onClick={() => void di(`/bao-gia/${d.id}/ban-moi`)}>Sửa thành bản mới</Button>
              <Button onClick={() => datMo({ k: 'gui', ban: chinh })}>Gửi lại</Button>
              <Button onClick={() => datMo({ k: 'tu-choi', ban: chinh })}>Khách từ chối</Button>
              <NutKhoa khoa={VI_SAO_KHOA.chuaDuyet} onClick={() => undefined}>Tạo đơn bán</NutKhoa>
              <NutKhoa chinh khoa={d.hetHan && `Báo giá đã hết hiệu lực ngày ${dinhDangNgay(d.hieuLuc)}. Xem lại giá rồi sửa thành bản mới.`} onClick={() => datMo({ k: 'dong-y', ban: chinh })}>Khách đồng ý</NutKhoa>
            </>
          )}
          {t === 'tu_choi' && (
            <>
              <Button danger onClick={() => datMo({ k: 'huy' })}>Hủy báo giá</Button>
              <Button type="primary" onClick={() => void di(`/bao-gia/${d.id}/ban-moi`)}>Sửa thành bản mới</Button>
            </>
          )}
          {daDuyet && !coDon && (
            <>
              <Button danger onClick={() => datMo({ k: 'huy' })}>Hủy báo giá</Button>
              <NutKhoa khoa={VI_SAO_KHOA.daChotGia} onClick={() => undefined}>Sửa giá</NutKhoa>
              {conCoc.length > 0 && <Button onClick={() => datMo({ k: 'hoan-coc' })}>Hoàn cọc</Button>}
              <Button onClick={() => datMo({ k: 'coc' })}>Nhận cọc</Button>
              {d.hangThieu.length > 0 && <Button onClick={() => datMo({ k: 'doi-hang' })}>Đổi hàng khác</Button>}
              <NutKhoa khoa={ps && 'Khách chưa trả lời phần phát sinh trước.'} onClick={() => void di(`/bao-gia/${d.id}/phat-sinh`)}>Báo phát sinh</NutKhoa>
              <Button onClick={() => void di(`/phan-cong?xe=${d.bienSo}`)}>{t === 'dang_lam' ? 'Xem tiến độ' : 'Giao thợ'}</Button>
              {d.hangThieu.length > 0 && <Button type={xongViec ? 'primary' : 'default'} onClick={mua}>Tạo phiếu mua</Button>}
              <NutKhoa chinh={!khoaTao} khoa={khoaTao} onClick={() => void di(`/ban-hang/tu-bao-gia/${d.id}`)}>Tạo đơn bán</NutKhoa>
            </>
          )}
          {t === 'da_huy' && conCoc.length > 0 && <Button onClick={() => datMo({ k: 'hoan-coc' })}>Hoàn cọc</Button>}
          {(t === 'da_huy' || t === 'tu_choi') && <Button onClick={() => void di(`/bao-gia/lap?tu=${d.id}`)}>Sao chép thành phiếu mới</Button>}
          {coDon && <Button type="primary" onClick={() => void di(`/ban-hang/${coDon.id}`)}>Mở đơn bán {coDon.so}</Button>}
        </>
      }>
      <Vung>
        {t === 'da_huy' ? <Typography.Text type="danger">Đã hủy lúc {d.baoGia.huyLuc && dinhDangLuc(d.baoGia.huyLuc)}, {d.baoGia.huyNguoi}. Lý do: {d.baoGia.huyLyDo}</Typography.Text>
          : t === 'tu_choi' ? <Typography.Text type="danger">Khách từ chối. Lý do: {d.baoGia.lyDoTuChoi}</Typography.Text>
            : <Steps size="small" current={buoc} items={[{ title: 'Lập báo giá' }, { title: 'Chờ khách duyệt' }, { title: 'Đang làm' }, { title: 'Thu tiền' }, { title: 'Giao xe' }]} />}
      </Vung>
      {ps && <TheChoPhatSinh ban={ps} gui={() => datMo({ k: 'gui', ban: ps })} dongY={() => datMo({ k: 'dong-y', ban: ps })} tuChoi={() => datMo({ k: 'tu-choi', ban: ps })} />}
      {d.hangThieu.length > 0 && daDuyet && !coDon && <Alert type="warning" showIcon title={`Còn thiếu ${d.hangThieu.map((h) => `${dinhDangSoLuong(h.thieu)} ${h.dvt.toLowerCase()} ${h.ten}`).join(', ')}`} />}
      <HaiCot rong={360}
        trai={
          <>
            <Vung ten="Hạng mục báo giá" phai={<TheBg t={t} />}>
              <BangDong ds={chinh.dong} baoHiem={laBh} />
              <div style={{ maxWidth: 360, marginLeft: 'auto', marginTop: 12 }}>
                {chinh.dong.some((x) => x.dongY === false) && <Dong a="Khách đồng ý" b={`${chinh.dong.filter((x) => x.dongY).length} trên ${chinh.dong.length} hạng mục`} />}
                <Dong a="Cộng tiền hàng" tien={d.tien.tienHang} />
                <Dong a={`Chiết khấu ${dinhDangPhanTram(chinh.chietKhau)}%`} tien={-d.tien.chietKhau} />
                <Dong a={d.cacBan.some((b) => b.loai === 'phat_sinh' && b.trangThai === 'da_duyet') ? 'Tổng cả phát sinh' : 'Tổng báo giá'} tien={d.tien.tong} dam mau={MAU.lam} />
                {d.tien.chia && <><Dong a="Bảo hiểm trả" tien={d.tien.chia.baoHiem} /><Dong a="Khách trả" tien={d.tien.chia.khach} /></>}
              </div>
            </Vung>
            {d.cacBan.filter((b) => b.loai === 'phat_sinh' && b !== ps).map((b) => (
              <Vung key={b.id} ten={`Phát sinh lần ${b.ban}, ${b.trangThai === 'da_duyet' ? 'khách đồng ý' : 'khách từ chối'}`}>
                <Typography.Paragraph>{b.moTa}</Typography.Paragraph>
                <BangDong ds={b.dong} baoHiem={laBh} />
                <Dong a="Phát sinh" tien={b.tien.tong} dam />
              </Vung>
            ))}
            {d.cacBan.some((b) => b.trangThai === 'thay_the') && <CacBanCu d={d} />}
            {d.viec.length > 0 && (
              <Vung ten="Việc của thợ" phai={<Link to={`/phan-cong?xe=${d.bienSo}`}>Mở phân công</Link>}>
                <Bang<ChiTietBg['viec'][number]> dataSource={d.viec} columns={[
                  { title: 'Việc', dataIndex: 'viec' }, { title: 'Thợ làm', render: (_, v) => v.tho ?? <span style={{ color: MAU.cam }}>Chưa giao</span> },
                  { title: 'Hẹn xong', render: (_, v) => v.henXong && dinhDangNgayGio(v.henXong) }, { title: 'Kết quả', render: (_, v) => <span style={{ color: v.trangThai === 'da_xong' ? MAU.xanh : undefined }}>{TRANG_THAI_VIEC[v.trangThai]}</span> },
                ]} />
              </Vung>
            )}
            <Vung ten="Ảnh hư hỏng">
              {d.tep.hong.length ? <Flex gap={8} wrap>{d.tep.hong.map((x) => <XemTep key={x.id} tep={x} rong={110} />)}</Flex> : <Typography.Text type="secondary">Chưa có ảnh</Typography.Text>}
            </Vung>
          </>
        }
        phai={
          <>
            <Vung ten="Khách và xe" phai={<Link to={`/khach-xe/xe/${d.xeId}`}>Mở hồ sơ xe</Link>}>
              <Flex vertical gap={8}>
                <Flex gap={10} align="center"><BienSo so={d.bienSo} /><span>{d.dongXe}{d.namSx ? ` ${d.namSx}` : ''}</span></Flex>
                {d.hoSo && <span>{d.hoSo.congTy}</span>}
                <span>Chủ xe: {d.khach}, {dinhDangDienThoai(d.dienThoai)}</span>
                {d.hoSo && <span>Mức khách tự trả theo hợp đồng: {dinhDangTien(d.hoSo.mucTuTra)}</span>}
              </Flex>
              <Descriptions column={1} size="small" style={{ marginTop: 12 }} items={[
                { key: 'loai', label: 'Loại khách', children: LOAI_KHACH[d.loaiKhach] },
                ...(d.hoSo ? [{ key: 'hs', label: 'Số hồ sơ', children: d.hoSo.soHoSo }, { key: 'gd', label: 'Giám định viên', children: d.hoSo.giamDinh ? `${d.hoSo.giamDinh}, ${dinhDangDienThoai(d.hoSo.dienThoaiGiamDinh)}` : 'Chưa ghi' }] : []),
                { key: 'km', label: 'Số km', children: `${dinhDangSo(d.baoGia.soKm)} km` },
                { key: 'tn', label: 'Phiếu tiếp nhận', children: d.tiepNhan?.so ?? 'Khách chỉ hỏi giá' },
                { key: 'hl', label: 'Có hiệu lực đến', children: <span style={{ color: d.hetHan ? MAU.do : undefined }}>{dinhDangNgay(d.hieuLuc)}</span> },
                { key: 'hen', label: 'Hẹn xong', children: dinhDangNgayGio(d.henXong) },
                ...(d.baoGia.nhacKm ? [{ key: 'nhac', label: 'Nhắc bảo dưỡng', children: `Khi xe đi đến ${dinhDangSo(d.baoGia.nhacKm)} km` }] : []),
                ...(d.baoGia.ghiChuNoiBo ? [{ key: 'gc', label: 'Ghi chú nội bộ', children: d.baoGia.ghiChuNoiBo }] : []),
                ...(chinh.ghiChuKhach ? [{ key: 'gk', label: 'Ghi chú cho khách', children: chinh.ghiChuKhach }] : []),
              ]} />
            </Vung>
            {d.cacCoc.length > 0 && (
              <Vung ten="Tiền đặt cọc">
                {d.cacCoc.map((c) => <Dong key={c.id} a={<><a href={`/in/phieu/${c.phieuId}`} target="_blank" rel="noreferrer">{c.so}</a>, {dinhDangNgay(c.ngay)}{c.con < c.soTien ? `, còn ${dinhDangTien(c.con)}` : ''}</>} tien={c.soTien} />)}
              </Vung>
            )}
            {(d.tep.dongY.length > 0 || chinh.nguoiDongY) && (
              <Vung ten="Khách đã trả lời">
                {chinh.nguoiDongY && <Typography.Paragraph>{chinh.nguoiDongY} đồng ý lúc {chinh.traLoiLuc && dinhDangLuc(chinh.traLoiLuc)}</Typography.Paragraph>}
                <Flex gap={8} wrap>{d.tep.dongY.map((x) => <XemTep key={x.id} tep={x} />)}</Flex>
              </Vung>
            )}
            {d.tep.baoLanh.length > 0 && <Vung ten="Giấy bảo lãnh"><Flex gap={8} wrap>{d.tep.baoLanh.map((x) => <XemTep key={x.id} tep={x} />)}</Flex></Vung>}
            <Vung ten="Lịch sử"><NhatKyXem ds={d.nhatKy} /></Vung>
          </>
        } />
      {mo?.k === 'gui' && <NganGui d={d} ban={mo.ban} dong={dong} />}
      {mo?.k === 'dong-y' && <HopDongY d={d} dm={dm} ban={mo.ban} dong={dong} />}
      {mo?.k === 'tu-choi' && <HopTuChoi d={d} ban={mo.ban} dong={dong} />}
      {mo?.k === 'coc' && <HopNhanCoc d={d} dm={dm} dong={dong} />}
      {mo?.k === 'hoan-coc' && <HopHoanCoc coc={d.cacCoc} ten={d.khach} dm={dm} dong={dong} />}
      {mo?.k === 'doi-hang' && <HopDoiHang d={d} dm={dm} dong={dong} />}
      {mo?.k === 'huy' && (
        <HopHuy duong="/bao-gia/huy" id={d.id} ten={t === 'nhap' ? `Xóa báo giá ${d.so}?` : `Hủy báo giá ${d.so}?`} nut={t === 'nhap' ? 'Xóa báo giá' : 'Hủy báo giá'} dsLyDo={LY_DO_HUY_BG} dong={dong}>
          Báo giá {d.so}, xe {d.bienSo}, {dinhDangTien(d.tong)} chuyển sang Đã hủy, vẫn giữ lại để tra cứu.{dongDuyet(d).some((x) => x.matHangId) && ' Phụ tùng đang giữ cho xe này được bỏ giữ.'}{conCoc.length > 0 && ` Khách còn ${dinhDangTien(conCoc.reduce((s, c) => s + c.con, 0))} tiền cọc, nhớ bấm Hoàn cọc.`}
        </HopHuy>
      )}
    </Trang>
  );
}

function TheChoPhatSinh({ ban, gui, dongY, tuChoi }: { ban: BanBg; gui: () => void; dongY: () => void; tuChoi: () => void }) {
  const daGui = ban.trangThai === 'cho_duyet';
  return (
    <Vung ten={`Phát sinh lần ${ban.ban}, ${daGui ? 'chờ khách trả lời' : 'chưa gửi khách'}`}
      phai={
        <Flex gap={8} wrap>
          <Button type={daGui ? 'default' : 'primary'} onClick={gui}>{daGui ? 'Gửi lại' : 'Gửi khách duyệt'}</Button>
          {daGui && <Button onClick={tuChoi}>Khách từ chối</Button>}
          {daGui && <Button type="primary" onClick={dongY}>Khách đồng ý phát sinh</Button>}
        </Flex>
      }>
      <Typography.Paragraph>{ban.moTa} {ban.nguoiPhatHien && <Typography.Text type="secondary">{ban.nguoiPhatHien} phát hiện.</Typography.Text>}</Typography.Paragraph>
      <BangDong ds={ban.dong} baoHiem={false} />
      {ban.tep.length > 0 && <Flex gap={8} wrap style={{ marginTop: 12 }}>{ban.tep.map((x) => <XemTep key={x.id} tep={x} rong={96} />)}</Flex>}
      <Dong a="Phát sinh" tien={ban.tien.tong} dam />
      <Typography.Text type="secondary">Khách chưa đồng ý thì chưa giao việc và chưa xuất hàng.</Typography.Text>
    </Vung>
  );
}

const CacBanCu = ({ d }: { d: ChiTietBg }) => (
  <Vung ten="Các bản đã gửi">
    <Bang<BanBg> dataSource={d.cacBan.filter((b) => b.loai === 'chinh')} columns={[
      { title: 'Bản', render: (_, b) => `Bản ${b.ban}` }, { title: 'Lập lúc', render: (_, b) => dinhDangLuc(b.luc) }, { title: 'Gửi lúc', render: (_, b) => (b.guiLuc ? dinhDangLuc(b.guiLuc) : 'Chưa gửi') },
      { title: 'Lý do sửa', render: (_, b) => (b.ban > 1 ? b.lyDo : '') }, cotTien('Tổng', (b) => b.tien.tong),
      { title: '', align: 'right', render: (_, b) => <a href={`/in/bao-gia/${d.id}?ban=${b.id}`} target="_blank" rel="noreferrer">Xem</a> },
    ]} />
  </Vung>
);

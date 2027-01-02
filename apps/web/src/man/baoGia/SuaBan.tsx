import { dinhDangNgay, dinhDangSo, dinhDangTien, ganGiamTien, LY_DO_SUA_BG, ngayCua, type QtBanMoi, taoQtBanMoi, tongBan } from '@garapro/core';
import { Alert, App, Button, Flex, Result, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { type DanhMuc, tuDs, useDanhMuc } from '../../chung/danhMuc.ts';
import { Cau, Dong, HaiCot, MAU, Vung } from '../../chung/hienThi.tsx';
import { RoiTrang } from '../../chung/roiTrang.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { BangHangMuc, banChinh, boDongTrong, boTrongTruoc, canhBaoGiaBan, cauDongSai, type ChiTietBg, type DongForm, dongCu, dongSai, dongTinh, loiGia, OGiamTien, tienDong, useBaoGia, useGiaTruoc, vietTienDong } from './chung.tsx';
import { NganGui } from './hopKhach.tsx';
import { HopChonPhuTung, HopThemCong } from './hopThem.tsx';

/** Sửa báo giá đã gửi: giữ bản cũ để đối chiếu, tạo bản mới rồi gửi lại. */
export function SuaBan() {
  const { id } = useParams();
  const { data: d, error } = useBaoGia(id);
  const { data: dm } = useDanhMuc();
  const [gui, datGui] = useState(false);
  const di = useNavigate();
  if (error) return <Result status="404" title={error.message} />;
  if (!d || !dm) return null;
  // Lưu xong thì báo giá đổi sang bản mới, mở ngay khung gửi lại cho khách.
  if (gui) return <NganGui d={d} ban={banChinh(d)} dong={() => void di(`/bao-gia/${d.id}`, { replace: true })} />;
  if (!['cho_duyet', 'tu_choi'].includes(d.trangThai)) return <Result status="info" title={d.trangThai === 'nhap' ? 'Báo giá này chưa gửi, sửa thẳng được.' : 'Khách đã duyệt thì không sửa giá, chỉ báo phát sinh.'} extra={<Link to={`/bao-gia/${d.id}`}><Button type="primary">Mở báo giá {d.so}</Button></Link>} />;
  return <Form key={banChinh(d).id} d={d} dm={dm} xong={() => datGui(true)} />;
}

function Form({ d, dm, xong }: { d: ChiTietBg; dm: DanhMuc; xong: () => void }) {
  const di = useNavigate();
  const { notification } = App.useApp();
  const gia = useGiaTruoc();
  const cu = banChinh(d);
  const moi = cu.ban + 1;
  const [mo, datMo] = useState<'cong' | 'phu-tung' | null>(null);
  const [roi, datRoi] = useState(false);
  const schema = useMemo(() => boTrongTruoc(taoQtBanMoi(dm.donVi)), [dm.donVi]);
  const f = useBieuMau<typeof QtBanMoi, { id: number; ban: number; tong: number }>({
    schema,
    dau: { id: d.id, dong: cu.dong.map(dongCu) as never, chietKhau: cu.chietKhau, giamTien: cu.tien.giamTien, lyDo: null as never, ghiChuKhach: cu.ghiChuKhach ?? '' },
    duong: '/bao-gia/ban-moi',
    hoiMayChu: true,
    doi: (gt) => ({ ...gt, dong: boDongTrong(gt.dong as DongForm[]) }),
    kiemThem: (gt) => loiGia(dm, gia, boDongTrong(gt.dong as DongForm[])),
    canhBaoThem: (gt) => canhBaoGiaBan(dm, gia, gt.dong as DongForm[], gt.chietKhau ?? 0, gt.giamTien ?? 0),
    xong: (kq) => {
      notification.success({ title: `Đã lưu bản ${kq.ban}, tổng ${dinhDangTien(kq.tong)}`, description: `Bản ${kq.ban - 1} vẫn được giữ để đối chiếu.` });
      datRoi(true);
      setTimeout(xong);
    },
  });
  const dong = f.gt.dong as DongForm[];
  const laBh = d.loaiKhach === 'bao_hiem';
  const them = (ds: DongForm[]) => f.dat({ dong: [...boDongTrong(dong), ...ds.map((x) => ({ ...x, aiTra: laBh ? null : 'khach' }))] as never });
  const tong = tongBan(ganGiamTien(dongTinh(dong), f.gt.chietKhau ?? 0, f.gt.giamTien ?? 0), f.gt.chietKhau ?? 0).tong;
  const lech = tong - cu.tien.tong;
  const sai = dongSai(f, dong);
  const thayDoi = [
    ...dong.map((x, i) => {
      const goc = cu.dong.find((c) => c.id === x.gocId);
      const [a, b] = [goc ? tienDong(dongCu(goc)) : 0, tienDong(x)];
      return { khoa: `m${i}`, ten: x.ten || `Dòng ${i + 1}`, cu: goc ? vietTienDong(goc, a) : '', moi: vietTienDong(x, b), doi: !goc ? 'Thêm mới' : a === b ? 'Giữ nguyên' : `${b < a ? 'Giảm' : 'Tăng'} ${dinhDangSo(Math.abs(b - a))}` };
    }),
    ...cu.dong.filter((c) => !dong.some((x) => x.gocId === c.id)).map((c) => ({ khoa: `c${c.id}`, ten: c.ten, cu: vietTienDong(c, tienDong(dongCu(c))), moi: '', doi: 'Bỏ' })),
  ];
  return (
    <Trang duong={[<Link key="b" to="/bao-gia">Báo giá</Link>, <Link key="c" to={`/bao-gia/${d.id}`}>{d.so}</Link>]} ten={`Sửa báo giá ${d.so}, bản ${moi}`} phu={`${d.khach}, ${d.dongXe}, ${d.bienSo}. Bản ${cu.ban} đã gửi ngày ${cu.guiLuc ? dinhDangNgay(ngayCua(cu.guiLuc)) : dinhDangNgay(d.ngay)}`}
      nut={<><Button onClick={() => void di(`/bao-gia/${d.id}`)}>Bỏ bản {moi}</Button><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Lưu bản {moi} và gửi lại</Button></>}>
      <KhungLoi f={f} />
      <Alert type="info" showIcon title={`Bản ${cu.ban} vẫn được giữ để đối chiếu. Khách phải đồng ý lại với bản ${moi}.`} />
      <Vung ten={`Hạng mục bản ${moi}`} phai={<Flex gap={8} wrap><Button onClick={() => datMo('cong')}>Thêm công thợ</Button><Button onClick={() => datMo('phu-tung')}>Thêm phụ tùng</Button></Flex>}>
        <BangHangMuc f={f} dm={dm} baoHiem={laBh} />
      </Vung>
      <HaiCot rong={380}
        trai={
          <Vung ten="So với bản đã gửi">
            <table className="bang-nhap">
              <thead><tr><th style={{ textAlign: 'left' }}>Hạng mục</th><th style={{ textAlign: 'right' }}>Bản {cu.ban}</th><th style={{ textAlign: 'right' }}>Bản {moi}</th><th style={{ textAlign: 'left' }}>Thay đổi</th></tr></thead>
              <tbody>{thayDoi.map((x) => { const doi = x.doi !== 'Giữ nguyên'; return <tr key={x.khoa}><td>{x.ten}</td><td style={{ textAlign: 'right' }}>{x.cu}</td><td style={{ textAlign: 'right', background: doi ? '#fffbe6' : undefined }}>{x.moi}</td><td style={{ color: doi ? MAU.cam : MAU.xam }}>{x.doi}</td></tr>; })}</tbody>
            </table>
          </Vung>
        }
        phai={
          <Vung ten="Lý do">
            <Flex vertical gap={16}>
              <O f={f} o="lyDo" nhan="Lý do sửa" batBuoc kieu="chon" luaChon={tuDs(LY_DO_SUA_BG)} />
              <O f={f} o="ghiChuKhach" nhan="Ghi chú cho khách" kieu="dai" />
              <O f={f} o="chietKhau" nhan="Giảm giá" kieu="pt" />
              <OGiamTien f={f} tong={tong} />
              <div>
                <Dong a={`Tổng bản ${cu.ban}`} tien={cu.tien.tong} />
                {sai.length ? <Cau>{cauDongSai(sai)}</Cau> : <><Dong a={`${lech > 0 ? 'Tăng' : 'Giảm'} so với bản ${cu.ban}`} tien={lech} /><Dong a={`Tổng bản ${moi}`} tien={tong} dam mau={MAU.lam} /></>}
              </div>
              {d.hetHan && <Typography.Text type="secondary">Bản {cu.ban} đã hết hiệu lực, bản {moi} có hiệu lực đến {dinhDangNgay(d.hanMoi)}.</Typography.Text>}
            </Flex>
          </Vung>
        } />
      {mo === 'cong' && <HopThemCong dm={dm} dong={() => datMo(null)} them={(x) => them([x])} />}
      {mo === 'phu-tung' && <HopChonPhuTung dm={dm} dongXe={d.dongXe} dong={() => datMo(null)} them={them} />}
      <RoiTrang chan={f.daDoi && !roi} ke={`Bản ${moi} chưa lưu. Bản ${cu.ban} đã gửi khách không đổi.`} />
    </Trang>
  );
}

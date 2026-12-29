import {
  boDau, CAU_LUONG, cong, DAU_KHOAN, dinhDangSo, dinhDangSoLuong, dinhDangThang, dinhDangTien, LY_DO_HUY_TRA, QtKhoanLuong, QtTraLuong, tenGoi, THEO_KHOAN, thangCua, vietThang,
} from '@garapro/core';
import { EditOutlined, PlusOutlined, PrinterOutlined } from '@ant-design/icons';
import { App, Button, Card, Checkbox, Flex, Input, Table, Tag, Tooltip, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { LoiApi } from '../../chung/api.ts';
import { O, useBieuMau, useChuSo } from '../../chung/bieuMau.tsx';
import { chonQuySoDu, type DanhMuc, tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, Cau, Dong, KhoiKq, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { HopHuy } from '../quy/form.tsx';
import { ChonThang } from '../quy/QuyTien.tsx';
import { type BangLuongThang, type CotKhoan, type DongLuong, TenVaViec, useBangLuong } from './chung.tsx';

const { Text } = Typography;
const tien = (n: number) => dinhDangSo(n);
/** Dòng phụ dưới tên khoản: "30.000 một ngày", "cả tháng", "chỉ tháng này". */
const cachTinh = (k: CotKhoan) => [k.dau === 'tru' && 'trừ', k.theo === 'ngay' ? `${k.muc === null ? 'theo từng người,' : tien(k.muc)} một ngày` : k.moiThang ? 'cả tháng' : 'chỉ tháng này'].filter(Boolean).join(', ');
const chuaTra = (b: BangLuongThang) => b.dong.filter((d) => !d.tra && (d.conNhan > 0 || d.ungTru > 0));

export function BangLuong() {
  const { homNay } = usePhien();
  const { data: dm } = useDanhMuc();
  const [q, datQ] = useSearchParams();
  const thang = q.get('thang') ?? thangCua(homNay);
  const { data: b } = useBangLuong(thang);
  const themCho = Number(q.get('themCho')) || null;
  const [khoan, datKhoan] = useState<CotKhoan | 'moi' | null>(themCho ? 'moi' : null);
  const [tra, datTra] = useState<number[] | null>(null);
  const [huy, datHuy] = useState<DongLuong | null>(null);
  const con = b ? chuaTra(b) : [];
  const dongKhoan = () => {
    datKhoan(null);
    if (themCho) datQ({ thang }, { replace: true });
  };
  return (
    <Trang duong={[<Link key="n" to="/nhan-vien">Nhân viên</Link>]} ten="Bảng lương" phu={`${dinhDangThang(thang)}, tính theo ${dinhDangSoLuong(b?.congDuThang ?? 26_000)} công. Bấm vào ô để sửa`}
      nut={
        <>
          <ChonThang thang={thang} doi={(t) => datQ({ thang: t }, { replace: true })} />
          <Button icon={<PrinterOutlined aria-hidden />} disabled={!b?.dong.length} onClick={() => window.open(`/in/bang-luong/${thang}`, '_blank')}>In bảng lương</Button>
          <Button icon={<PlusOutlined aria-hidden />} disabled={!b?.dong.length} onClick={() => datKhoan('moi')}>Thêm khoản</Button>
          <NutKhoa chinh khoa={b && !con.length && CAU_LUONG.hetTien} onClick={() => datTra(con.map((d) => d.id))}>{b?.daTra && con.length ? `Trả ${con.length} người còn lại` : 'Trả lương'}</NutKhoa>
        </>
      }>
      <Card styles={{ body: { padding: 0 } }}>
        <Bang<DongLuong> className="bang-luong" loading={!b} dataSource={b?.dong} locale={{ emptyText: 'Tháng này chưa có ai trong bảng lương' }}
          columns={[
            { title: 'Nhân viên', fixed: 'left', render: (_, d) => <TenVaViec ten={d.ten} viTri={d.viTri} /> },
            { title: 'Ngày công', align: 'right', render: (_, d) => <OLuong d={d} thang={thang} o="cong" giaTri={d.soCong} tay={d.soCong !== d.congCham && `Bảng chấm công có ${dinhDangSoLuong(d.congCham)} công`} /> },
            { title: 'Lương tháng', align: 'right', render: (_, d) => <OLuong d={d} thang={thang} o="luong" giaTri={d.luongThang} /> },
            { title: 'Lương theo công', align: 'right', render: (_, d) => tien(d.theoCong) },
            ...(b?.khoan ?? []).map((k) => ({
              key: `k${k.id}`, align: 'right' as const,
              title: (
                <button type="button" className="ten-khoan" title={`Sửa khoản ${k.ten}`} onClick={() => datKhoan(k)}>
                  <span>{k.ten} <EditOutlined aria-hidden style={{ color: MAU.xam, fontSize: 12 }} /></span>
                  <Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }}>{cachTinh(k)}</Text>
                </button>
              ),
              render: (_: unknown, d: DongLuong) => {
                const co = d.khoan.find((x) => x.khoanId === k.id);
                return <OLuong d={d} thang={thang} o="khoan" khoan={k} giaTri={co?.soTien ?? 0} tay={co?.tay && 'Số này đã sửa tay'} />;
              },
            })),
            { title: 'Đã ứng', align: 'right', render: (_, d) => <DaUng d={d} /> },
            { title: 'Còn nhận', align: 'right', render: (_, d) => <b>{tien(d.conNhan)}</b> },
            {
              title: '', align: 'right',
              render: (_, d) => (
                <Flex gap={6} justify="flex-end" align="center">
                  {d.tra ? (
                    <>
                      <Tooltip title={`Ngày ${d.tra.ngay.split('-').toReversed().join('/')}${d.tra.quy ? `, từ ${d.tra.quy}` : ', trừ hết vào tiền ứng'}`}><Tag color="green" style={{ margin: 0 }}>Đã trả</Tag></Tooltip>
                      <Button size="small" onClick={() => window.open(`/in/phieu-luong/${d.tra?.id}`, '_blank')}>Phiếu lương</Button>
                      <Button size="small" onClick={() => datHuy(d)}>Hủy trả</Button>
                    </>
                  ) : (
                    <>
                      <Button size="small" type="primary" ghost disabled={!con.some((c) => c.id === d.id)} title={con.some((c) => c.id === d.id) ? undefined : CAU_LUONG.hetTien} onClick={() => datTra([d.id])}>Trả lương</Button>
                      <Tooltip title={CAU_LUONG.chuaTra}><span><Button size="small" disabled icon={<PrinterOutlined aria-hidden />} aria-label={`Phiếu lương của ${d.ten}`} /></span></Tooltip>
                    </>
                  )}
                </Flex>
              ),
            },
          ]}
          summary={() => b && b.dong.length > 0 && (
            <Table.Summary.Row style={{ background: '#fafafa' }}>
              {([`Tổng ${b.tong.soNguoi} người`, dinhDangSoLuong(b.tong.soCong), '', tien(b.tong.theoCong), ...b.khoan.map((k) => tien(k.dau === 'tru' ? -k.tong : k.tong)), tien(-b.tong.daUng), tien(b.tong.conNhan), ''] as ReactNode[]).map((o, i) => (
                // oxlint-disable-next-line react/no-array-index-key -- ô tổng cố định theo cột
                <Table.Summary.Cell key={i} index={i} align={i ? 'right' : 'left'}><b>{o}</b></Table.Summary.Cell>
              ))}
            </Table.Summary.Row>
          )} />
      </Card>
      <Text type="secondary">Còn nhận = lương tháng : {dinhDangSoLuong(b?.congDuThang ?? 26_000)} x ngày công + các khoản tự thêm - đã ứng. Đơn vị: đồng. Xóa số trong ô ngày công hoặc ô khoản thì về lại số tự tính.</Text>
      {khoan && b && <FormKhoan key={khoan === 'moi' ? 'moi' : khoan.id} b={b} cu={khoan === 'moi' ? undefined : khoan} chon={themCho ? [themCho] : []} dong={dongKhoan} />}
      {tra && b && dm && <FormTra b={b} dm={dm} chon={tra} dong={() => datTra(null)} />}
      {huy?.tra && (
        <HopHuy duong="/bang-luong/huy-tra" id={huy.tra.id} ten={`Hủy trả lương ${vietThang(thang)} của ${huy.ten}?`} nut="Hủy trả lương" dsLyDo={LY_DO_HUY_TRA} dong={() => datHuy(null)}>
          {huy.tra.phieu ? `${dinhDangTien(huy.conNhan)} về lại ${huy.tra.quy}. Phiếu chi ${huy.tra.phieu.so} cũng hủy theo. ` : ''}Ngày công và phụ cấp {vietThang(thang)} của {tenGoi(huy.ten)} sửa lại được.
        </HopHuy>
      )}
    </Trang>
  );
}

function DaUng({ d }: { d: DongLuong }) {
  const chu = <span>{tien(d.daUng ? -d.daUng : 0)}</span>;
  return d.ungConLai > 0 ? <Tooltip title={`Lương tháng này trừ được ${dinhDangTien(d.ungTru)}, còn ${dinhDangTien(d.ungConLai)} trừ sang tháng sau`}><span style={{ color: MAU.cam }}>{chu}</span></Tooltip> : chu;
}

/** Một ô sửa thẳng trên bảng. Rời ô hoặc bấm Enter là lưu. */
function OLuong({ d, thang, o, khoan, giaTri, tay }: { d: DongLuong; thang: string; o: 'cong' | 'luong' | 'khoan'; khoan?: CotKhoan; giaTri: number; tay?: string | false | undefined }) {
  const gui = useGui();
  const [moi, datMoi] = useState<number | null | undefined>(undefined);
  const [loi, datLoi] = useState('');
  const [dang, datDang] = useState(false);
  const so = useChuSo({ giaTri: moi === undefined ? giaTri : moi, doi: (v) => { datMoi(v); datLoi(''); }, kieu: o === 'cong' ? 'sl' : 'tien' });
  const am = khoan?.dau === 'tru';
  const viet = o === 'cong' ? dinhDangSoLuong(giaTri) : tien(am ? -giaTri : giaTri);
  if (d.tra) return <Tooltip title={CAU_LUONG.huyTraTruoc}><span>{viet}</span></Tooltip>;
  const ten = o === 'cong' ? 'Ngày công' : o === 'luong' ? 'Lương tháng' : khoan?.ten;
  const luu = async () => {
    if (moi === undefined || dang) return;
    if (moi === giaTri) return datMoi(undefined);
    datDang(true);
    try {
      await gui('/bang-luong/sua-o', { nhanVienId: d.id, thang, o, khoanId: khoan?.id ?? null, giaTri: moi });
      datMoi(undefined);
    } catch (e) {
      if (!(e instanceof LoiApi)) throw e;
      datLoi(Object.values(e.nd.loi ?? {})[0] ?? e.message);
    } finally {
      datDang(false);
    }
  };
  const nhap = <Input {...so} size="small" aria-label={`${ten}, ${d.ten}`} aria-invalid={loi ? true : undefined} status={loi ? 'error' : ''} prefix={am && giaTri > 0 ? '-' : undefined} style={{ width: o === 'cong' ? 56 : 94, ...(tay ? { background: '#fffbe6' } : {}) }} onBlur={() => void luu()} onPressEnter={(e) => e.currentTarget.blur()} onKeyDown={(e) => { if (e.key === 'Escape') { datMoi(undefined); datLoi(''); } }} />;
  return <>{tay ? <Tooltip title={`${tay}. Xóa số trong ô để về số tự tính.`}>{nhap}</Tooltip> : nhap}{loi && <div style={{ whiteSpace: 'normal', maxWidth: 160, marginLeft: 'auto' }}><Cau>{loi}</Cau></div>}</>;
}

function FormKhoan({ b, cu, chon, dong }: { b: BangLuongThang; cu?: CotKhoan | undefined; chon: number[]; dong: () => void }) {
  const { notification } = App.useApp();
  const gui = useGui();
  const thang = vietThang(b.thang);
  // Khoản mọi tháng thêm cho người đã trả lương tháng này sẽ tính từ tháng sau, nên vẫn chọn được.
  const tatCa = b.dong.map((d) => d.id);
  const dangCo = b.dong.filter((d) => d.khoan.some((k) => k.khoanId === cu?.id && !(k.tay && k.muc === null))).map((d) => d.id);
  const f = useBieuMau<typeof QtKhoanLuong, { tang: number }>({
    schema: QtKhoanLuong,
    dau: { id: cu?.id ?? null, thang: b.thang, ten: cu?.ten ?? '', dau: cu?.dau ?? 'cong', theo: cu?.theo ?? (null as never), soTien: cu?.muc ?? (null as never), nhanVienIds: cu ? dangCo : chon, dungCho: cu?.moiThang ? 'moi_thang' : 'thang_nay' },
    duong: '/bang-luong/khoan',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const trung = b.khoan.find((k) => k.id !== cu?.id && boDau(k.ten) === boDau(gt.ten.trim()));
      return { ten: trung && CAU_LUONG.trungKhoan(trung.ten) };
    },
    xong: (_, dl) => {
      notification.success({ title: cu ? `Đã lưu khoản ${dl.ten}` : `Đã thêm khoản ${dl.ten}` });
      dong();
    },
  });
  const xoa = async () => {
    if (!cu || !(await gui('/bang-luong/xoa-khoan', { id: cu.id, thang: b.thang }))) return;
    notification.success({ title: `Đã xóa khoản ${cu.ten}`, description: `Tính từ ${thang}. Các tháng trước giữ nguyên.` });
    dong();
  };
  const du = f.gt.nhanVienIds.length === tatCa.length;
  const tang = (f.xem as { tang: number } | null)?.tang ?? 0;
  return (
    <HopForm f={f} ten={cu ? `Sửa khoản ${cu.ten}` : 'Thêm khoản'} nut={cu ? 'Lưu khoản' : 'Thêm vào bảng lương'} dong={dong} nutThem={cu && <Button danger style={{ marginRight: 'auto' }} onClick={() => void xoa()}>Xóa khoản</Button>}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên khoản" batBuoc rong={2} goiY="Đặt tên gì cũng được: ăn ca, làm thêm, chuyên cần" />
        <O f={f} o="dau" nhan="Cộng hay trừ" batBuoc kieu="chon" luaChon={tuBang(DAU_KHOAN)} />
        <O f={f} o="theo" nhan="Tính theo" batBuoc kieu="chon" luaChon={tuBang(THEO_KHOAN)} />
        <O f={f} o="soTien" nhan="Số tiền" batBuoc kieu="tien" goiY={cu && cu.muc === null && 'Đang mỗi người một mức. Lưu số mới thì ai cũng như nhau.'} />
        <O f={f} o="dungCho" nhan="Dùng cho" batBuoc kieu="chon" luaChon={[{ value: 'thang_nay', label: 'Chỉ tháng này' }, { value: 'moi_thang', label: `Mọi tháng, từ ${thang}` }]} />
        <O f={f} o="nhanVienIds" nhan="Cho ai" batBuoc kieu="chonNhieu" rong={2} luaChon={b.dong.map((d) => ({ value: d.id, label: d.ten }))}
          phai={<Button type="link" size="small" style={{ padding: 0, height: 22 }} onClick={() => f.dat({ nhanVienIds: du ? [] : tatCa })}>{du ? 'Bỏ chọn hết' : 'Chọn tất cả'}</Button>}
          chon={du ? { maxTagCount: 0, maxTagPlaceholder: `Tất cả ${tatCa.length} người` } : { maxTagCount: 'responsive' }} />
      </Luoi>
      {f.xem && f.gt.ten.trim() && (
        <KhoiKq>
          {!cu && <Dong a={`Bảng lương thêm cột ${f.gt.ten.trim()}`} />}
          <Dong dam a={`Tổng lương ${thang} ${tang < 0 ? 'giảm' : 'tăng'}`} tien={Math.abs(tang)} />
        </KhoiKq>
      )}
    </HopForm>
  );
}

function FormTra({ b, dm, chon, dong }: { b: BangLuongThang; dm: DanhMuc; chon: number[]; dong: () => void }) {
  const { notification } = App.useApp();
  const nguoi = chuaTra(b);
  const thang = vietThang(b.thang);
  // Nhận tiền mặt thì chọn sẵn quỹ tiền mặt. Có một tài khoản ngân hàng thì chọn sẵn tài khoản đó.
  const quyCua = (d: DongLuong) => {
    const ds = dm.quy.filter((q) => q.hoatDong && (q.loai === 'tien_mat') === (d.nhanQua === 'tien_mat'));
    return d.conNhan > 0 && ds.length === 1 ? (ds[0]?.id ?? null) : null;
  };
  const dongCua = (d: DongLuong) => ({ nhanVienId: d.id, conNhan: d.conNhan, quyId: quyCua(d) });
  const f = useBieuMau<typeof QtTraLuong, { ids: number[]; soNguoi: number; tong: number; phieu: unknown[] }>({
    schema: QtTraLuong,
    dau: { thang: b.thang, dong: nguoi.filter((d) => chon.includes(d.id)).map(dongCua) },
    duong: '/bang-luong/tra',
    kiemThem: (gt) => {
      const da = new Map<number, number>();
      return Object.fromEntries(gt.dong.map((x, i) => {
        const q = dm.quy.find((k) => k.id === x.quyId);
        if (!q || !x.conNhan) return ['', undefined];
        const con = q.soDu - (da.get(q.id) ?? 0);
        if (con < x.conNhan) return [`dong.${i}.quyId`, `${q.ten} còn ${dinhDangTien(con)}. Chọn quỹ khác.`];
        da.set(q.id, (da.get(q.id) ?? 0) + x.conNhan);
        return ['', undefined];
      }));
    },
    xong: (kq) => {
      notification.success({ title: `Đã trả lương ${kq.soNguoi} người, ${dinhDangTien(kq.tong)}`, description: `${kq.phieu.length} phiếu chi đã vào sổ thu chi.`, btn: <Button size="small" href={`/in/phieu-luong/${kq.ids.join(',')}`} target="_blank">In phiếu lương</Button> });
      dong();
    },
  });
  const ds = f.gt.dong;
  const doi = (d: DongLuong, co: boolean) => f.dat({ dong: nguoi.flatMap((n) => { const cu = ds.find((x) => x.nhanVienId === n.id); return n.id === d.id ? (co ? [dongCua(n)] : []) : cu ? [cu] : []; }) });
  const soPhieu = ds.filter((d) => d.conNhan > 0).length;
  return (
    <HopForm f={f} ten={`Trả lương ${thang}`} nut={`Trả lương ${ds.length} người`} dong={dong} rong={680} khoaNut={!ds.length}>
      <div style={{ overflowX: 'auto' }}>
        <table className="bang-nhap">
          <thead>
            <tr>
              <th style={{ width: 32 }}><Checkbox aria-label="Chọn tất cả" checked={ds.length === nguoi.length} indeterminate={ds.length > 0 && ds.length < nguoi.length} onChange={(e) => f.dat({ dong: e.target.checked ? nguoi.map((n) => ds.find((x) => x.nhanVienId === n.id) ?? dongCua(n)) : [] })} /></th>
              <th style={{ textAlign: 'left' }}>Nhân viên</th><th style={{ textAlign: 'right' }}>Còn nhận</th><th style={{ textAlign: 'left', width: 270 }}>Trả từ quỹ</th>
            </tr>
          </thead>
          <tbody>
            {nguoi.map((d) => {
              const i = ds.findIndex((x) => x.nhanVienId === d.id);
              const o = `dong.${i}.quyId`;
              const ten = tenGoi(d.ten);
              const loi = f.moiLoi[o];
              return (
                <tr key={d.id} style={i < 0 ? { opacity: 0.55 } : undefined}>
                  <td><Checkbox aria-label={`Trả lương cho ${d.ten}`} checked={i >= 0} onChange={(e) => doi(d, e.target.checked)} /></td>
                  <td><TenVaViec ten={d.ten} viTri={d.viTri} />{f.loi[`dong.${i}.nhanVienId`] && <Cau>{f.loi[`dong.${i}.nhanVienId`]}</Cau>}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{dinhDangTien(d.conNhan)}</td>
                  <td>{i < 0 ? <Text type="secondary">Chưa trả lần này</Text> : d.conNhan === 0 ? <Text type="secondary">Trừ hết vào tiền ứng, không phải chi</Text>
                    : <O f={f} o={o} anNhan nhan={`Trả lương ${ten} từ quỹ`} nhanLoi={loi === CAU_LUONG.chonQuyTra ? `${ten}, chưa chọn quỹ` : loi && `${ten}, quỹ không đủ tiền`} kieu="chon" luaChon={chonQuySoDu(dm.quy)} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {ds.length > 0 && <KhoiKq><Dong dam a="Tổng trả lần này" tien={cong(ds, (x) => x.conNhan)} /><Dong a="Tự tạo" b={`${soPhieu} phiếu chi`} /></KhoiKq>}
      <Text type="secondary">Mỗi người có một phiếu chi riêng, tự ghi vào sổ thu chi.</Text>
    </HopForm>
  );
}

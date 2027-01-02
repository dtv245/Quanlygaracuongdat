import {
  CAU, CAU_LUONG, congCuaNgay, congNgay, cuoiThang, dauThang, dinhDangNgayNgan, dinhDangSoLuong, dinhDangThang, docCauChamCong, keCauChamCong, KY_HIEU_CONG, LOAI_CONG, type LoaiCong, QtChamCong, tenGoi, tenThu, thangCua, thuCua, vietThang,
} from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Flex, Input, Modal, Popover, Radio, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { hoi, lay, LoiApi } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Cau, Dong, KhoiKq } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { ChonThang } from '../quy/QuyTien.tsx';

const { Text } = Typography;
/** soCong chỉ có ở ngày chủ nhật được nhân 1,5. */
type OCong = { loai: LoaiCong; ghiChu: string | null; soCong?: number };
type NguoiCong = { id: number; ten: string; viTri: string | null; hoatDong: boolean; daTra: boolean; thangSau: string; tong: number; tinhLuong: number; o: Record<string, OCong> };
type BangCong = { thang: string; ngayNghi: number[]; nguoi: NguoiCong[] };
/** Loại công chọn sẵn cho từng người khi mở form cả xưởng. null là chưa chọn. */
type ChonSan = { ngay: string; loai?: Map<number, LoaiCong | null> };

const useBangCong = (thang: string) => useQuery({ queryKey: ['cham-cong', thang], queryFn: () => lay<BangCong>(hoi('/cham-cong', { thang })) });
/** "T3", "CN" */
const thuNgan = (ngay: string) => (thuCua(ngay) === 0 ? 'CN' : `T${thuCua(ngay) + 1}`);
const thuThuong = (ngay: string) => `thứ ${tenThu(ngay).replace(/^Thứ /, '')}`.replace('thứ Chủ nhật', 'chủ nhật');
/** "cả ngày 1,5 công, nửa ngày 0,75 công", tính theo số công nửa ngày trong Cài đặt. */
function useCauChuNhat() {
  const nua = useDanhMuc().data?.quyTac.congNuaNgay ?? 500;
  const cong = (loai: LoaiCong) => `${LOAI_CONG[loai].toLowerCase()} ${dinhDangSoLuong(congCuaNgay('2026-12-27', loai, nua).soCong)} công`;
  return `${cong('ca_ngay')}, ${cong('nua_ngay')}`;
}
const cacNgay = (thang: string) => {
  const ds: string[] = [];
  for (let d = dauThang(thang); d <= cuoiThang(thang); d = congNgay(d, 1)) ds.push(d);
  return ds;
};

export function ChamCong() {
  const { homNay } = usePhien();
  const [q, datQ] = useSearchParams();
  const thang = q.get('thang') ?? thangCua(homNay);
  const { data } = useBangCong(thang);
  const [mo, datMo] = useState<string | null>(null);
  const [khoa, datKhoa] = useState<NguoiCong | null>(null);
  const [caXuong, datCaXuong] = useState<ChonSan | null>(null);
  const cauChuNhat = useCauChuNhat();
  const ngay = cacNgay(thang);
  const nghi = (d: string) => Boolean(data?.ngayNghi.includes(thuCua(d)));
  return (
    <Trang duong={[<Link key="n" to="/nhan-vien">Nhân viên</Link>]} ten="Chấm công" phu="Bấm vào một ô để đổi: cả ngày, nửa ngày hoặc nghỉ. Đủ 26 công là đủ lương tháng"
      nut={<><ChonThang thang={thang} doi={(t) => datQ({ thang: t }, { replace: true })} /><Button type="primary" disabled={!data} onClick={() => datCaXuong({ ngay: homNay })}>Hôm nay đi đủ</Button></>}>
      <ChamBangCau sua={datCaXuong} />
      <Card styles={{ body: { padding: 0 } }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="bang-cong" aria-label={`Bảng công ${dinhDangThang(thang).toLowerCase()}`}>
            <thead>
              <tr>
                <th className="ten">Nhân viên</th>
                {ngay.map((d) => (
                  <th key={d} className={d === homNay ? 'hom-nay' : nghi(d) ? 'ngay-nghi' : undefined}>
                    <button type="button" disabled={d > homNay || !data} title={d > homNay ? CAU.chuaToi : `Chấm cả xưởng ngày ${dinhDangNgayNgan(d)}`} onClick={() => datCaXuong({ ngay: d })}><span>{thuNgan(d)}<br />{Number(d.slice(8))}</span></button>
                  </th>
                ))}
                <th className="tong">Ngày công</th>
              </tr>
            </thead>
            <tbody>
              {data?.nguoi.map((n) => (
                <tr key={n.id}>
                  <th scope="row" className="ten" style={{ fontWeight: 400 }}>{n.ten}</th>
                  {ngay.map((d) => {
                    const o = n.o[d];
                    const ma = `${n.id}:${d}`;
                    const nut = (
                      <button type="button" disabled={d > homNay} className={o && `o-${o.loai}`} title={o?.ghiChu ?? undefined} aria-label={`${n.ten}, ${dinhDangNgayNgan(d)}: ${o ? LOAI_CONG[o.loai] : 'chưa chấm'}${o?.soCong ? `, ${dinhDangSoLuong(o.soCong)} công` : ''}`} onClick={() => (n.daTra ? datKhoa(n) : datMo(ma))}>{o?.soCong ? dinhDangSoLuong(o.soCong) : o ? KY_HIEU_CONG[o.loai] : ''}</button>
                    );
                    return (
                      <td key={d} className={d === homNay && !o ? 'hom-nay' : nghi(d) ? 'ngay-nghi' : undefined}>
                        {mo === ma ? <Popover open placement="bottom" destroyOnHidden title={`${n.ten}, ${thuThuong(d)} ${dinhDangNgayNgan(d)}`} onOpenChange={(m) => !m && datMo(null)} trigger="click" content={<SuaO n={n} ngay={d} dong={() => datMo(null)} />}>{nut}</Popover> : nut}
                      </td>
                    );
                  })}
                  <td className="tong" title={n.tinhLuong !== n.tong ? `Bảng lương đang tính ${dinhDangSoLuong(n.tinhLuong)} công vì đã sửa tay` : undefined}>{dinhDangSoLuong(n.tong)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && !data.nguoi.length && <Flex justify="center" style={{ padding: 24 }}><Text type="secondary">Chưa có nhân viên nào. <Link to="/nhan-vien">Thêm nhân viên</Link></Text></Flex>}
      </Card>
      <Flex gap="8px 20px" wrap align="center">
        {(Object.keys(LOAI_CONG) as LoaiCong[]).map((l) => <Flex key={l} gap={8} align="center"><KyHieu loai={l} /><Text>{LOAI_CONG[l]}</Text></Flex>)}
        <Flex gap={8} align="center"><span style={{ ...HOP, background: '#f5f5f5' }} /><Text>Chủ nhật, bấm vào nếu có đi làm: {cauChuNhat}</Text></Flex>
      </Flex>
      {khoa && <HopKhoa n={khoa} thang={thang} dong={() => datKhoa(null)} />}
      {caXuong && <CaXuong chon={caXuong} dong={() => datCaXuong(null)} />}
    </Trang>
  );
}

const HOP = { display: 'inline-grid', placeItems: 'center', width: 26, height: 26, border: '1px solid #f0f0f0', borderRadius: 4, fontSize: 13, background: '#fff' } as const;
const KyHieu = ({ loai }: { loai: LoaiCong }) => <span aria-hidden className={`o-${loai}`} style={loai === 'ca_ngay' ? HOP : { ...HOP, background: undefined }}>{KY_HIEU_CONG[loai]}</span>;

/** Đổi một ô của bảng công. */
function SuaO({ n, ngay, dong }: { n: NguoiCong; ngay: string; dong: () => void }) {
  const gui = useGui();
  const cauChuNhat = useCauChuNhat();
  const cu = n.o[ngay];
  const [loai, datLoai] = useState<LoaiCong | null>(cu?.loai ?? null);
  const [ghiChu, datGhiChu] = useState(cu?.ghiChu ?? '');
  const [loi, datLoi] = useState('');
  const [dang, datDang] = useState(false);
  const luu = async (moi: LoaiCong | 'bo' | null) => {
    if (!moi) return datLoi(CAU_LUONG.chonCong);
    datDang(true);
    try {
      if (await gui('/cham-cong/luu', { ngay, dong: [{ nhanVienId: n.id, loai: moi, ghiChu }] })) dong();
    } catch (e) {
      if (!(e instanceof LoiApi)) throw e;
      datLoi(Object.values(e.nd.loi ?? {})[0] ?? e.message);
    } finally {
      datDang(false);
    }
  };
  return (
    <Flex vertical gap={12} style={{ width: 250 }}>
      <Radio.Group value={loai} onChange={(e) => { datLoai(e.target.value); datLoi(''); }}><Flex vertical gap={8}>{(Object.keys(LOAI_CONG) as LoaiCong[]).map((l) => <Radio key={l} value={l}>{LOAI_CONG[l]}</Radio>)}</Flex></Radio.Group>
      {thuCua(ngay) === 0 && <Text type="secondary">Chủ nhật: {cauChuNhat}</Text>}
      <Input value={ghiChu} maxLength={200} placeholder="Ghi chú, không bắt buộc" aria-label="Ghi chú" onChange={(e) => datGhiChu(e.target.value)} onPressEnter={() => void luu(loai)} />
      {loi && <Cau>{loi}</Cau>}
      <Flex gap={8} justify="flex-end">
        {cu && <Button type="text" style={{ marginRight: 'auto', paddingInline: 4 }} onClick={() => void luu('bo')}>Bỏ chấm</Button>}
        <Button onClick={dong}>Đóng</Button>
        <Button type="primary" loading={dang} onClick={() => void luu(loai)}>Lưu</Button>
      </Flex>
    </Flex>
  );
}

/** Tháng đã trả lương thì không sửa ngày công, phần lệch ghi thành một khoản ở tháng sau. */
function HopKhoa({ n, thang, dong }: { n: NguoiCong; thang: string; dong: () => void }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  return (
    <Modal open width={480} title={CAU_LUONG.daNhan(n.ten, thang)} onCancel={dong}
      footer={
        <Flex gap={8} justify="flex-end">
          <Button onClick={dong}>Đóng</Button>
          {n.thangSau <= thangCua(homNay) && <Button type="primary" onClick={() => void di(`/bang-luong?thang=${n.thangSau}&themCho=${n.id}`)}>Ghi vào {vietThang(n.thangSau)}</Button>}
        </Flex>
      }>
      {CAU_LUONG.khoaThang(n.ten, thang, n.thangSau)}
    </Modal>
  );
}

/** Gõ một câu, máy đọc lại điều đã hiểu, bấm đúng mới lưu. */
function ChamBangCau({ sua }: { sua: (c: ChonSan) => void }) {
  const { homNay } = usePhien();
  const { data } = useBangCong(thangCua(homNay));
  const gui = useGui();
  const { notification } = App.useApp();
  const [cau, datCau] = useState('');
  const [loi, datLoi] = useState('');
  const [dang, datDang] = useState(false);
  const nguoi = (data?.nguoi ?? []).filter((n) => n.hoatDong && !n.daTra);
  const kq = cau.trim() ? docCauChamCong(cau, nguoi, homNay) : null;
  const sai = loi || kq?.loi || (kq && kq.ngay > homNay ? CAU.chuaToi : '');
  const luu = async () => {
    if (!kq) return;
    datDang(true);
    try {
      if (!(await gui('/cham-cong/luu', { ngay: kq.ngay, dong: kq.dong }))) return;
      notification.success({ title: `Đã chấm công ngày ${dinhDangNgayNgan(kq.ngay)}` });
      datCau('');
    } catch (e) {
      if (!(e instanceof LoiApi)) throw e;
      datLoi(Object.values(e.nd.loi ?? {})[0] ?? e.message);
    } finally {
      datDang(false);
    }
  };
  return (
    <Card size="small" styles={{ body: { padding: '14px 20px' } }}>
      <Flex vertical gap={8}>
        <label htmlFor="cham-cong-cau"><b>Chấm công bằng một câu</b></label>
        <Input id="cham-cong-cau" value={cau} maxLength={300} autoComplete="off" placeholder="Hôm nay Hải nghỉ, còn lại đi đủ" status={sai ? 'warning' : ''} onChange={(e) => { datCau(e.target.value); datLoi(''); }} />
        {sai ? <Cau k="canhBao">{sai}</Cau> : kq && (
          <Flex gap={12} wrap align="center" justify="space-between">
            <Text>Máy hiểu là: {keCauChamCong(kq, nguoi)}.</Text>
            <Flex gap={8}>
              <Button type="primary" loading={dang} onClick={() => void luu()}>Đúng, lưu lại</Button>
              <Button onClick={() => sua({ ngay: kq.ngay, loai: new Map(nguoi.map((n) => [n.id, kq.dong.find((d) => d.nhanVienId === n.id)?.loai ?? null])) })}>Sửa</Button>
            </Flex>
          </Flex>
        )}
      </Flex>
    </Card>
  );
}

/** Chấm cả xưởng một ngày: mặc định ai cũng cả ngày, ai nghỉ thì đổi lại. */
function CaXuong({ chon, dong }: { chon: ChonSan; dong: () => void }) {
  const { data } = useBangCong(thangCua(chon.ngay));
  return data ? <FormCaXuong chon={chon} nguoi={data.nguoi.filter((n) => !n.daTra && (n.hoatDong || n.o[chon.ngay]))} dong={dong} /> : null;
}
function FormCaXuong({ chon: { ngay, loai }, nguoi, dong }: { chon: ChonSan; nguoi: NguoiCong[]; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const cauChuNhat = useCauChuNhat();
  const f = useBieuMau<typeof QtChamCong, { soDoi: number }>({
    schema: QtChamCong,
    dau: { ngay, dong: nguoi.map((n) => ({ nhanVienId: n.id, loai: (loai ? (loai.get(n.id) ?? null) : (n.o[ngay]?.loai ?? 'ca_ngay')) as LoaiCong, ghiChu: n.o[ngay]?.ghiChu ?? '' })) },
    duong: '/cham-cong/luu',
    xong: () => {
      notification.success({ title: `Đã chấm công ngày ${dinhDangNgayNgan(ngay)}` });
      dong();
    },
  });
  const dem = (l: LoaiCong) => f.gt.dong.filter((d) => d.loai === l).length;
  const nua = dem('nua_ngay');
  const nghi = dem('nghi');
  const tenNgay = ngay === homNay ? 'Hôm nay' : dinhDangNgayNgan(ngay);
  return (
    <HopForm f={f} ten={`Chấm công cả xưởng, ${thuThuong(ngay)} ${dinhDangNgayNgan(ngay)}`} nut="Lưu chấm công" dong={dong} rong={680} khoaNut={!nguoi.length}>
      <BangNhap f={f} cot={[
        { ten: 'Nhân viên', o: (i) => nguoi[i]?.ten },
        {
          ten: tenNgay, rong: 190,
          o: (i) => {
            const ten = tenGoi(nguoi[i]?.ten ?? '');
            return <O f={f} o={`dong.${i}.loai`} nhan={`${tenNgay}, ${nguoi[i]?.ten}`} nhanLoi={f.moiLoi[`dong.${i}.loai`] === CAU_LUONG.chonCong ? `${ten}, chưa chọn` : ten} anNhan kieu="chon" luaChon={tuBang(LOAI_CONG)} />;
          },
        },
        { ten: 'Ghi chú', rong: 200, o: (i) => <O f={f} o={`dong.${i}.ghiChu`} nhan={`Ghi chú, ${nguoi[i]?.ten}`} anNhan cho="Chưa nhập" /> },
      ]} />
      {!nguoi.length && <Text type="secondary">Mọi người đã nhận lương {vietThang(thangCua(ngay))}, không chấm thêm được.</Text>}
      {f.gt.dong.every((d) => d.loai) && nguoi.length > 0 && <KhoiKq><Dong a="Đi làm" b={`${dem('ca_ngay') + nua} người${nua ? `, trong đó ${nua} người nửa ngày` : ''}`} />{nghi > 0 && <Dong a="Nghỉ" b={`${nghi} người`} />}{thuCua(ngay) === 0 && <Dong a="Chủ nhật tính" b={cauChuNhat} />}</KhoiKq>}
    </HopForm>
  );
}

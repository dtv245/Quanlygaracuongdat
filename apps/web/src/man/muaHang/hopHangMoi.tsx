import { CAU, DON_VI, dinhDangSoLuong, dinhDangTien, type DongDien, giaBanGoiY, hangGanGiong, QtMatHang, thanhTien } from '@garapro/core';
import { App, Button, Checkbox, Flex, Input, Modal, Radio, Select, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { O, useBieuMau, useChuSo } from '../../chung/bieuMau.tsx';
import { CHON_KHO, chonHang, type DanhMuc, tuDs } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Cau, KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { maTiepTheo } from '../kho/form.tsx';

type Xong = (tc: Pick<DongDien, 'matHangId' | 'dvt' | 'nho'>) => void;
type Props = { dm: DanhMuc; d: DongDien; ncc: string; dong: () => void; xong: Xong };
const { Text } = Typography;

/** Tên hàng trên hóa đơn chưa có trong kho: ghép với mã đã có, hoặc tạo mã mới. */
export function HopHangMoi(p: Props) {
  const { dm, d } = p;
  const ten = d.tenHoaDon ?? '';
  // Đã chọn mã rồi mà đơn vị khác thì chỉ còn phải khai cách đổi.
  const [cach, datCach] = useState<'ghep' | 'tao'>(d.matHangId ? 'ghep' : 'tao');
  const gan = hangGanGiong(ten, dm.matHang.filter((m) => m.hoatDong));
  const dau = (
    <Flex vertical gap={12}>
      <Radio.Group value={cach} onChange={(e) => datCach(e.target.value as 'ghep' | 'tao')} options={[{ value: 'ghep', label: 'Ghép với mã đã có' }, { value: 'tao', label: 'Tạo mã hàng mới' }]} />
      {gan && (
        <KhoiKq>
          <b>Hàng gần giống</b>
          <div>Có {gan.ma}, {gan.ten}{gan.khac.length > 0 && `, nhưng hóa đơn ghi thêm "${gan.khac.join(' ')}". Khác loại, khác cỡ thì tạo mã mới`}.</div>
        </KhoiKq>
      )}
    </Flex>
  );
  return cach === 'tao' ? <TaoMa {...p} dau={dau} ten={ten} /> : <GhepMa {...p} dau={dau} ten={ten} ganId={gan?.id ?? null} />;
}

const Nho = ({ ncc, ma, nho, doi }: { ncc: string; ma: string; nho: boolean; doi: (v: boolean) => void }) => <Checkbox checked={nho} onChange={(e) => doi(e.target.checked)}>Lần sau {ncc} ghi tên này thì tự ghép với {ma || 'mã này'}</Checkbox>;

function TaoMa({ dm, d, ncc, dong, xong, dau, ten }: Props & { dau: ReactNode; ten: string }) {
  const { notification } = App.useApp();
  const [nho, datNho] = useState(true);
  const dvt = Object.keys(DON_VI).find((x) => x.toLowerCase() === (d.dvtHoaDon ?? '').toLowerCase());
  const gia = d.donGia ?? 0;
  const f = useBieuMau<typeof QtMatHang, { id: number }>({
    schema: QtMatHang,
    dau: { id: null, ma: '', ten, kho: null as never, dvt: (dvt ?? null) as never, giaVon: gia, giaBan: giaBanGoiY(gia, dm.quyTac.heSoGiaBan), tonToiThieu: null, viTri: '', hoatDong: true },
    duong: '/mat-hang/luu',
    hoiMayChu: true,
    kiemThem: (gt) => {
      const m = dm.matHang.find((x) => x.ma === gt.ma.trim().toUpperCase());
      return { ma: m && CAU.trungMa(m) };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã tạo ${dl.ma}, ${dl.ten}` });
      xong({ matHangId: kq.id, dvt: dl.dvt, nho });
      dong();
    },
  });
  return (
    <HopForm f={f} ten={`${ten} chưa có trong kho`} nut="Tạo mã và dùng cho dòng này" lam="tạo" dong={dong}>
      {dau}
      <Luoi>
        <O f={f} o="kho" nhan="Kho" batBuoc kieu="chon" luaChon={CHON_KHO} khiDoi={(v) => f.dat({ ma: maTiepTheo(dm, v) })} />
        <O f={f} o="ma" nhan="Mã hàng" batBuoc chuan={(s) => s.trim().toUpperCase()} goiY={!f.gt.ma && 'Chọn kho thì tự điền mã tiếp theo'} tot={f.gt.ma !== '' && !f.moiLoi.ma && 'Chưa ai dùng'} />
        <O f={f} o="ten" nhan="Tên hàng" batBuoc rong={2} />
        <O f={f} o="dvt" nhan="Đơn vị tính" batBuoc kieu="chon" luaChon={tuDs(Object.keys(DON_VI))} canhBao={d.dvtHoaDon && f.gt.dvt && f.gt.dvt.toLowerCase() !== d.dvtHoaDon.toLowerCase() && `Hóa đơn ghi ${d.dvtHoaDon.toLowerCase()}`} />
        <O f={f} o="tonToiThieu" nhan="Tồn tối thiểu" kieu="sl" goiY="Dưới mức này sẽ nhắc mua" />
        <O f={f} o="giaBan" nhan="Giá bán" batBuoc kieu="tien" goiY={`Gợi ý từ giá mua ${dinhDangTien(gia)}, sửa sau cũng được`} />
      </Luoi>
      <Nho ncc={ncc} ma={f.gt.ma} nho={nho} doi={datNho} />
    </HopForm>
  );
}

function GhepMa({ dm, d, ncc, dong, xong, dau, ten, ganId }: Props & { dau: ReactNode; ten: string; ganId: number | null }) {
  const gui = useGui();
  const [id, datId] = useState<number | null>(d.matHangId ?? ganId);
  const [nho, datNho] = useState(true);
  const [heSo, datHeSo] = useState<number | null>(null);
  const [bam, datBam] = useState(false);
  const so = useChuSo({ giaTri: heSo, doi: datHeSo, kieu: 'sl' });
  const m = dm.matHang.find((x) => x.id === id);
  const giay = Object.keys(DON_VI).find((x) => x.toLowerCase() === (d.dvtHoaDon ?? '').toLowerCase()) ?? null;
  const co = m ? [m.dvt, ...dm.quyDoi.filter((q) => q.matHangId === m.id).map((q) => q.dvtMua)] : [];
  // Hóa đơn ghi hộp, kho tính theo tờ, và chưa ai khai một hộp bằng mấy tờ.
  const canDoi = m && d.dvtHoaDon && !co.some((x) => x.toLowerCase() === (d.dvtHoaDon ?? '').toLowerCase());
  const mot = (d.dvtHoaDon ?? '').toLowerCase();
  const luu = async () => {
    datBam(true);
    if (!m) return;
    if (!canDoi) xong({ matHangId: m.id, dvt: co.find((x) => x.toLowerCase() === mot) ?? m.dvt, nho });
    else {
      if (!heSo || heSo <= 0) return;
      if (giay) {
        const kq = await gui('/mat-hang/quy-doi', { matHangId: m.id, dvtMua: giay, heSo, giaMua: d.donGia ?? 0 }).catch(() => undefined);
        if (!kq) return;
      }
      xong({ matHangId: m.id, dvt: giay ?? m.dvt, nho });
    }
    dong();
  };
  return (
    <Modal open width={640} title={d.matHangId ? `Đơn vị của ${m?.ten ?? ten}` : `${ten} chưa có trong kho`} onCancel={dong} mask={{ closable: false }} keyboard={false}
      footer={<Flex gap={8} justify="flex-end"><Button onClick={dong}>Hủy</Button><Button type="primary" onClick={() => void luu()}>Ghép và dùng cho dòng này</Button></Flex>}>
      <Flex vertical gap={16} style={{ paddingTop: 8 }}>
        {!d.matHangId && dau}
        {!d.matHangId && (
          <div>
            <label htmlFor="ghep-ma" style={{ display: 'block', marginBottom: 6 }}>Mã hàng trong kho <span aria-hidden style={{ color: '#cf1322' }}>*</span></label>
            <Select id="ghep-ma" style={{ width: '100%' }} showSearch={{ optionFilterProp: 'label' }} placeholder="Gõ mã hoặc tên hàng" options={chonHang(dm.matHang)} value={id ?? undefined} onChange={(v: number) => datId(v)} status={bam && !id ? 'error' : ''} />
            {bam && !id && <Cau>Chọn mã hàng</Cau>}
          </div>
        )}
        {canDoi && m && (
          <div>
            <label htmlFor="he-so" style={{ display: 'block', marginBottom: 6 }}>Hóa đơn ghi {mot}, kho tính theo {m.dvt.toLowerCase()}. 1 {mot} bằng mấy {m.dvt.toLowerCase()}? <span aria-hidden style={{ color: '#cf1322' }}>*</span></label>
            <Input id="he-so" {...so} suffix={m.dvt.toLowerCase()} status={bam && !heSo ? 'error' : ''} style={{ width: 220 }} />
            {bam && !heSo && <Cau>Nhập số lớn hơn 0</Cau>}
            {!giay && <Cau k="canhBao">{`Phần mềm chưa có đơn vị "${d.dvtHoaDon}". Dòng này sẽ tính theo ${m.dvt.toLowerCase()}, nhớ sửa số lượng và đơn giá cho đúng.`}</Cau>}
            {heSo !== null && heSo > 0 && giay && d.soLuong !== null && <Text type="secondary" style={{ display: 'block', marginTop: 6 }}>{dinhDangSoLuong(d.soLuong)} {mot} vào kho là {dinhDangSoLuong(thanhTien(d.soLuong, heSo))} {m.dvt.toLowerCase()}, giá vốn {dinhDangTien(Math.round(((d.donGia ?? 0) * 1000) / heSo))} một {m.dvt.toLowerCase()}.</Text>}
          </div>
        )}
        {d.tenHoaDon && <Nho ncc={ncc} ma={m?.ma ?? ''} nho={nho} doi={datNho} />}
      </Flex>
    </Modal>
  );
}

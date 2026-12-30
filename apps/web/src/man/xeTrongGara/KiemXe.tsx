import { CAU, dinhDangNgay, gioCua } from '@garapro/core';
import { MobileOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Flex, Input, Segmented, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { useGui } from '../../chung/gui.tsx';
import { Bang, BienSo, Cau, Luoi, MAU, The } from '../../chung/hienThi.tsx';
import { bayGio, usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { HopMaQr } from '../chup/HopMaQr.tsx';
import { NutChupBien } from '../chup/docBien.tsx';
import { bienDung, cauRaLuc, O_NHO_KIEM, OXe, useDauKiem, useLanKiem, useXeTrong, type XeTrong } from './chung.tsx';

const { Text } = Typography;
/** Đi một vòng bãi, đánh dấu từng xe. Chưa bấm Xong thì chưa ghi gì vào sổ. */
export function KiemXe() {
  const { homNay } = usePhien();
  const { data } = useXeTrong();
  const queryClient = useQueryClient();
  const dau = useDauKiem(homNay);
  const di = useNavigate();
  const gui = useGui();
  const { modal, notification } = App.useApp();
  const [luc] = useState(bayGio);
  const [go, datGo] = useState('');
  const [loi, datLoi] = useState<string | null>(null);
  const [baoCo, datBaoCo] = useState<string | null>(null);
  const [qr, datQr] = useState(false);
  const lanMoQr = useRef<number | null>(null);
  const daNhan = useRef<number | null>(null);
  const [dang, datDang] = useState(false);
  const lanKiem = useLanKiem(qr, 2000);
  useEffect(() => {
    const moiNhat = lanKiem.data?.[0];
    if (qr && lanMoQr.current !== null && moiNhat && moiNhat.id > lanMoQr.current && daNhan.current !== moiNhat.id) {
      daNhan.current = moiNhat.id;
      localStorage.removeItem(O_NHO_KIEM);
      void queryClient.invalidateQueries({ queryKey: ['xe-trong-gara'] });
      notification.success({ title: 'Đã nhận kết quả kiểm xe', description: `${moiNhat.nguoi} vừa lưu lần kiểm bằng điện thoại.` });
      void di('/xe-trong-gara?muc=kiem');
    }
  }, [di, lanKiem.data, notification, qr, queryClient]);
  if (!data) return null;
  const canTim = data.filter((x) => !x.raTam);
  const daThay = canTim.filter((x) => dau.thay.includes(x.tiepNhanId));
  const khongThay = canTim.filter((x) => dau.khongThay.includes(x.tiepNhanId));
  const chuaDanh = canTim.length - daThay.length - khongThay.length;
  const xeLa = dau.xeLa.filter((b) => !data.some((x) => x.bienSo === b));
  const bGo = bienDung(go);
  const chuaCoGo = Boolean(bGo && !data.some((x) => x.bienSo === bGo));
  const them = (bien: string) => {
    datBaoCo(null);
    const b = bienDung(bien);
    if (!b) return datLoi(CAU.bienSo);
    datLoi(null);
    datGo('');
    const co = data.find((x) => x.bienSo === b);
    if (!co) return dau.themLa(b);
    if (!co.raTam) dau.danh(co.tiepNhanId, true);
    datBaoCo(co.raTam ? `Xe ${b} có trong sổ, đang ghi là ra tạm. Bấm Xe đã về ở danh sách Trong gara.` : `Xe ${b} có trong sổ, đã đánh dấu Có xe.`);
  };
  const tiepNhan = (bienSo: string) => void di(`/tiep-nhan/nhan?bien=${encodeURIComponent(bienSo)}&ve=kiem-xe`);
  const luu = async () => {
    datDang(true);
    const kq = await gui<{ lech: number; khop: number }>('/xe-trong-gara/kiem', { thay: daThay.map((x) => x.tiepNhanId), xeLa });
    datDang(false);
    if (!kq) return;
    dau.xoa();
    notification.success({ title: 'Đã lưu lần kiểm xe', description: kq.lech ? `${kq.khop} xe khớp, ${kq.lech} chỗ lệch cần xử lý.` : `${kq.khop} xe khớp với sổ.` });
    void di('/xe-trong-gara?muc=kiem');
  };
  const xong = () => (chuaDanh ? modal.confirm({ title: `Còn ${chuaDanh} xe chưa đánh dấu`, content: 'Lưu bây giờ thì các xe này ghi là Không thấy.', okText: 'Lưu lần kiểm', cancelText: 'Kiểm tiếp', onOk: luu }) : void luu());
  return (
    <Trang duong={[<Link key="x" to="/xe-trong-gara">Xe trong gara</Link>]} ten="Kiểm xe cuối ngày" phu={`${dinhDangNgay(homNay)}, ${gioCua(luc)}. Đi một vòng xưởng, đánh dấu từng xe. Kiểm nhiều lần trong ngày đều được`}
      nut={<><Button icon={<MobileOutlined aria-hidden />} onClick={() => { void lanKiem.refetch().then((kq) => { lanMoQr.current = kq.data ? kq.data[0]?.id ?? 0 : null; daNhan.current = null; datQr(true); }); }}>Kiểm bằng điện thoại</Button><Button type="primary" loading={dang} onClick={xong}>Xong, xem chỗ lệch</Button></>}>
      <Luoi cot={4}>
        <The ten="Trong sổ" so={`${data.length} xe`} phu={data.length > canTim.length ? `Gồm ${data.length - canTim.length} xe đang ra tạm` : 'Không có xe nào ra tạm'} />
        <The ten="Đã thấy ngoài bãi" so={`${daThay.length} xe`} phu="Khớp với sổ" mau={MAU.xanh} />
        <The ten="Không thấy" so={`${khongThay.length} xe`} phu={khongThay.length ? 'Cần xem lại' : chuaDanh ? `Còn ${chuaDanh} xe chưa đánh dấu` : ''} {...(khongThay.length ? { mau: MAU.do } : {})} />
        <The ten="Ngoài bãi, chưa có trong sổ" so={`${xeLa.length} xe`} phu={xeLa.length ? 'Cần xem lại' : ''} {...(xeLa.length ? { mau: MAU.do } : {})} />
      </Luoi>
      <Card title="Xe trong sổ">
        <Bang<XeTrong> dataSource={data} rowKey="tiepNhanId" locale={{ emptyText: 'Không có xe nào trong gara' }}
          columns={[
            { title: 'Xe', render: (_, x) => <OXe x={x} /> },
            { title: 'Ngoài bãi', render: (_, x) => (x.raTam ? <Text type="secondary">Không cần tìm</Text> : (
              <Segmented<'co' | 'khong'> aria-label={`Xe ${x.bienSo} ngoài bãi`} value={(dau.thay.includes(x.tiepNhanId) ? 'co' : dau.khongThay.includes(x.tiepNhanId) ? 'khong' : null) as never} onChange={(v) => dau.danh(x.tiepNhanId, v === 'co')} options={[{ value: 'co', label: 'Có xe' }, { value: 'khong', label: 'Không thấy' }]} />
            )) },
            { title: 'Ghi chú', render: (_, x) => (x.raTam ? <span style={{ color: MAU.cam }}>{cauRaLuc(x.raTam, homNay)}</span> : dau.thay.includes(x.tiepNhanId) ? <span style={{ color: MAU.xanh }}>Khớp</span> : dau.khongThay.includes(x.tiepNhanId) ? <span style={{ color: MAU.do }}>Có trong sổ mà không thấy xe</span> : <Text type="secondary">Chưa đánh dấu</Text>) },
          ]} />
      </Card>
      <Card title="Xe thấy ngoài bãi mà không có trong danh sách trên">
        <Flex vertical gap={12}>
          <Flex gap={12} align="center" wrap>
            <Input aria-label="Biển số xe lạ" placeholder="Gõ biển số" value={go} status={loi ? 'error' : ''} onChange={(e) => { datGo(e.target.value.toUpperCase()); datLoi(null); }} onPressEnter={() => them(go)} style={{ width: 220 }} />
            <Button icon={<PlusOutlined aria-hidden />} onClick={() => them(go)}>Thêm</Button>
            {chuaCoGo && bGo && <Button type="primary" onClick={() => tiepNhan(bGo)}>Cho vào tiếp nhận xe</Button>}
            <NutChupBien xong={(b) => { datGo(b); datBaoCo(null); datLoi(null); }} />
          </Flex>
          {loi && <Cau>{loi}</Cau>}
          {baoCo && <Cau k="tot">{baoCo}</Cau>}
          {xeLa.map((b) => (
            <Flex key={b} gap={12} align="center" wrap>
              <BienSo so={b} />
              <span style={{ color: MAU.do }}>Chưa có phiếu nhận xe</span>
              <Button type="primary" size="small" onClick={() => tiepNhan(b)}>Tiếp nhận xe</Button>
              <Button type="link" size="small" style={{ padding: 0 }} aria-label={`Bỏ xe ${b}`} onClick={() => dau.boLa(b)}>Bỏ</Button>
            </Flex>
          ))}
        </Flex>
      </Card>
      {qr && <HopMaQr viec="kiem_xe" ten="Kiểm xe bằng điện thoại" buoc={['Nối điện thoại vào Wi-Fi của gara.', 'Mở máy ảnh, quét mã này.', 'Đi quanh bãi, bấm Có xe cho từng xe rồi lưu.']} dong={() => datQr(false)} />}
    </Trang>
  );
}

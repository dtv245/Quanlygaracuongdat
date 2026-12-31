import { congThang, cuoiThang, dauThang, dinhDangLuc, dinhDangLucDu, dinhDangNgayNgan, dinhDangSo, dinhDangThang, dinhDangTien, thangCua, vietThang } from '@garapro/core';
import { CheckCircleFilled, CloseCircleFilled, PrinterOutlined, ReloadOutlined, RobotOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Flex, Select, Table, Tabs, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { hoi, lay } from '../../chung/api.ts';
import { chonQuy, useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { useTinhTrangAi } from '../../chung/oAi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { HopKhoiPhuc, useSaoLuu } from '../../khung/SaoLuu.tsx';
import { useTroLy } from '../../khung/troLy.tsx';
import { ChonThang } from '../quy/QuyTien.tsx';

const { Text } = Typography;
const MAN = [{ key: '/bao-cao', label: 'Lãi lỗ' }, { key: '/bao-cao/thu-chi', label: 'Thu chi' }, { key: '/bao-cao/kiem-tra', label: 'Kiểm tra sổ sách' }];
function TrangBaoCao({ man, ten, phu, nut, children }: { man: string; ten: string; phu: string; nut?: ReactNode; children: ReactNode }) {
  const di = useNavigate();
  return <Trang duong={['Báo cáo']} ten={ten} phu={phu} nut={nut}><Tabs activeKey={man} items={MAN} onChange={(k) => void di(k)} style={{ marginBottom: -16 }} />{children}</Trang>;
}
const soVoi = (doi: string | null, truoc: string) => (doi === null ? `${truoc.replace('t', 'T')} chưa có số` : doi === '0%' ? `Bằng ${truoc}` : `${doi} so với ${truoc}`);
const MauDoi = ({ doi }: { doi: string | null }) => (doi === null ? <Text type="secondary">Chưa có số</Text> : <>{doi}</>);
function useThangChon(): [string, (t: string) => void] {
  const { homNay } = usePhien();
  const [q, datQ] = useSearchParams();
  return [q.get('thang') ?? thangCua(homNay), (t) => datQ((cu) => { const m = new URLSearchParams(cu); m.set('thang', t); return m; }, { replace: true })];
}

/** Nhắc lần sao lưu gần nhất ngay dưới báo cáo tháng, vì cuối tháng là lúc nên cất một bản. */
function KhungSaoLuu() {
  const { data } = useSaoLuu();
  const { laChu } = usePhien();
  const [mo, datMo] = useState(false);
  return (
    <Card title="Sao lưu dữ liệu">
      <Flex justify="space-between" align="center" gap={16} wrap>
        <Text>{data?.ganNhat ? `Lần sao lưu gần nhất: ${dinhDangLucDu(data.ganNhat)}.` : 'Chưa sao lưu lần nào.'} Tải file dữ liệu về để cất giữ, hoặc khôi phục khi đổi máy.</Text>
        <Flex gap={8}>{laChu && <Button onClick={() => datMo(true)}>Khôi phục từ file</Button>}<Button href="/api/sao-luu/tai-ve" disabled={!data?.coTheSaoLuu}>Tải bản sao lưu</Button></Flex>
      </Flex>
      <Alert type="warning" showIcon message="File sao lưu mới không có mật khẩu. Ai có file có thể đọc dữ liệu gara; hãy cất file ở nơi an toàn." style={{ marginTop: 12 }} />
      {mo && <HopKhoiPhuc dong={() => datMo(false)} />}
    </Card>
  );
}

/** Mở trợ lý với câu hỏi sẵn. Tắt AI thì không hiện nút. */
function HoiThem({ cau, nut }: { cau: string; nut: string }) {
  const { hoi: hoiTroLy } = useTroLy();
  return useTinhTrangAi() === 'san_sang' ? <div style={{ marginTop: 12 }}><Button icon={<RobotOutlined aria-hidden />} onClick={() => hoiTroLy(cau)}>{nut}</Button></div> : null;
}

// ---------- Lãi lỗ
export type LaiLoBc = { thang: string; thangTruoc: string; doanhThu: number; giaVon: number; chiPhi: number; luong: number; laiRong: number; doiLai: string | null; dong: { ma: string; ten: string; nay: number; truoc: number; doi: string | null; dam?: boolean }[]; giaiThich: string; khachNo: number };
export const useLaiLo = (thang: string) => useQuery({ queryKey: ['bao-cao', 'lai-lo', thang], queryFn: () => lay<LaiLoBc>(hoi('/bao-cao/lai-lo', { thang })), placeholderData: (cu) => cu });
export function BaoCaoLaiLo() {
  const [thang, datThang] = useThangChon();
  const { data: d } = useLaiLo(thang);
  const truoc = vietThang(congThang(thang, -1));
  const so = (n: number | undefined) => dinhDangTien(n ?? 0);
  return (
    <TrangBaoCao man="/bao-cao" ten="Báo cáo lãi lỗ" phu={`${dinhDangThang(thang)}, so với ${dinhDangThang(congThang(thang, -1)).toLowerCase()}`}
      nut={<><ChonThang thang={thang} doi={datThang} /><Button href={`/api${hoi('/bao-cao/lai-lo/excel', { thang })}`}>Xuất Excel</Button><Button icon={<PrinterOutlined aria-hidden />} onClick={() => window.open(`/in/lai-lo/${thang}`, '_blank')}>In báo cáo</Button></>}>
      <Luoi cot={4}>
        <The ten="Doanh thu" so={so(d?.doanhThu)} phu="Dịch vụ và phụ tùng" />
        <The ten="Giá vốn" so={so(d?.giaVon)} phu="Vật tư, phụ tùng" mau={MAU.cam} />
        <The ten="Vận hành và lương" so={so((d?.chiPhi ?? 0) + (d?.luong ?? 0))} phu="Điện nước, chi xưởng, lương" mau={MAU.do} />
        <The ten="Lợi nhuận ròng" so={so(d?.laiRong)} phu={soVoi(d?.doiLai ?? null, truoc)} mau={(d?.laiRong ?? 0) < 0 ? MAU.do : MAU.xanh} />
      </Luoi>
      <Vung ten="Kết quả kinh doanh" phai={<Text type="secondary">Đơn vị: đồng</Text>}>
        <Bang<LaiLoBc['dong'][number]> rowKey="ma" loading={!d} dataSource={d?.dong}
          columns={[
            { title: 'Khoản mục', render: (_, x) => (x.dam ? <b>{x.ten}</b> : x.ten) },
            { title: vietThang(thang).replace('t', 'T'), align: 'right', render: (_, x) => <span style={{ fontWeight: x.dam ? 600 : undefined }}>{dinhDangSo(x.nay)}</span> },
            { title: truoc.replace('t', 'T'), align: 'right', render: (_, x) => <span style={{ fontWeight: x.dam ? 600 : undefined }}>{dinhDangSo(x.truoc)}</span> },
            { title: 'Thay đổi', align: 'right', render: (_, x) => <MauDoi doi={x.doi} /> },
          ]} />
      </Vung>
      <Card title="Vì sao lãi thay đổi"><Text>{d?.giaiThich}{(d?.khachNo ?? 0) > 0 && ` Cần chú ý: ${so(d?.khachNo)} khách còn nợ đã tính vào doanh thu nhưng chưa thu được tiền.`}</Text><HoiThem cau={`Vì sao lãi ${vietThang(thang)} thay đổi so với ${truoc}?`} nut="Hỏi thêm về báo cáo" /></Card>
      <KhungSaoLuu />
    </TrangBaoCao>
  );
}

// ---------- Thu chi
type DongNhom = { ma: string; ten: string; nhom: string; nay: number; truoc: number; doi: string | null };
type TongNhom = { nay: number; truoc: number; doi: string | null };
export type ThuChiBc = { thang: string; thangTruoc: string; dauKy: number; cuoiKy: number; khac: number; khop: boolean; thu: DongNhom[]; chi: DongNhom[]; tongThu: TongNhom; tongChi: TongNhom; giaiThich: string };
export const useThuChiBc = (thang: string, quyId: number | null) => useQuery({ queryKey: ['bao-cao', 'thu-chi', thang, quyId], queryFn: () => lay<ThuChiBc>(hoi('/bao-cao/thu-chi', { thang, quyId })), placeholderData: (cu) => cu });
export function BaoCaoThuChi() {
  const [thang, datThang] = useThangChon();
  const [q, datQ] = useSearchParams();
  const { data: dm } = useDanhMuc();
  const quyId = Number(q.get('quy')) || null;
  const { data: d } = useThuChiBc(thang, quyId);
  const [n, truoc] = [vietThang(thang), vietThang(congThang(thang, -1))];
  const tenQuy = dm?.quy.find((x) => x.id === quyId)?.ten ?? 'Mọi quỹ';
  const doi = d ? d.cuoiKy - d.dauKy : 0;
  const so = (x: number | undefined) => dinhDangTien(x ?? 0);
  const bang = (ten: string, ds: DongNhom[] | undefined, t: TongNhom | undefined) => (
    <Vung ten={ten} phai={<Text type="secondary">Bấm vào nhóm để xem từng phiếu</Text>}>
      <Bang<DongNhom> rowKey="ma" loading={!d} dataSource={ds} locale={{ emptyText: 'Không có khoản nào' }}
        columns={[
          { title: 'Nhóm', render: (_, x) => <Link to={hoi('/quy-tien/thu-chi', { tu: dauThang(thang), den: cuoiThang(thang), nhom: x.nhom, quy: quyId, tim: x.ten === x.nhom ? null : x.ten.toLowerCase() })}>{x.ten}</Link> },
          { title: n.replace('t', 'T'), align: 'right', render: (_, x) => dinhDangSo(x.nay) },
          { title: truoc.replace('t', 'T'), align: 'right', render: (_, x) => dinhDangSo(x.truoc) },
          { title: 'Thay đổi', align: 'right', render: (_, x) => <MauDoi doi={x.doi} /> },
        ]}
        summary={() => t && (
          <Table.Summary.Row>
            {['Tổng', dinhDangSo(t.nay), dinhDangSo(t.truoc), t.doi ?? 'Chưa có số'].map((o, i) => <Table.Summary.Cell key={['ten', 'nay', 'truoc', 'doi'][i]} index={i} align={i ? 'right' : 'left'}><b>{o}</b></Table.Summary.Cell>)}
          </Table.Summary.Row>
        )} />
    </Vung>
  );
  return (
    <TrangBaoCao man="/bao-cao/thu-chi" ten="Báo cáo thu chi" phu={`Tiền thật vào ra trong ${n}/${thang.slice(0, 4)}, so với ${truoc}/${congThang(thang, -1).slice(0, 4)}`}
      nut={
        <>
          <ChonThang thang={thang} doi={datThang} />
          <Select allowClear placeholder="Mọi quỹ" aria-label="Lọc quỹ" value={quyId ?? undefined} options={chonQuy(dm?.quy ?? [])} onChange={(v) => datQ((cu) => { const m = new URLSearchParams(cu); if (v) m.set('quy', String(v)); else m.delete('quy'); return m; }, { replace: true })} style={{ width: 160 }} />
          <Button href={`/api${hoi('/bao-cao/thu-chi/excel', { thang, quyId })}`}>Xuất Excel</Button>
          <Button icon={<PrinterOutlined aria-hidden />} onClick={() => window.open(hoi(`/in/bao-cao-thu-chi/${thang}`, { quy: quyId }), '_blank')}>In</Button>
        </>
      }>
      {d && !d.khop && <Alert type="error" showIcon title="Đầu tháng cộng thu trừ chi không bằng cuối tháng" description={<>Sổ quỹ có dòng không gắn với phiếu nào. <Link to="/bao-cao/kiem-tra">Mở Kiểm tra sổ sách</Link></>} />}
      <Luoi cot={4}>
        <The ten="Đầu tháng" so={so(d?.dauKy)} phu={`${tenQuy}, ${dinhDangNgayNgan(dauThang(thang))}`} />
        <The ten="Tổng thu" so={so(d?.tongThu.nay)} phu={soVoi(d?.tongThu.doi ?? null, truoc)} mau={MAU.xanh} />
        <The ten="Tổng chi" so={so(d?.tongChi.nay)} phu={soVoi(d?.tongChi.doi ?? null, truoc)} mau={MAU.do} />
        <The ten="Cuối tháng" so={so(d?.cuoiKy)} phu={`${doi < 0 ? 'Giảm' : 'Tăng'} ${dinhDangTien(Math.abs(doi))}${d?.khac ? `, có ${dinhDangTien(Math.abs(d.khac))} ${d.khac > 0 ? 'chuyển vào hoặc số dư ban đầu' : 'chuyển đi'}` : ''}`} />
      </Luoi>
      {bang('Tiền thu theo nhóm', d?.thu, d?.tongThu)}
      {bang('Tiền chi theo nhóm', d?.chi, d?.tongChi)}
      <Card title="Vì sao tiền chi thay đổi"><Text>{d?.giaiThich}</Text><HoiThem cau={`Tiền chi ${vietThang(thang)} thay đổi vì những khoản nào?`} nut="Hỏi thêm về thu chi" /></Card>
    </TrangBaoCao>
  );
}

// ---------- Kiểm tra sổ sách
type MucKiem = { ma: string; ten: string; khop: boolean; ketQua: string; chiTiet: string; chan: boolean; nut?: { ten: string; duong: string } };
export function KiemTraSo() {
  const di = useNavigate();
  const { data: d, isFetching, refetch } = useQuery({ queryKey: ['bao-cao', 'kiem-tra'], queryFn: () => lay<{ luc: number; muc: MucKiem[] }>('/bao-cao/kiem-tra') });
  const sai = (d?.muc ?? []).filter((m) => !m.khop).length;
  return (
    <TrangBaoCao man="/bao-cao/kiem-tra" ten="Kiểm tra sổ sách" phu={`Chạy tự động trước khi chốt sổ. ${d ? `Lần gần nhất ${dinhDangLuc(d.luc).split(', ').toReversed().join(', ')}` : ''}`} nut={<Button icon={<ReloadOutlined aria-hidden />} loading={isFetching} onClick={() => void refetch()}>Kiểm tra lại</Button>}>
      <Luoi cot={3}>
        <The ten="Đã kiểm tra" so={`${d?.muc.length ?? 0} mục`} phu="Toàn bộ dữ liệu" />
        <The ten="Khớp" so={`${(d?.muc.length ?? 0) - sai} mục`} phu="Không cần làm gì" mau={MAU.xanh} />
        <The ten="Cần xử lý" so={`${sai} mục`} phu="Nên xong trước khi chốt" mau={sai ? MAU.cam : undefined} />
      </Luoi>
      <Card>
        <Bang<MucKiem> rowKey="ma" loading={!d} dataSource={d?.muc}
          columns={[
            { title: 'So sánh', render: (_, m) => <b>{m.ten}</b> },
            { title: 'Kết quả', render: (_, m) => <span style={{ color: m.khop ? MAU.xanh : m.chan || m.ma === 'da_chot' ? MAU.do : MAU.cam, whiteSpace: 'nowrap' }}>{m.khop ? <CheckCircleFilled aria-hidden /> : <CloseCircleFilled aria-hidden />} {m.ketQua}</span> },
            { title: 'Chi tiết', dataIndex: 'chiTiet' },
            { title: '', align: 'right', render: (_, m) => m.nut && <Button size="small" onClick={() => void di(m.nut?.duong ?? '')}>{m.nut.ten}</Button> },
          ]} />
      </Card>
    </TrangBaoCao>
  );
}

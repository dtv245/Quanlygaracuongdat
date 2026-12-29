import { CACH_SUA_HTML, type CachSuaHtml, CAU_DU_LIEU, dinhDangLuc, dinhDangNgay, dinhDangSoLuong, dinhDangTien, type DongSoSanh, khopTim, type MucHtml, QtChuyenHtml, soVoiHtml } from '@garapro/core';
import { CheckCircleFilled, FileTextOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Flex, Input, Select, Typography } from 'antd';
import { useRef, useState } from 'react';
import { guiTho, hoi, lay, LoiApi } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { Bang, Cau, cotTien, Dong, KhoiKq, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';

const { Text } = Typography;
type Doc = { muc: MucHtml[]; tong: { quy: number; phaiThu: number; phaiTra: number; soMon: number }; quy: { ten: string; soDu: number }[]; tamUng: { ten: string; soTien: number }[]; soNhanVien: number; daChuyen: { luc: number; nguoi: string; tenTep: string } | null; phieuKhac: string[] };
type PhieuCu = { id: number; loai: 'quy' | 'mua' | 'ban' | 'bao_gia'; so: string; ngay: string | null; doiTuong: string; noiDung: string; soTien: number; thanhToan: string; chiTiet: string[] };
type CuDs = { lan: { luc: number; nguoi: string; tenTep: string; ngay: string; tong: Doc['tong'] } | null; ds: PhieuCu[] };

function ChonTep({ nut, nhan, chon, dang }: { nut: string; nhan: string; chon: (ten: string, nd: string) => void; dang?: boolean }) {
  const o = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button icon={<FileTextOutlined aria-hidden />} loading={dang} onClick={() => o.current?.click()}>{nut}</Button>
      <input ref={o} type="file" hidden accept=".json,application/json" aria-label={nhan} onChange={(e) => { const t = e.target.files?.[0]; e.target.value = ''; if (t) void t.text().then((nd) => chon(t.name, nd)); }} />
    </>
  );
}

export function DuLieuCu() {
  const { laChu } = usePhien();
  return <Flex vertical gap={16}>{laChu && <Chuyen />}<SoSanh /><TraCuu /></Flex>;
}

// ---------- Chuyển dữ liệu
function Chuyen() {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const [doc, datDoc] = useState<Doc | null>(null);
  const [loiTep, datLoiTep] = useState<string | null>(null);
  const [dang, datDang] = useState(false);
  const f = useBieuMau<typeof QtChuyenHtml, { quy: number; phaiThu: number; phaiTra: number; soMon: number; soPhieuCu: number }>({
    schema: QtChuyenHtml,
    dau: { noiDung: '', tenTep: '', ngay: homNay, sua: {} },
    duong: '/chuyen-html',
    kiemThem: (gt) => ({ noiDung: loiTep ?? undefined, ngay: gt.ngay > homNay && 'Chọn từ hôm nay trở về trước', ...(doc && gt.noiDung ? Object.fromEntries(doc.muc.flatMap((m) => m.loi.map((l) => [l.khoa, l.cau]))) : {}) }),
    xong: (kq) => {
      notification.success({ duration: 0, title: 'Đã chuyển dữ liệu, số khớp bản cũ', description: `Quỹ ${dinhDangTien(kq.quy)}, ${kq.soMon} mặt hàng còn tồn, khách nợ ${dinhDangTien(kq.phaiThu)}, nợ nhà cung cấp ${dinhDangTien(kq.phaiTra)}. ${kq.soPhieuCu} phiếu cũ xem ở dưới.` });
      f.datLai({ noiDung: '', tenTep: '', ngay: homNay, sua: {} });
      datDoc(null);
    },
  });
  const docThu = async (noiDung: string, sua: Record<string, CachSuaHtml>) => {
    datDang(true);
    datLoiTep(null);
    try {
      datDoc(await guiTho<Doc>('/chuyen-html/doc', { noiDung, sua }));
    } catch (e) {
      datDoc(null);
      datLoiTep(e instanceof LoiApi ? (e.nd.loi?.tep ?? e.message) : CAU_DU_LIEU.saiCauTruc);
      f.cham('noiDung');
    } finally {
      datDang(false);
    }
  };
  const sua = (f.gt.sua ?? {}) as Record<string, CachSuaHtml>;
  const chonCach = (khoa: string, cach: CachSuaHtml) => { const moi = { ...sua, [khoa]: cach }; f.dat({ sua: moi }); void docThu(f.gt.noiDung, moi); };
  const conLoi = doc?.muc.reduce((t, m) => t + m.loi.length, 0) ?? 0;
  return (
    <Vung ten="Chuyển dữ liệu từ bản HTML cũ">
      <Flex vertical gap={16}>
        <Text>Dùng một lần. Trong file HTML bấm Sao lưu để lấy file .json, rồi đưa vào đây. Số dư quỹ, tồn kho và nợ còn lại thành số đầu kỳ. Phiếu cũ giữ để tra cứu, không tính vào báo cáo mới.</Text>
        <KhungLoi f={f} lam="chuyển" />
        <Luoi>
          <O f={f} o="noiDung" nhan="File sao lưu của bản cũ" batBuoc tot={doc && !loiTep && 'Đúng cấu trúc GaraPro'} con={() => <Flex gap={12} align="center" wrap><ChonTep nut="Chọn file .json" nhan="Chọn file sao lưu của bản HTML" dang={dang} chon={(ten, nd) => { f.dat({ noiDung: nd, tenTep: ten, sua: {} }); void docThu(nd, {}); }} />{f.gt.tenTep && <Text>{f.gt.tenTep}</Text>}</Flex>} />
          <O f={f} o="ngay" nhan="Ngày bắt đầu dùng phần mềm mới" batBuoc kieu="ngay" goiY="Số đầu kỳ ghi vào ngày này" />
        </Luoi>
        {doc && (
          <>
            <Bang<MucHtml> rowKey="ma" dataSource={doc.muc} scroll={{}}
              columns={[
                { title: 'Phần dữ liệu', dataIndex: 'ten' }, { title: 'Số dòng', align: 'right', dataIndex: 'soDong' }, { title: 'Đọc được', align: 'right', dataIndex: 'docDuoc' },
                {
                  title: 'Kết quả',
                  render: (_, m) => m.loi.length ? (
                    <Flex vertical gap={8}>
                      <Text style={{ color: MAU.do }}>Còn {m.loi.length} dòng lỗi</Text>
                      {m.loi.map((l) => <Flex key={l.khoa} gap={8} align="center" wrap><Cau>{l.cau}</Cau>{l.cach.map((c) => <Button key={c} size="small" onClick={() => chonCach(l.khoa, c)}>{CACH_SUA_HTML[c]}</Button>)}</Flex>)}
                    </Flex>
                  ) : <Text style={{ color: MAU.xanh }}>Đủ{{ quy: `, tổng quỹ ${dinhDangTien(doc.tong.quy)}`, kho: `, ${doc.tong.soMon} món còn tồn`, no: `, khách nợ ${dinhDangTien(doc.tong.phaiThu)}, nợ nhà cung cấp ${dinhDangTien(doc.tong.phaiTra)}` }[m.ma as 'quy'] ?? ''}</Text>,
                },
              ]} />
            {doc.tamUng.length > 0 && <Cau k="canhBao">{`Bản cũ đang ghi tạm ứng: ${doc.tamUng.map((x) => `${x.ten} ${dinhDangTien(x.soTien)}`).join(', ')}. Phần mềm mới không lấy số này. Trả xong lương tháng này ở bản cũ rồi hãy chuyển.`}</Cau>}
            {doc.phieuKhac.length > 0 && <Cau>{`Phần mềm đã có phiếu khác, ví dụ ${doc.phieuKhac.join(', ')}. Chuyển vào nữa thì số bị cộng hai lần.`}</Cau>}
            {doc.daChuyen && <Cau k="canhBao">{`${doc.daChuyen.nguoi} đã chuyển file ${doc.daChuyen.tenTep} lúc ${dinhDangLuc(doc.daChuyen.luc)}. Chuyển lại thì thay số cũ, không cộng thêm.`}</Cau>}
            {!conLoi && <KhoiKq><Flex gap={8}><CheckCircleFilled style={{ color: MAU.xanh }} />Sẵn sàng chuyển, file cũ vẫn giữ nguyên</Flex></KhoiKq>}
          </>
        )}
        <Flex justify="flex-end"><Button type="primary" loading={f.dangGui} disabled={!doc} onClick={() => void f.gui()}>Chuyển dữ liệu</Button></Flex>
      </Flex>
    </Vung>
  );
}

// ---------- Chạy song song: mỗi tối so một lần
function SoSanh() {
  const [kq, datKq] = useState<{ ten: string; so: ReturnType<typeof soVoiHtml> } | null>(null);
  const [loi, datLoi] = useState<string | null>(null);
  const so = async (ten: string, noiDung: string) => {
    datLoi(null);
    try {
      datKq({ ten, so: await guiTho('/chuyen-html/so', { noiDung }) });
    } catch (e) {
      datKq(null);
      datLoi(e instanceof LoiApi ? (e.nd.loi?.tep ?? e.message) : CAU_DU_LIEU.saiCauTruc);
    }
  };
  const muc = kq && ([['Quỹ tiền', kq.so.quy, dinhDangTien], ['Tồn kho', kq.so.kho, dinhDangSoLuong], ['Khách nợ', kq.so.phaiThu, dinhDangTien], ['Nợ nhà cung cấp', kq.so.phaiTra, dinhDangTien]] as const);
  const lech = muc?.flatMap(([ten, m, viet]) => m.lech.map((d: DongSoSanh) => ({ khoa: `${ten} ${d.ten}`, muc: ten, ten: d.ten, cu: viet(d.cu), moi: viet(d.moi), chenh: viet(d.moi - d.cu) }))) ?? [];
  return (
    <Vung ten="So với bản HTML khi chạy song song">
      <Flex vertical gap={16}>
        <Text>Trong bảy ngày đầu, nhập cả hai bên. Mỗi tối bấm Sao lưu ở bản HTML rồi đưa file vào đây để so. Chỉ so, không ghi gì.</Text>
        <Flex gap={12} align="center" wrap><ChonTep nut="Chọn file của tối nay" nhan="Chọn file để so sánh" chon={(ten, nd) => void so(ten, nd)} />{kq && <Text>{kq.ten}</Text>}</Flex>
        {loi && <Cau>{loi}</Cau>}
        {muc && (
          <>
            <Luoi cot={4}>{muc.map(([ten, m, viet]) => <KhoiKq key={ten} sai={m.lech.length > 0}><b>{ten}</b><Dong a="Bản HTML" b={viet(m.cu)} /><Dong a="Phần mềm mới" b={viet(m.moi)} /><Cau k={m.lech.length ? 'loi' : 'tot'}>{m.lech.length ? `Lệch ${m.lech.length} chỗ` : 'Khớp'}</Cau></KhoiKq>)}</Luoi>
            {lech.length > 0 && <Bang rowKey="khoa" dataSource={lech} columns={[{ title: 'Phần', dataIndex: 'muc' }, { title: 'Ở đâu', dataIndex: 'ten' }, { title: 'Bản HTML', align: 'right', dataIndex: 'cu' }, { title: 'Phần mềm mới', align: 'right', dataIndex: 'moi' }, { title: 'Chênh', align: 'right', render: (_, d) => <b style={{ color: MAU.do }}>{d.chenh}</b> }]} />}
          </>
        )}
      </Flex>
    </Vung>
  );
}

// ---------- Phiếu cũ
const LOAI = { quy: 'Sổ quỹ', mua: 'Mua hàng', ban: 'Bán hàng', bao_gia: 'Báo giá' };
function TraCuu() {
  const [loai, datLoai] = useState<string>();
  const [tim, datTim] = useState('');
  const { data } = useQuery({ queryKey: ['phieu-cu', loai], queryFn: () => lay<CuDs>(hoi('/chuyen-html/phieu-cu', { loai })) });
  if (!data?.lan) return null;
  return (
    <Vung ten="Phiếu của bản cũ" phai={<Text type="secondary">Chuyển ngày {dinhDangNgay(data.lan.ngay)}, chỉ để tra cứu</Text>}>
      <Flex gap={12} wrap style={{ marginBottom: 16 }}>
        <Input allowClear placeholder="Tìm mã phiếu, khách, nội dung" aria-label="Tìm phiếu cũ" value={tim} onChange={(e) => datTim(e.target.value)} style={{ width: 280 }} />
        <Select allowClear placeholder="Mọi loại" aria-label="Loại phiếu cũ" value={loai} onChange={datLoai} style={{ width: 160 }} options={Object.entries(LOAI).map(([value, label]) => ({ value, label }))} />
      </Flex>
      <Bang<PhieuCu> dataSource={data.ds.filter((p) => khopTim(`${p.so} ${p.doiTuong} ${p.noiDung}`, tim))} pagination={{ pageSize: 20, hideOnSinglePage: true, showSizeChanger: false }}
        columns={[
          { title: 'Ngày', render: (_, p) => (p.ngay ? dinhDangNgay(p.ngay) : '') }, { title: 'Loại', render: (_, p) => LOAI[p.loai] }, { title: 'Mã cũ', dataIndex: 'so' },
          { title: 'Đối tượng', dataIndex: 'doiTuong' }, { title: 'Nội dung', render: (_, p) => <div style={{ maxWidth: 360 }}>{p.chiTiet.length ? p.chiTiet.map((c) => <div key={c}>{c}</div>) : p.noiDung}</div> },
          cotTien('Số tiền', (p) => p.soTien), { title: 'Thanh toán', dataIndex: 'thanhToan' },
        ]} />
    </Vung>
  );
}

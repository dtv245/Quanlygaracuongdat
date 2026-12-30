import { cong, dinhDangLuc, dinhDangTien, MUC_NHOM, thangCua } from '@garapro/core';
import { LockOutlined, PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Dropdown, Empty, Flex, Select, Tag, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { hoi, lay } from '../../chung/api.ts';
import { chonQuy, type NhomThuChi, type Quy, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { OThang } from '../../chung/oNgay.tsx';
import { OCauAi, useAi } from '../../chung/oAi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import type { PhieuDien } from '../../khung/troLy.tsx';
import { DUONG_CHI, duongDienPhieu, lucPhieu } from '../thuChi/chung.tsx';
import { FormChuyen, FormNhom, FormQuy, FormSuaQuy, FormSuaSoDu, HopHuy } from './form.tsx';

type DongTien = { id: number; ngay: string; luc: number; quy: string; loaiQuy: Quy['loai']; soTien: number; dienGiai: string; ctLoai: string; ctId: number; ctSo: string; phieu: string | null; phieuId: number | null; daHuy: boolean };

export const TheQuy = ({ ten, loai }: { ten: string; loai: Quy['loai'] }) => <Tag color={loai === 'tien_mat' ? 'green' : 'blue'} style={{ margin: 0 }}>{ten}</Tag>;

export function ChonThang({ thang, doi }: { thang: string; doi: (t: string) => void }) {
  return <OThang aria-label="Chọn tháng" allowClear={false} giaTri={thang} doi={(v) => v && doi(v)} style={{ width: 160 }} />;
}

export function QuyTien() {
  const { homNay, laChu } = usePhien();
  const { data: dm } = useDanhMuc();
  const [thang, datThang] = useState(thangCua(homNay));
  const [quyId, datQuyId] = useState<number | null>(null);
  const { data } = useQuery({ queryKey: ['dong-tien', thang, quyId], queryFn: () => lay<{ dauKy: number; dong: DongTien[] }>(hoi('/quy/dong-tien', { thang, quyId })) });
  const [mo, datMo] = useState<'quy' | 'chuyen' | null>(null);
  const [sua, datSua] = useState<Quy | null>(null);
  const [suaDu, datSuaDu] = useState<Quy | null>(null);
  const [huy, datHuy] = useState<DongTien | null>(null);
  const di = useNavigate();
  const ai = useAi<PhieuDien>('dien-phieu');
  if (!dm) return null;
  const { quy } = dm;
  const theo = (loai: Quy['loai']) => quy.filter((q) => q.loai === loai);
  const du = (ds: Quy[]) => cong(ds, (q) => q.soDu);
  const nganHang = theo('ngan_hang');
  // Một lần chuyển quỹ có hai dòng, hủy từ dòng nào cũng là hủy cả lần chuyển.
  const dongChuyen = huy ? (data?.dong ?? []).filter((d) => d.ctLoai === 'chuyen_quy' && d.ctId === huy.ctId) : [];
  return (
    <Trang ten="Quỹ tiền" 
      nut={
        <>
          {!laChu && <Link to="/chot-so"><Button icon={<LockOutlined aria-hidden />}>Chốt sổ hôm nay</Button></Link>}
          <Link to="/quy-tien/thu-chi"><Button>Sổ thu chi</Button></Link>
          <Link to="/quy-tien/dinh-ky"><Button>Khoản chi định kỳ</Button></Link>
          <Link to="/quy-tien/nhom"><Button>Nhóm thu, nhóm chi</Button></Link>
          <Button onClick={() => datMo('quy')} icon={<PlusOutlined aria-hidden />}>Thêm quỹ</Button>
          <Button disabled={quy.length < 2} onClick={() => datMo('chuyen')}>Chuyển tiền giữa các quỹ</Button>
          <Dropdown disabled={!quy.length} trigger={['click']} menu={{ items: [{ key: 'thu', label: 'Thu tiền' }, { key: 'chi', label: 'Chi tiền' }], onClick: ({ key }) => void di(key === 'thu' ? '/quy-tien/thu-chi?thu=1' : DUONG_CHI) }}><Button type="primary">Ghi thu chi</Button></Dropdown>
        </>
      }>
      <OCauAi ten="Viết một câu, AI điền phiếu" vd="chiều nay trả tiền cơm thợ 350k tiền mặt" nut="Điền phiếu" dang={ai.dang} loi={ai.loi} gui={(cau) => void ai.goi({ cau }).then((p) => p && di(duongDienPhieu(p)))} />
      <Luoi cot={3}>
        <The ten="Tiền mặt tại két" so={dinhDangTien(du(theo('tien_mat')))} phu="Két xưởng" />
        <The ten="Tiền trong ngân hàng" so={dinhDangTien(du(nganHang))} phu={`${nganHang.length} tài khoản`} />
        <The ten="Tổng quỹ" so={dinhDangTien(du(quy))} phu="Tiền mặt và ngân hàng" />
      </Luoi>
      <Card>
        {quy.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có quỹ nào. Thêm quỹ Tiền mặt và các tài khoản ngân hàng của gara, kèm số dư ban đầu."><Button type="primary" onClick={() => datMo('quy')}>Thêm quỹ</Button></Empty>
        ) : (
          <Flex gap="16px 48px" wrap>
            {quy.map((q) => (
              <Flex key={q.id} vertical style={{ minWidth: 150 }}>
                <Flex gap={6} align="center">
                  <Typography.Text type="secondary">{q.ten}</Typography.Text>
                  {!q.hoatDong && <Tag>Ngừng dùng</Tag>}
                  <Button type="link" size="small" style={{ padding: 0 }} aria-label={`Sửa quỹ ${q.ten}`} onClick={() => datSua(q)}>Sửa</Button>
                  <Button type="link" size="small" style={{ padding: 0 }} aria-label={`Sửa số dư ${q.ten}`} onClick={() => datSuaDu(q)}>Sửa số dư</Button>
                </Flex>
                <b style={{ fontSize: 16 }}>{dinhDangTien(q.soDu)}</b>
              </Flex>
            ))}
          </Flex>
        )}
      </Card>
      <Vung ten="Nhật ký dòng tiền"
        phai={
          <Flex gap={8} wrap>
            <Select allowClear placeholder="Tất cả nguồn tiền" aria-label="Lọc nguồn tiền" options={chonQuy(quy)} value={quyId ?? undefined} onChange={(v) => datQuyId(v ?? null)} style={{ width: 170 }} />
            <ChonThang thang={thang} doi={datThang} />
          </Flex>
        }>
        <Bang<DongTien>
          loading={!data}
          dataSource={data?.dong}
          locale={{ emptyText: 'Tháng này chưa có khoản nào' }}
          rowClassName={(d) => (d.daHuy ? 'da-huy' : '')}
          columns={[
            { title: 'Thời gian', render: (_, d) => <span title={`Ghi lúc ${dinhDangLuc(d.luc)}`} style={{ whiteSpace: 'nowrap' }}>{lucPhieu(d)}</span> },
            { title: 'Nguồn tiền', render: (_, d) => <TheQuy ten={d.quy} loai={d.loaiQuy} /> },
            { title: 'Loại', render: (_, d) => (d.phieu ? <span style={{ color: d.soTien > 0 ? MAU.xanh : MAU.do }}>{d.soTien > 0 ? 'Thu' : 'Chi'}</span> : d.ctLoai === 'chuyen_quy' ? 'Chuyển' : d.ctLoai === 'sua_so_du' ? 'Sửa số dư' : 'Đầu kỳ') },
            { title: 'Phiếu', render: (_, d) => (d.phieuId ? <Link to={`/quy-tien/thu-chi?phieu=${d.phieuId}`}>{d.phieu}</Link> : d.ctSo) },
            { title: 'Nội dung', render: (_, d) => <>{d.dienGiai}{d.daHuy && <Tag style={{ marginLeft: 8 }}>Đã hủy</Tag>}</> },
            { ...cotTien<DongTien>('Số tiền', (d) => d.soTien), render: (_, d) => <b style={{ color: d.daHuy ? MAU.xam : d.soTien > 0 ? MAU.xanh : MAU.do, whiteSpace: 'nowrap' }}>{d.soTien > 0 ? '+' : ''}{dinhDangTien(d.soTien)}</b> },
            { title: '', align: 'right', render: (_, d) => d.ctLoai === 'chuyen_quy' && !d.phieu && !d.daHuy && d.soTien < 0 && <Button size="small" onClick={() => datHuy(d)}>Hủy</Button> },
          ]}
        />
      </Vung>
      {mo === 'quy' && <FormQuy dm={dm} dong={() => datMo(null)} />}
      {mo === 'chuyen' && <FormChuyen dm={dm} dong={() => datMo(null)} />}
      {sua && <FormSuaQuy dm={dm} cu={sua} dong={() => datSua(null)} suaSoDu={() => { const q = sua; datSua(null); datSuaDu(q); }} />}
      {suaDu && <FormSuaSoDu cu={suaDu} dong={() => datSuaDu(null)} />}
      {huy && (
        <HopHuy duong="/quy/huy-chuyen" id={huy.ctId} ten={`Hủy ${huy.ctSo}?`} nut={`Hủy ${huy.ctSo}`} dong={() => datHuy(null)}>
          {dongChuyen.map((d) => <div key={d.id}>Quỹ {d.quy} {d.soTien > 0 ? 'trừ' : 'cộng lại'} {dinhDangTien(Math.abs(d.soTien))}.</div>)}
        </HopHuy>
      )}
    </Trang>
  );
}

type NhomDs = NhomThuChi & { coSan: boolean; soPhieu: number; soTien: number };
const NAM_TRONG: Record<string, string> = { tra_ncc: 'đã nằm trong giá vốn', ncc_hoan: 'đã nằm trong giá vốn', luong: 'đã nằm trong lương', khach_tra: 'đã nằm trong doanh thu', thu_no: 'đã nằm trong doanh thu', hoan_tien: 'đã nằm trong doanh thu', dat_coc: 'là tiền khách gửi trước' };
const vietMuc = (n: NhomDs) => MUC_NHOM[n.mucBaoCao] + (n.ma && NAM_TRONG[n.ma] ? `, ${NAM_TRONG[n.ma]}` : '');

export function NhomThu() {
  const { homNay, laChu } = usePhien();
  const { data: dm } = useDanhMuc();
  const [thang, datThang] = useState(thangCua(homNay));
  const { data } = useQuery({ queryKey: ['nhom', thang], queryFn: () => lay<NhomDs[]>(hoi('/nhom', { thang })) });
  const [sua, datSua] = useState<NhomDs | 'moi' | null>(null);
  const gui = useGui();
  const so = Number(thang.slice(5));
  return (
    <Trang duong={[<Link key="q" to="/quy-tien">Quỹ tiền</Link>]} ten="Nhóm thu, nhóm chi" phu="Nhóm quyết định khoản tiền nằm ở dòng nào của báo cáo lãi lỗ"
      nut={<><ChonThang thang={thang} doi={datThang} />{laChu && <Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm nhóm</Button>}</>}>
      <Card>
        <Bang<NhomDs>
          loading={!data}
          dataSource={data}
          columns={[
            { title: 'Tên nhóm', render: (_, n) => <b>{n.ten}</b> },
            { title: 'Loại', render: (_, n) => <span style={{ color: n.chieu === 'thu' ? MAU.xanh : MAU.do }}>{n.chieu === 'thu' ? 'Thu' : 'Chi'}</span> },
            { title: 'Trong báo cáo lãi lỗ', render: (_, n) => vietMuc(n) },
            { title: `Số phiếu tháng ${so}`, align: 'right', dataIndex: 'soPhieu' },
            cotTien(`Số tiền tháng ${so}`, (n) => n.soTien),
            {
              title: '', align: 'right',
              render: (_, n) =>
                n.coSan ? <Typography.Text type="secondary">Có sẵn, không xóa</Typography.Text> : laChu && (
                  <Flex gap={8} justify="flex-end">
                    <Button size="small" onClick={() => datSua(n)}>Sửa</Button>
                    <Button size="small" onClick={() => void gui('/nhom/luu', { ...n, hoatDong: !n.hoatDong })}>{n.hoatDong ? 'Ngừng dùng' : 'Dùng lại'}</Button>
                  </Flex>
                ),
            },
          ]}
        />
      </Card>
      {dm && sua && <FormNhom dm={dm} cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
    </Trang>
  );
}

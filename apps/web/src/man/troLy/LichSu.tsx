import { type CheDoTroLy, congNgay, dinhDangNgayNgan, gioCua, QtTenCuoc } from '@garapro/core';
import { DeleteOutlined, EditOutlined, LoadingOutlined, MoreOutlined, PlusOutlined, RobotOutlined, RollbackOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Dropdown, Flex, Input, Modal, Skeleton, Tooltip, Typography } from 'antd';
import { memo, type ReactNode, useEffect, useState } from 'react';
import { hoi, lay } from '../../chung/api.ts';
import { Cau } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { CHE_DO, cheDo } from './cheDo.tsx';
import { cauLoi, useCuoc } from './cuoc.tsx';

const { Text } = Typography;
type CuocTom = { id: number; ten: string; luc: number; ngay: string; cheDo: CheDoTroLy; soTin: number };

function HopDoiTen({ c, dong }: { c: CuocTom; dong: () => void }) {
  const { doiTen } = useCuoc();
  const [ten, datTen] = useState(c.ten);
  const [loi, datLoi] = useState<string | null>(null);
  const [dang, datDang] = useState(false);
  const luu = async () => {
    const kq = QtTenCuoc.shape.ten.safeParse(ten);
    if (!kq.success) return datLoi(kq.error.issues[0]?.message ?? '');
    datDang(true);
    try { await doiTen(c.id, kq.data); dong(); } catch (e) { datLoi(cauLoi(e)); datDang(false); }
  };
  return (
    <Modal open width={440} title="Đổi tên cuộc trò chuyện" okText="Lưu tên" cancelText="Hủy" confirmLoading={dang} onOk={() => void luu()} onCancel={dong}>
      <label>Tên cuộc trò chuyện<Input autoFocus value={ten} maxLength={100} status={loi ? 'error' : ''} onChange={(e) => { datTen(e.target.value); datLoi(null); }} onPressEnter={() => void luu()} style={{ marginTop: 6 }} /></label>
      {loi && <Cau>{loi}</Cau>}
    </Modal>
  );
}

const Muc = memo(({ c, mo, dangTraLoi, homNay, viec }: { c: CuocTom; mo: boolean; dangTraLoi: boolean; homNay: string; viec: (c: CuocTom, v: 'mo' | 'ten' | 'xoa') => void }) => (
  <div className={`tl-muc${mo ? ' dang-mo' : ''}`}>
    <button type="button" aria-current={mo ? 'true' : undefined} onClick={() => viec(c, 'mo')}>
      <Text ellipsis>{c.ten}</Text>
      <Text type="secondary" ellipsis style={{ fontSize: 12 }}>{dangTraLoi ? <><LoadingOutlined aria-hidden /> Đang trả lời</> : <>{c.ngay === homNay ? gioCua(c.luc) : dinhDangNgayNgan(c.ngay)}, {cheDo(c.cheDo).ten.toLowerCase()}</>}</Text>
    </button>
    <Dropdown trigger={['click']} placement="bottomRight" menu={{ items: [{ key: 'mo', icon: <RollbackOutlined aria-hidden />, label: 'Tiếp tục hội thoại' }, { key: 'ten', icon: <EditOutlined aria-hidden />, label: 'Đổi tên' }, { key: 'xoa', icon: <DeleteOutlined aria-hidden />, label: 'Xóa', danger: true }], onClick: ({ key }) => viec(c, key as 'mo') }}>
      <Button type="text" size="small" icon={<MoreOutlined aria-hidden />} aria-label={`Việc khác với cuộc ${c.ten}`} />
    </Dropdown>
  </div>
));
Muc.displayName = 'Muc';

/** Bên trái: cuộc mới, tìm, lịch sử theo ngày, chế độ của AI. Cuộc của ai chỉ người đó thấy. */
export function LichSu({ nut, khiChon }: { /** Nút thu gọn, hoặc nút đóng ngăn kéo. */ nut?: ReactNode; khiChon?: () => void }) {
  const { cuoc, dang, moi, mo, xoa, datCheDo } = useCuoc();
  const { homNay } = usePhien();
  const { modal, message } = App.useApp();
  const [go, datGo] = useState('');
  const [tim, datTim] = useState('');
  const [doi, datDoi] = useState<CuocTom | null>(null);
  useEffect(() => { const h = setTimeout(() => datTim(go.trim()), 250); return () => clearTimeout(h); }, [go]);
  const { data, error, refetch } = useQuery({ queryKey: ['tro-ly', 'cuoc', tim], queryFn: () => lay<CuocTom[]>(hoi('/tro-ly/cuoc', { tim })), placeholderData: (cu) => cu });
  const viec = (c: CuocTom, v: 'mo' | 'ten' | 'xoa') => {
    if (v === 'ten') return datDoi(c);
    if (v === 'mo') { khiChon?.(); return void mo(c.id).catch((e: unknown) => message.error(cauLoi(e))); }
    modal.confirm({ title: 'Xóa cuộc trò chuyện này?', content: `Xóa "${c.ten}" rồi thì không lấy lại được. Sổ sách không thay đổi.`, okText: 'Xóa cuộc này', okButtonProps: { danger: true }, cancelText: 'Không xóa', onOk: () => xoa(c.id).catch((e: unknown) => void message.error(cauLoi(e))) });
  };
  const homQua = congNgay(homNay, -1);
  const nhom = [['Hôm nay', (n: string) => n >= homNay], ['Hôm qua', (n: string) => n === homQua], ['Trước đó', (n: string) => n < homQua]] as const;
  return (
    <Flex vertical className="tl-ben-trong">
      <Flex align="center" justify="space-between" gap={8} style={{ padding: '14px 12px 10px 16px' }}>
        <Flex gap={8} align="center"><span className="tl-avatar"><RobotOutlined aria-hidden /></span><Text strong>GaraPro AI</Text></Flex>{nut}
      </Flex>
      <Flex vertical gap={8} style={{ padding: '0 12px 8px' }}>
        <Button type="primary" block icon={<PlusOutlined aria-hidden />} onClick={() => { moi(); khiChon?.(); }}>Cuộc trò chuyện mới</Button>
        <Input allowClear prefix={<SearchOutlined aria-hidden />} aria-label="Tìm cuộc trò chuyện" placeholder="Tìm cuộc trò chuyện" value={go} onChange={(e) => datGo(e.target.value)} />
      </Flex>
      <nav aria-label="Lịch sử trò chuyện" className="tl-ds">
        {!data && !error && <Skeleton active title={false} paragraph={{ rows: 5 }} style={{ padding: 12 }} />}
        {error && !data && <Flex vertical gap={8} style={{ padding: 12 }}><Cau>{cauLoi(error)}</Cau><Button size="small" style={{ alignSelf: 'flex-start' }} onClick={() => void refetch()}>Tải lại</Button></Flex>}
        {data?.length === 0 && <Text type="secondary" style={{ display: 'block', padding: 12 }}>{tim ? `Không có cuộc nào khớp "${tim}"` : 'Chưa có cuộc trò chuyện nào. Hỏi một câu là phần mềm tự lưu lại.'}</Text>}
        {nhom.map(([ten, thuoc]) => {
          const ds = (data ?? []).filter((c) => thuoc(c.ngay));
          return ds.length > 0 && <section key={ten} aria-label={ten}><Text type="secondary" className="tl-nhom">{ten}</Text>{ds.map((c) => <Muc key={c.id} c={c} mo={c.id === cuoc.id} dangTraLoi={dang?.id === c.id} homNay={homNay} viec={viec} />)}</section>;
        })}
        {(data?.length ?? 0) > 0 && <Text type="secondary" style={{ display: 'block', padding: '10px 8px 4px', fontSize: 12 }}>Giữ tối đa 100 cuộc gần nhất.</Text>}
      </nav>
      <section aria-label="Công cụ AI" className="tl-cong-cu">
        <Text type="secondary" className="tl-nhom">Công cụ AI</Text>
        {CHE_DO.map((c) => <Tooltip key={c.ma} title={c.cho} placement="right"><button type="button" aria-pressed={cuoc.cheDo === c.ma} className={cuoc.cheDo === c.ma ? 'dang-mo' : undefined} onClick={() => { datCheDo(c.ma); khiChon?.(); }}>{c.hinh}{c.ten}</button></Tooltip>)}
      </section>
      {doi && <HopDoiTen c={doi} dong={() => datDoi(null)} />}
    </Flex>
  );
}

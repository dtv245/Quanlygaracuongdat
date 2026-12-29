import { RobotOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { AutoComplete, Flex, Input, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { hoi, lay } from '../chung/api.ts';
import { useTroLy } from './troLy.tsx';

type KetQua = { loai: string; ten: string; phu: string; duong: string };

/** Ô ở đầu trang: gõ biển số, tên khách, mã phiếu thì nhảy đến. Gõ câu hỏi rồi Enter thì hỏi trợ lý. */
export function OTim() {
  const [go, datGo] = useState('');
  const [tim, datTim] = useState('');
  const di = useNavigate();
  const troLy = useTroLy();
  useEffect(() => { const h = setTimeout(() => datTim(go.trim()), 200); return () => clearTimeout(h); }, [go]);
  const { data } = useQuery({ queryKey: ['tim', tim], queryFn: () => lay<KetQua[]>(hoi('/tim', { q: tim })), enabled: tim.length >= 2, placeholderData: (cu) => cu });
  const ds = tim.length >= 2 && go.trim() ? (data ?? []) : [];
  const xoa = () => { datGo(''); datTim(''); };
  const chon = (v: string) => {
    if (v.startsWith('/')) void di(v);
    else troLy.hoi(go.trim());
    xoa();
  };
  return (
    <AutoComplete style={{ flex: 1, maxWidth: 440 }} value={go} defaultActiveFirstOption popupMatchSelectWidth={440} onSelect={chon} onSearch={datGo}
      options={go.trim().length < 2 ? [] : [
        ...ds.map((k) => ({ value: k.duong, label: <Flex gap={8} align="center"><Tag style={{ margin: 0 }}>{k.loai}</Tag><b>{k.ten}</b><Typography.Text type="secondary" ellipsis>{k.phu}</Typography.Text></Flex> })),
        { value: 'hoi', label: <Flex gap={8} align="center"><RobotOutlined style={{ color: '#1d39c4' }} /><span style={{ whiteSpace: 'normal' }}>Hỏi trợ lý AI: {go.trim()}</span></Flex> },
      ]}>
      <Input prefix={<RobotOutlined style={{ color: '#1d39c4' }} />} aria-label="Tìm kiếm" placeholder="Hỏi trợ lý AI, hoặc tìm biển số, khách, mã phiếu" />
    </AutoComplete>
  );
}

import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/vietnamese-400.css';
import '@fontsource/inter/vietnamese-500.css';
import '@fontsource/inter/vietnamese-600.css';
import '@fontsource/inter/vietnamese-700.css';
import './giaoDien.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoadingOutlined } from '@ant-design/icons';
import { App, ConfigProvider } from 'antd';
import vi from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GuiProvider } from './chung/gui.tsx';
import { ChupHoaDon } from './man/chup/ChupHoaDon.tsx';
import { PhanMem } from './PhanMem.tsx';

dayjs.locale('vi');
/** Máy bật Giảm chuyển động thì popup, ngăn kéo hiện ngay, không trượt. */
const itChuyenDong = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const kho = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

createRoot(document.getElementById('goc') as HTMLElement).render(
  <StrictMode>
    <ConfigProvider locale={vi} button={{ autoInsertSpace: false, loadingIcon: <LoadingOutlined aria-hidden /> }} theme={{ token: { fontFamily: 'Inter, sans-serif', motion: !itChuyenDong }, components: { Menu: { itemHeight: 34 } } }}>
      {/* Góc trên bên phải, dưới hàng nút của màn, để không che nút vừa hiện ra. */}
      <App notification={{ placement: 'topRight', duration: 5, top: 176, maxCount: 1 }}>
        <QueryClientProvider client={kho}>{window.location.pathname.startsWith('/chup/') ? <ChupHoaDon /> : <GuiProvider><PhanMem /></GuiProvider>}</QueryClientProvider>
      </App>
    </ConfigProvider>
  </StrictMode>,
);

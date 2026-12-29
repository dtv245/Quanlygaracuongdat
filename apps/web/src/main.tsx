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
import { CaiChungChi } from './man/chup/CaiChungChi.tsx';
import { DienThoai } from './man/chup/DienThoai.tsx';
import { sangHttps } from './man/chup/https.ts';
import { PhanMem } from './PhanMem.tsx';

dayjs.locale('vi');
/** Máy bật Giảm chuyển động thì popup, ngăn kéo hiện ngay, không trượt. */
const itChuyenDong = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const kho = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

const duong = window.location.pathname;
const trang = duong.startsWith('/chup/') ? <DienThoai /> : duong === '/cai-chung-chi' ? <CaiChungChi /> : <GuiProvider><PhanMem /></GuiProvider>;
// Mở cả phần mềm trên điện thoại thì cũng sang cổng HTTPS khi được, để chụp biển số và ảnh xe ngay trong trang.
if (duong !== '/cai-chung-chi' && !duong.startsWith('/chup/') && window.matchMedia('(pointer: coarse)').matches) await sangHttps().catch(() => false);

createRoot(document.getElementById('goc') as HTMLElement).render(
  <StrictMode>
    <ConfigProvider locale={vi} button={{ autoInsertSpace: false, loadingIcon: <LoadingOutlined aria-hidden /> }} theme={{ token: { fontFamily: 'Inter, sans-serif', motion: !itChuyenDong }, components: { Menu: { itemHeight: 34 } } }}>
      {/* Góc trên bên phải, dưới hàng nút của màn, để không che nút vừa hiện ra. */}
      <App notification={{ placement: 'topRight', duration: 5, top: 176, maxCount: 1 }}>
        <QueryClientProvider client={kho}>{trang}</QueryClientProvider>
      </App>
    </ConfigProvider>
  </StrictMode>,
);

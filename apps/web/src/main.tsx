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
import { App, ConfigProvider } from 'antd';
import vi from 'antd/locale/vi_VN';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Khung } from './khung/Khung.tsx';
import { MOI_MAN } from './khung/menu.tsx';
import { ChuaLam } from './man/ChuaLam.tsx';

const duong = createBrowserRouter([
  { path: '/', element: <Khung />, children: MOI_MAN.map((m) => ({ path: m.key, element: <ChuaLam ten={m.label} /> })) },
]);
const kho = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

createRoot(document.getElementById('goc') as HTMLElement).render(
  <StrictMode>
    <ConfigProvider locale={vi} theme={{ token: { fontFamily: 'Inter, sans-serif' }, components: { Menu: { itemHeight: 34 } } }}>
      <App>
        <QueryClientProvider client={kho}><RouterProvider router={duong} /></QueryClientProvider>
      </App>
    </ConfigProvider>
  </StrictMode>,
);

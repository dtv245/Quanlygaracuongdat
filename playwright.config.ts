import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  workers: process.env.CI ? 2 : 4,
  fullyParallel: true,
  retries: 0,
  forbidOnly: true,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    channel: process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : 'chrome'),
    // Máy chạy kiểm thử có webcam hay không thì trình duyệt cũng coi như không có camera. Kiểm thử cần camera thì dùng camera giả, xem mayAnhGia.ts.
    launchOptions: { args: ['--use-fake-device-for-media-stream=device-count=0'] },
    actionTimeout: 15_000,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    viewport: { width: 1440, height: 900 },
    // Popup đang phóng to mà bị bấm thì trình duyệt có lúc không tính là bấm. Tắt hiệu ứng để kết quả không phụ thuộc máy nhanh hay chậm.
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});

import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Bản build gói tất cả vào một tệp dist/index.html, mở trực tiếp bằng trình duyệt được.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { target: 'esnext', chunkSizeWarningLimit: 4000 },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // バックエンドの CORS 設定（http://localhost:3000）に合わせる
    port: 3000,
  },
});

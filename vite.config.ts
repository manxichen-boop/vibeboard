import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base 对应 GitHub Pages 地址 https://manxichen-boop.github.io/vibeboard/
export default defineConfig({
  plugins: [react()],
  base: '/vibeboard/',
});

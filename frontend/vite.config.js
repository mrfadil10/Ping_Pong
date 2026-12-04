import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';

const hasSsl =
  fs.existsSync('./ssl/private.key') && fs.existsSync('./ssl/certificate.crt');

export default defineConfig({
  plugins: [react()],
  server: {
    ...(hasSsl
      ? {
          https: {
            key: fs.readFileSync('./ssl/private.key'),
            cert: fs.readFileSync('./ssl/certificate.crt'),
          },
        }
      : {}),
    hmr: {
      protocol: hasSsl ? 'wss' : 'ws',
      host: process.env.VITE_HMR_HOST || 'localhost',
      port: 5173,
    },
    port: 5173,
  },
});

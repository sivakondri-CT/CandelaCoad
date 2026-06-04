import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
const bypassHtml = (req: { headers: Record<string, string | string[] | undefined> }) => {
  const accept = req.headers.accept;
  if (accept && typeof accept === 'string' && accept.includes('text/html')) {
    return '/index.html';
  }
};

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    proxy: {
      '/admin': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass: bypassHtml,
      },
      '/assessments': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass: bypassHtml,
      },
      '/questions': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass: bypassHtml,
      },
      '/question': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass: bypassHtml,
      },
      '/testcases': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass: bypassHtml,
      },
      '/candidate': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass: bypassHtml,
      },
      '/results': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        bypass: bypassHtml,
      },
      '/run': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/submit': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});

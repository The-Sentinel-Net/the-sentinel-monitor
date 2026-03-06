import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/sentinel': {
        target: 'http://localhost:3400',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/sentinel/, ''),
      },
      '/api/jpl': {
        target: 'https://ssd-api.jpl.nasa.gov',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/jpl/, ''),
      },
      '/api/horizons': {
        target: 'https://ssd.jpl.nasa.gov/api',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/horizons/, ''),
      },
      '/api/nasa': {
        target: 'https://api.nasa.gov',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/nasa/, ''),
      },
    },
  },
})

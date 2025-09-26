import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,          // listen on 0.0.0.0 so containers can reach it
    port: 5173,
    strictPort: true,
    allowedHosts: ['host.docker.internal'], // <-- allow ZAP/docker to connect
  },
})

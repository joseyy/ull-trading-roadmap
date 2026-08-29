import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // Bind 0.0.0.0 rather than 127.0.0.1 so other devices on the LAN (and the
    // VS Code tunnel's port forwarder) can reach it. Vite prints the LAN URL on
    // startup once this is set.
    host: true,
    strictPort: true,
    open: false,
    // Vite rejects requests whose Host header it does not recognise. Bare IPs
    // and localhost are always allowed, but tunnel hostnames are not — without
    // this, the tunnel URL returns "Blocked request. This host is not allowed."
    allowedHosts: ['.devtunnels.ms', '.githubpreview.dev', '.github.dev'],
  },
  preview: {
    port: 4173,
    host: true,
    allowedHosts: ['.devtunnels.ms', '.githubpreview.dev', '.github.dev'],
  },
  // pdfjs-dist ships its worker as an ESM module we load via `?url`; keeping it
  // out of optimizeDeps avoids esbuild rewriting the worker's own imports.
  optimizeDeps: {
    exclude: ['pdfjs-dist'],
  },
});

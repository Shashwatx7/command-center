import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // `npm run dev:offline` swaps Google sign-in for a test account and keeps Firestore on this computer
      ...(mode === 'offline'
        ? [{ find: '@/lib/cloud/sdk', replacement: path('./tests/fakes/offline-sdk.ts') }]
        : []),
      { find: '@', replacement: path('./src') },
    ],
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
}));

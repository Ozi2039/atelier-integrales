import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' lets the built site work under a GitHub Pages project path
// such as https://username.github.io/atelier-integrales/.
export default defineConfig({
  plugins: [react()],
  base: './',
});

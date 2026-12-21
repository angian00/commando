import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' per funzionare in qualunque sottocartella di GitHub Pages
export default defineConfig({
  base: './',
  plugins: [react()],
});

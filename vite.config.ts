import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds to one self-contained index.html (works offline, easy to host anywhere).
export default defineConfig({ plugins: [react(), viteSingleFile()] });

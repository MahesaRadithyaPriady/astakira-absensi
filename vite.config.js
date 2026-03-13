import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [
          laravel({
            input: ['resources/js/app.jsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    server: {
        host: '0.0.0.0',
        cors: {
            'origin': "*"
        },
        hmr: {
            host: process.env.VITE_HMR_HOST || '192.168.1.6',
        },
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});

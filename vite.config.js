import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
    // Path aliases for cleaner imports
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            '@components': path.resolve(__dirname, './src/components'),
            '@pages': path.resolve(__dirname, './src/pages'),
            '@services': path.resolve(__dirname, './src/services'),
            '@utils': path.resolve(__dirname, './src/utils'),
            '@assets': path.resolve(__dirname, './src/assets'),
            '@styles': path.resolve(__dirname, './src/styles'),
        },
    },

    // Server configuration
    server: {
        port: 5173,
        open: true,
        cors: true,
    },

    // Build configuration
    build: {
        outDir: 'dist',
        sourcemap: true,
        // minify: 'terser', // Removed as terser is not installed

        // Code splitting optimization
        rollupOptions: {
            input: {
                main: path.resolve(__dirname, 'index.html'),
                dashboard: path.resolve(__dirname, 'pages/dashboard.html'),
                bugs: path.resolve(__dirname, 'pages/bugs.html'),
                kanban: path.resolve(__dirname, 'pages/kanban.html'),
                createBug: path.resolve(__dirname, 'pages/create-bug.html'),
                users: path.resolve(__dirname, 'pages/users.html'),
                bugDetail: path.resolve(__dirname, 'pages/bug-detail.html'),
            },
            output: {
                manualChunks: {
                    // Vendor chunks
                    'vendor-core': ['marked', 'dompurify', 'highlight.js'],
                    'vendor-charts': ['chart.js'],
                    'vendor-search': ['fuse.js'],
                    'vendor-db': ['sql.js'],
                },
            },
        },

        // Performance thresholds
        chunkSizeWarningLimit: 500,

        // Use default esbuild minification (faster) or installed terser
        // minify: 'esbuild', 
    },

    // Asset optimization
    optimizeDeps: {
        include: ['chart.js', 'fuse.js', 'marked', 'dompurify', 'highlight.js', 'sql.js'],
    },

    // Plugin configuration (expandable)
    plugins: [],

    // Environment variable prefix
    envPrefix: 'VITE_',
});

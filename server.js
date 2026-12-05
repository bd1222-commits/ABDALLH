const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

// قراءة وتفسير ملف .env دون الحاجة لمكتبات خارجية
function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        content.split('\n').forEach(line => {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('#')) {
                const eqIdx = trimmed.indexOf('=');
                if (eqIdx !== -1) {
                    const key = trimmed.slice(0, eqIdx).trim();
                    let val = trimmed.slice(eqIdx + 1).trim();
                    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                        val = val.slice(1, -1);
                    }
                    process.env[key] = val;
                }
            }
        });
    }
}

loadEnv();

const PORT = parseInt(process.env.PORT, 10) || 3000;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.pdf': 'application/pdf'
};

const BLOCKED_PATHS = new Set([
    '/.env',
    '/.env.example',
    '/.gitignore',
    '/google-apps-script.js',
    '/package.json',
    '/package-lock.json',
    '/server.js',
    '/build.js'
]);

const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url);
    let pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname === '/') {
        pathname = '/index.html';
    } else if (pathname === '/admin') {
        pathname = '/admin.html';
    } else if (pathname === '/success') {
        pathname = '/success.html';
    }

    // تزويد الإعدادات العامة فقط للواجهة الأمامية (دون أي مفاتيح سرية)
    if (pathname === '/config.js') {
        loadEnv();
        const supabaseUrl = process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
        const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
        const configScript = `window.APP_CONFIG = {
    SUPABASE_URL: ${JSON.stringify(supabaseUrl)},
    SUPABASE_PUBLISHABLE_KEY: ${JSON.stringify(supabaseKey)},
    GOOGLE_APPS_SCRIPT_URL: ${JSON.stringify(process.env.GOOGLE_APPS_SCRIPT_URL || '')},
    TELEGRAM_CHANNEL_URL: ${JSON.stringify(process.env.TELEGRAM_CHANNEL_URL || '')}
};`;
        res.writeHead(200, {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma': 'no-cache'
        });
        return res.end(configScript);
    }

    // تقديم مكتبة @supabase/supabase-js المثبتة محليًا
    if (pathname === '/vendor/supabase.js') {
        const sdkPath = path.join(__dirname, 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js');
        const fallbackSdk = path.join(__dirname, 'vendor', 'supabase.js');
        const target = fs.existsSync(sdkPath) ? sdkPath : fallbackSdk;
        if (!fs.existsSync(target)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            return res.end('Supabase SDK not found');
        }
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        return fs.createReadStream(target).pipe(res);
    }

    const normalizedPath = pathname.toLowerCase();
    if (BLOCKED_PATHS.has(normalizedPath) || normalizedPath.startsWith('/supabase/') || normalizedPath.startsWith('/node_modules/')) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('ممنوع الوصول');
    }

    const filePath = path.join(__dirname, pathname);
    if (!filePath.startsWith(__dirname)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('ممنوع الوصول');
    }

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            return res.end('<h1>404 — الصفحة غير موجودة</h1><p><a href="/">العودة للرئيسية</a></p>');
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        const headers = { 'Content-Type': contentType };
        if (pathname === '/supabase-client.js') {
            headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0';
        }

        res.writeHead(200, headers);
        fs.createReadStream(filePath).pipe(res);
    });
});

server.on('error', (err) => {
    console.error('❌ حدث خطأ في الخادم:', err.message);
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n==================================================`);
    console.log(`🚀 خادم موقع Abdullah يعمل الآن بنجاح!`);
    console.log(`🔗 الموقع: http://localhost:${PORT}`);
    console.log(`🔐 لوحة الإدارة: http://localhost:${PORT}/admin.html`);
    console.log(`==================================================\n`);
});

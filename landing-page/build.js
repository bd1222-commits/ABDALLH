/**
 * build.js
 * سكربت تجهيز وبناء موقع Abdullah الشخصي (مع تكامل Supabase) للنشر على Vercel و Netlify
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PROJECT_DIR = __dirname;
const DIST_DIR = path.join(PROJECT_DIR, 'dist');
const PUBLIC_DIR = path.join(PROJECT_DIR, 'public');
const ROOT_WORKSPACE_DIR = path.resolve(PROJECT_DIR, '..');
const ROOT_DIST_DIR = path.join(ROOT_WORKSPACE_DIR, 'dist');
const ROOT_PUBLIC_DIR = path.join(ROOT_WORKSPACE_DIR, 'public');

console.log('🚀 بدء تجهيز ملفات النشر لـ Vercel و Netlify...');

function loadEnvFile() {
    const envPath = path.join(PROJECT_DIR, '.env');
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
                    if (!process.env[key]) {
                        process.env[key] = val;
                    }
                }
            }
        });
    }
}

loadEnvFile();

function copyDirSync(src, dest) {
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(dest, { recursive: true });
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (let entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);
        if (entry.isDirectory()) {
            copyDirSync(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

function buildPublicConfigScript() {
    const supabaseUrl = process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
    const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
    const appsScriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL || '';
    const telegramUrl = process.env.TELEGRAM_CHANNEL_URL || '';

    if (!supabaseUrl || !supabaseKey) {
        console.warn('⚠ تنبيه: متغيرات SUPABASE_URL أو SUPABASE_PUBLISHABLE_KEY غير موجودة في البيئة الحالية.');
    }

    return `/**
 * ملف الإعدادات المولّد وقت البناء (يحتوي على القيم العامة فقط)
 */
window.APP_CONFIG = {
    SUPABASE_URL: ${JSON.stringify(supabaseUrl)},
    SUPABASE_PUBLISHABLE_KEY: ${JSON.stringify(supabaseKey)},
    GOOGLE_APPS_SCRIPT_URL: ${JSON.stringify(appsScriptUrl)},
    TELEGRAM_CHANNEL_URL: ${JSON.stringify(telegramUrl)}
};
`;
}

// نسخ حزمة @supabase/supabase-js UMD إلى مجلد vendor المحلي كنسخة مرجعية مثبّتة
const sdkNodeModulesPath = path.join(PROJECT_DIR, 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js');
const localVendorDir = path.join(PROJECT_DIR, 'vendor');
const localVendorSdk = path.join(localVendorDir, 'supabase.js');
if (fs.existsSync(sdkNodeModulesPath)) {
    fs.mkdirSync(localVendorDir, { recursive: true });
    fs.copyFileSync(sdkNodeModulesPath, localVendorSdk);
}

const configScriptContent = buildPublicConfigScript();

function prepareOutputDirectory(targetDir, dirName) {
    if (fs.existsSync(targetDir)) {
        fs.rmSync(targetDir, { recursive: true, force: true });
    }
    fs.mkdirSync(targetDir, { recursive: true });

    // نسخ الملفات الأساسية للواجهة الأمامية ولوحة الإدارة
    const filesToCopy = ['index.html', 'success.html', 'admin.html', 'supabase-client.js'];
    filesToCopy.forEach(file => {
        const src = path.join(PROJECT_DIR, file);
        const dest = path.join(targetDir, file);
        if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
        } else {
            console.warn(`⚠ تحذير: لم يتم العثور على ${file}`);
        }
    });

    // كتابة config.js المولّد من متغيرات البيئة (بدون أي مفاتيح سرية)
    fs.writeFileSync(path.join(targetDir, 'config.js'), configScriptContent, 'utf8');

    // نسخ SDK الرسمي إلى vendor/supabase.js
    const targetVendorDir = path.join(targetDir, 'vendor');
    fs.mkdirSync(targetVendorDir, { recursive: true });
    const sdkSource = fs.existsSync(sdkNodeModulesPath) ? sdkNodeModulesPath : localVendorSdk;
    if (fs.existsSync(sdkSource)) {
        fs.copyFileSync(sdkSource, path.join(targetVendorDir, 'supabase.js'));
    } else {
        throw new Error('لم يتم العثور على حزمة @supabase/supabase-js. شغّل npm install أولًا.');
    }

    // نسخ مجلد assets (الخطوط والصور)
    const assetsSrc = path.join(PROJECT_DIR, 'assets');
    const assetsDest = path.join(targetDir, 'assets');
    if (fs.existsSync(assetsSrc)) {
        copyDirSync(assetsSrc, assetsDest);
    }

    // إعدادات Netlify (_headers و _redirects)
    const headersContent = `/*
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  X-XSS-Protection: 1; mode=block
  Referrer-Policy: strict-origin-when-cross-origin

/config.js
  Cache-Control: no-cache, no-store, must-revalidate

/supabase-client.js
  Cache-Control: no-cache, no-store, must-revalidate

/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
    fs.writeFileSync(path.join(targetDir, '_headers'), headersContent, 'utf8');

    const redirectsContent = `/success    /success.html    200
/admin      /admin.html      200
`;
    fs.writeFileSync(path.join(targetDir, '_redirects'), redirectsContent, 'utf8');

    // ملف vercel.json
    const vercelConfig = {
        cleanUrls: true,
        headers: [
            {
                source: "/config.js",
                headers: [
                    { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }
                ]
            },
            {
                source: "/supabase-client.js",
                headers: [
                    { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }
                ]
            },
            {
                source: "/assets/(.*)",
                headers: [
                    { key: "Cache-Control", value: "public, max-age=31536000, immutable" }
                ]
            }
        ]
    };
    fs.writeFileSync(path.join(targetDir, 'vercel.json'), JSON.stringify(vercelConfig, null, 2), 'utf8');

    const netlifyTomlSrc = path.join(PROJECT_DIR, 'netlify.toml');
    if (fs.existsSync(netlifyTomlSrc)) {
        fs.copyFileSync(netlifyTomlSrc, path.join(targetDir, 'netlify.toml'));
    }

    console.log(`✔ تم تجهيز مجلد ${dirName} بنجاح بكافة ملفات النشر.`);
}

// 1. تجهيز مجلد dist (لمنصة Netlify)
prepareOutputDirectory(DIST_DIR, 'dist');

// 2. تجهيز مجلد public (لمنصة Vercel)
prepareOutputDirectory(PUBLIC_DIR, 'public');

// 3. نسخ المخرجات لمسار الجذر
try {
    if (fs.existsSync(ROOT_DIST_DIR)) fs.rmSync(ROOT_DIST_DIR, { recursive: true, force: true });
    if (fs.existsSync(ROOT_PUBLIC_DIR)) fs.rmSync(ROOT_PUBLIC_DIR, { recursive: true, force: true });
    copyDirSync(DIST_DIR, ROOT_DIST_DIR);
    copyDirSync(PUBLIC_DIR, ROOT_PUBLIC_DIR);
} catch (e) {}

// 4. إنشاء ملفات ZIP محليًا على Windows لـ Netlify Drop
if (process.platform === 'win32') {
    const psScriptFile = path.join(PROJECT_DIR, 'make-zip.ps1');
    if (fs.existsSync(psScriptFile)) {
        try {
            const cmd = `powershell.exe -ExecutionPolicy Bypass -File "${psScriptFile}"`;
            execSync(cmd, {
                shell: 'C:\\Windows\\System32\\cmd.exe',
                stdio: 'ignore'
            });
            console.log('✔ تم تحديث الملفات المضغوطة ZIP محلياً.');
        } catch (err) {}
    }
}

console.log('\n==================================================');
console.log('🎉 اكتمل البناء بنجاح! مجلد public جاهز لـ Vercel ومجلد dist جاهز لـ Netlify.');
console.log('==================================================\n');

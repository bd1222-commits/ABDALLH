/**
 * supabase-client.js
 * تهيئة عميل Supabase الرسمي للواجهة الأمامية ولوحة الإدارة
 * يعتمد على الحزمة الرسمية @supabase/supabase-js والمفاتيح العامة فقط (publishable / anon)
 */

window.AppSupabase = (function () {
    const STORAGE_BUCKET = 'site-media';
    let clientInstance = null;

    function getConfig() {
        const cfg = window.APP_CONFIG || {};
        return {
            supabaseUrl: String(cfg.SUPABASE_URL || '').trim(),
            supabaseKey: String(cfg.SUPABASE_PUBLISHABLE_KEY || cfg.SUPABASE_ANON_KEY || '').trim(),
            appsScriptUrl: String(cfg.GOOGLE_APPS_SCRIPT_URL || '').trim(),
            telegramFallbackUrl: String(cfg.TELEGRAM_CHANNEL_URL || '').trim()
        };
    }

    function getClient() {
        if (clientInstance) return clientInstance;
        const { supabaseUrl, supabaseKey } = getConfig();
        if (!window.supabase || typeof window.supabase.createClient !== 'function') {
            throw new Error('لم يتم تحميل مكتبة Supabase الرسمية بشكل صحيح.');
        }
        if (!supabaseUrl || !supabaseKey) {
            throw new Error('إعدادات الاتصال بـ Supabase (SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY) غير مهيأة.');
        }
        clientInstance = window.supabase.createClient(supabaseUrl, supabaseKey, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        });
        return clientInstance;
    }

    function sanitizeUrl(url, allowEmpty) {
        const val = String(url || '').trim();
        if (!val) return allowEmpty ? '' : '#';
        if (
            val.startsWith('https://') ||
            val.startsWith('http://') ||
            val.startsWith('mailto:') ||
            val.startsWith('assets/') ||
            val.startsWith('./assets/') ||
            val.startsWith('/assets/')
        ) {
            return val;
        }
        if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(val)) {
            return 'https://' + val;
        }
        return allowEmpty ? '' : '#';
    }

    function isAdminUser(user) {
        return Boolean(user && user.app_metadata && user.app_metadata.role === 'admin');
    }

    return {
        STORAGE_BUCKET,
        getConfig,
        getClient,
        sanitizeUrl,
        isAdminUser
    };
})();

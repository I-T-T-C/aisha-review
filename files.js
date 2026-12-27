// قائمة ملفات التطبيق، تستخدمها الصفحة و sw.js معًا. غيّر رقم الإصدار عند تعديل أي ملف.
const CACHE = 'aisha-v4';
const FILES = ['./', 'index.html', 'app.css', 'files.js', 'data.js', 'art.js', 'app.js', 'baloo.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];

// ينزّل ملفًا ويحفظه، ويعيد المحاولة حتى 4 مرات إذا انقطعت الشبكة لحظة
const grab = async (c, f, n = 1) => {
  if (await c.match(f)) return;
  try {
    const r = await fetch(new Request(f, { cache: 'reload' }));
    if (!r.ok) throw new Error(f + ' ' + r.status);
    await c.put(f, r);
  } catch (e) {
    if (n >= 4) throw e;
    await new Promise(r => setTimeout(r, n * 1200));
    return grab(c, f, n + 1);
  }
};

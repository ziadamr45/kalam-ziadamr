/* ============================================================
   Service Worker — «كلام له لازمة»
   استراتيجية مزدوجة: الصفحات أولاً من الشبكة مع كاش احتياطي،
   الأصول الثابتة كاش أولًا. القراءة دون اتصال عبر IndexedDB.
   ============================================================ */

/* رفع الإصدار: منع إرجاع undefined من respondWith وتفادي خطأ TypeError: network error */
const CACHE_VERSION = "kalam-v14";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const PREFS_CACHE = "kalam-prefs";

/* الأصول الحرجة المُسبقة التخزين */
const PRECACHE_URLS = [
  "/",
  "/offline",
  "/read-offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-light-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/badge-public-96x96.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(CACHE_VERSION) && key !== PREFS_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  /* تخطي مسارات API — يجب أن تبقى حية دائمًا */
  if (url.pathname.startsWith("/api/")) return;

  /* أصول Next.js (chunks ثابتة) وحمولات التنقيل RSC (?_rsc=): تُترك
     للمتصفح تمامًا بلا أي تدخل من السواتش — المتصفح يكتمها بنفسه
     (Vercel يعلمها immutable) ونسخة HTML الجديدة بعد كل نشر تشير
     إلى chunks جديدة بأسماء جديدة فلا تُطلب القديمة أصلًا؛ التدخل
     بالكاش هنا كان سبب انهيار التنقيل بعد كل نشر */
  if (url.pathname.startsWith("/_next/") || url.searchParams.has("_rsc")) return;

  /* التنقل بين الصفحات: الشبكة أولًا → الكاش → صفحة دون اتصال */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) =>
              cached ||
              caches.match("/offline").then(
                (offlinePage) =>
                  offlinePage ||
                  new Response("دون اتصال", {
                    status: 503,
                    headers: { "Content-Type": "text/plain; charset=utf-8" },
                  }),
              ),
          ),
        ),
    );
    return;
  }

  /* الخطوط والأيقونات المحلية: كاش أولًا (نادرًا ما تتغير) */
  if (url.origin === self.location.origin && url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((response) => {
              if (response.ok) {
                const copy = response.clone();
                caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
              }
              return response;
            })
            .catch(() => new Response("", { status: 504 })),
      ),
    );
    return;
  }

  /* الخطوط من Google Fonts */
  if (
    url.origin === "https://fonts.googleapis.com" ||
    url.origin === "https://fonts.gstatic.com"
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((response) => {
              if (response.ok) {
                const copy = response.clone();
                caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
              }
              return response;
            })
            .catch(() => new Response("", { status: 504 })),
      ),
    );
    return;
  }

  /* لا تتدخل في أي نطاقات خارجية أخرى (مثل Cloudinary أو صور Google) */
  if (url.origin !== self.location.origin) return;

  /* بيان التطبيق (Manifest): الشبكة أولًا دائمًا */
  if (url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || new Response("{}", { status: 503, headers: { "Content-Type": "application/manifest+json" } })),
        ),
    );
    return;
  }

  /* باقي الأصول المحلية فقط: كاش أولًا مع تحديث خلفي وضمان عدم إرجاع undefined */
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached || new Response("", { status: 504 }));
      return cached || networkFetch;
    }),
  );
});

/* ============================================================
   إشعارات الويب الفورية — Web Push بمعيار VAPID
   الشعار الملون يتبدّل تلقائيًا بحسب ثيم القارئ المحفوظ في الموقع
   (فاتح أو داكن)، والبادج المفرّغ ألفا-فقط لشريط حالة أندرويد.
   ============================================================ */

const PUSH_ICON_LIGHT = "/icons/icon-light-192.png";
const PUSH_ICON_DARK = "/icons/icon-192.png";
const PUSH_BADGE = "/badge-public-96x96.png";

async function readSavedTheme() {
  try {
    const cache = await caches.open(PREFS_CACHE);
    const res = await cache.match("/__theme__");
    if (res) {
      const val = (await res.text()).trim();
      if (val === "dark" || val === "light") return val;
    }
  } catch {}
  return "light";
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "كلام له لازمة", body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "كلام له لازمة";

  event.waitUntil(
    readSavedTheme().then((theme) => {
      const themeIcon = theme === "dark" ? PUSH_ICON_DARK : PUSH_ICON_LIGHT;
      const options = {
        body: data.body || "",
        icon: data.icon || themeIcon,
        badge: data.badge || PUSH_BADGE,
        tag: data.tag || "kalam-public-notification",
        renotify: true,
        dir: "rtl",
        lang: "ar",
        vibrate: [80, 40, 80],
        data: { url: data.url || "/" },
      };
      return self.registration.showNotification(title, options);
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || "/",
    self.location.origin,
  );
  const target = targetUrl.href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        /* نافذة مفتوحة على نفس المسار (ولو بهاش مختلف) → تركيز وإبلاغ فوري لفتح الردود والتمييز */
        for (const client of clientList) {
          const clientUrl = new URL(client.url);
          if (
            clientUrl.origin === targetUrl.origin &&
            clientUrl.pathname === targetUrl.pathname &&
            "focus" in client
          ) {
            return client.focus().then((focused) => {
              const c = focused || client;
              c.postMessage({ type: "FOCUS_URL", url: target });
              if (c.url !== target && "navigate" in c) {
                return Promise.resolve(c.navigate(target)).catch(() => {});
              }
            });
          }
        }
        /* نافذة مفتوحة على المنصة → تركيزها ثم التوجيه للهدف */
        for (const client of clientList) {
          if (
            new URL(client.url).origin === self.location.origin &&
            "focus" in client
          ) {
            client.focus();
            if ("navigate" in client) {
              return Promise.resolve(client.navigate(target)).catch(() =>
                self.clients.openWindow(target),
              );
            }
            return client.postMessage({ type: "FOCUS_URL", url: target });
          }
        }
        /* لا نافذة مفتوحة → فتح الهدف مباشرة */
        return self.clients.openWindow(target);
      }),
  );
});

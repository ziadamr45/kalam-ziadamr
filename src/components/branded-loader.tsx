export function BrandedLoader({ label = "جارٍ التحميل…" }: { label?: string }) {
  return (
    <div
      className="fixed inset-0 z-50 flex w-full items-center justify-center overflow-hidden px-4 py-6"
      style={{ background: "var(--bg)" }}
      aria-busy="true"
      aria-label={label}
    >
      <style>{`
        .kalam-loader-reveal {
          animation: kalam-delayed-in 0.25s ease-out 0.18s both;
        }
        .kalam-loader-aura {
          animation: kalam-aura-pulse 1.15s ease-in-out infinite;
        }
        .kalam-loader-logo {
          animation: kalam-logo-breathe 1.15s ease-in-out infinite;
        }
        @keyframes kalam-delayed-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes kalam-aura-pulse {
          0%, 100% { transform: scale(0.96); opacity: 0.45; }
          50% { transform: scale(1.06); opacity: 0.95; }
        }
        @keyframes kalam-logo-breathe {
          0%, 100% { transform: scale(0.97); opacity: 0.88; }
          50% { transform: scale(1.03); opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .kalam-loader-reveal { animation: none !important; opacity: 1 !important; }
          .kalam-loader-aura { animation: none !important; opacity: 0.7 !important; }
          .kalam-loader-logo { animation: none !important; opacity: 1 !important; transform: none !important; }
        }
      `}</style>
      <div className="kalam-loader-reveal flex flex-col items-center gap-6 text-center [@media(max-height:500px)]:gap-3">
        <div className="relative flex items-center justify-center">
          <span
            className="kalam-loader-aura absolute inset-0 -m-3 rounded-[34%]"
            style={{
              background: "color-mix(in srgb, var(--accent) 18%, transparent)",
            }}
            aria-hidden
          />
          <div
            className="kalam-loader-logo relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[32%] border shadow-lift sm:h-28 sm:w-28 md:h-32 md:w-32 [@media(max-height:500px)]:h-16 [@media(max-height:500px)]:w-16"
            style={{
              background: "var(--surface)",
              borderColor: "var(--border)",
            }}
            role="img"
            aria-label="كلام له لازمة"
          >
            {/* شعار الوضع الساطع في الساطع وشعار الوضع الداكن في الداكن بلا وميض */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-light-192.png"
              alt=""
              className="h-full w-full object-cover dark:hidden"
              aria-hidden
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png"
              alt=""
              className="hidden h-full w-full object-cover dark:block"
              aria-hidden
            />
          </div>
        </div>
        <div className="space-y-1.5 [@media(max-height:500px)]:space-y-0.5">
          <p
            className="font-ui text-xl font-extrabold sm:text-2xl md:text-3xl [@media(max-height:500px)]:text-base"
            style={{ color: "var(--ink)" }}
          >
            كلام له لازمة
          </p>
          <p
            className="font-ui text-sm font-semibold sm:text-base [@media(max-height:500px)]:text-xs"
            style={{ color: "var(--ink-muted)" }}
          >
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}

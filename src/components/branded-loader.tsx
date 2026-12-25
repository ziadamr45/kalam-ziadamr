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
          animation: kalam-delayed-in 0.25s ease-out 0.16s both;
        }
        .kalam-loader-stroke {
          stroke-dasharray: 120 264;
          stroke-dashoffset: 0;
          animation: kalam-loader-trace 1.85s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
        }
        @keyframes kalam-delayed-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes kalam-loader-trace {
          0% { stroke-dashoffset: 384; stroke-dasharray: 42 342; }
          50% { stroke-dashoffset: 192; stroke-dasharray: 155 229; }
          100% { stroke-dashoffset: 0; stroke-dasharray: 42 342; }
        }
        @media (prefers-reduced-motion: reduce) {
          .kalam-loader-reveal { animation: none !important; opacity: 1 !important; }
          .kalam-loader-stroke { animation: none !important; stroke-dasharray: 384 0 !important; stroke-dashoffset: 0 !important; }
        }
      `}</style>
      <div className="kalam-loader-reveal flex flex-col items-center gap-6 text-center [@media(max-height:500px)]:gap-3">
        <div className="relative flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32 md:h-36 md:w-36 [@media(max-height:500px)]:h-20 [@media(max-height:500px)]:w-20">
          <svg
            viewBox="0 0 120 120"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden
          >
            <rect
              x="6"
              y="6"
              width="108"
              height="108"
              rx="34"
              fill="none"
              stroke="var(--border)"
              strokeWidth="2.5"
            />
            <rect
              x="6"
              y="6"
              width="108"
              height="108"
              rx="34"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="kalam-loader-stroke"
            />
          </svg>
          <div
            className="relative flex h-[78%] w-[78%] items-center justify-center overflow-hidden rounded-[30%] border shadow-soft"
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

"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { getAvatarFrameMeta } from "@/lib/avatar-frames";
import { FrameGlyph } from "@/components/avatar-frame";

const AVATAR_CACHE_KEY = "kalam_avatar_cache";
type CachedAvatar = {
  name?: string | null;
  image?: string | null;
  email?: string | null;
  avatarFrame?: string | null;
};

function LoginIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  );
}

export function AccountMenu() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [cached, setCached] = useState<CachedAvatar | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const hasSessionUser = Boolean(session?.user);
  const sessionFrame = (session?.user as { avatarFrame?: string | null } | undefined)?.avatarFrame ?? null;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(AVATAR_CACHE_KEY);
      if (raw) setCached(JSON.parse(raw) as CachedAvatar);
    } catch {}
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      const base: CachedAvatar = {
        name: session.user.name ?? null,
        image: session.user.image ?? null,
        email: session.user.email ?? null,
        avatarFrame: sessionFrame,
      };
      setCached((prev) => ({
        ...base,
        avatarFrame: sessionFrame ?? prev?.avatarFrame ?? null,
      }));
      fetch("/api/profile", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const p = d?.profile as {
            customName?: string | null;
            name?: string | null;
            customImage?: string | null;
            image?: string | null;
            avatarFrame?: string | null;
          } | undefined;
          const next: CachedAvatar = {
            name: p?.customName || p?.name || base.name,
            image: p?.customImage || p?.image || base.image,
            email: base.email,
            avatarFrame: p?.avatarFrame ?? sessionFrame ?? null,
          };
          setCached(next);
          try {
            window.localStorage.setItem(AVATAR_CACHE_KEY, JSON.stringify(next));
          } catch {}
        })
        .catch(() => {
          try {
            window.localStorage.setItem(AVATAR_CACHE_KEY, JSON.stringify(base));
          } catch {}
        });
    } else if (status === "unauthenticated") {
      setCached(null);
      try {
        window.localStorage.removeItem(AVATAR_CACHE_KEY);
      } catch {}
    }
  }, [status, session?.user, sessionFrame, pathname]);

  useEffect(() => {
    if (!open) {
      setConfirmSignOut(false);
      return;
    }
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (status === "loading" && !cached && !hasSessionUser) {
    return (
      <span
        data-tour="account-avatar"
        className="inline-block h-7 w-7 animate-pulse rounded-full"
        style={{ background: "var(--border)" }}
        aria-hidden
      />
    );
  }

  if (status === "unauthenticated" && !hasSessionUser) {
    return (
      <Link
        href={`/auth/login?callback=${encodeURIComponent(pathname || "/")}`}
        title="تسجيل الدخول بحساب Google"
        data-tour="account-avatar"
        className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition-all hover:scale-105"
        style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
      >
        <LoginIcon />
        <span className="hidden sm:inline">دخول</span>
      </Link>
    );
  }

  const u: CachedAvatar = {
    name: cached?.name ?? session?.user?.name ?? null,
    image: cached?.image ?? session?.user?.image ?? null,
    email: cached?.email ?? session?.user?.email ?? null,
    avatarFrame: sessionFrame ?? cached?.avatarFrame ?? null,
  };
  const frame = getAvatarFrameMeta(u.avatarFrame);
  const hasCustomFrame = frame.id !== "none";

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        title={u.name || "حسابي"}
        data-tour="account-avatar"
        className="relative flex h-8 w-8 items-center justify-center self-center rounded-full transition-all duration-300 hover:scale-110"
      >
        <span className="relative flex h-7 w-7 items-center justify-center">
          <span
            className={`flex h-full w-full items-center justify-center overflow-hidden rounded-full ${
              hasCustomFrame ? "p-[2px]" : "border"
            }`}
            style={
              hasCustomFrame
                ? { background: frame.ringBackground, boxShadow: frame.ringGlow }
                : { borderColor: open ? "var(--accent)" : "var(--border)" }
            }
          >
            {u.image ? (
              <Image
                src={u.image}
                alt={u.name || "صورة الحساب"}
                width={28}
                height={28}
                referrerPolicy="no-referrer"
                className={`block h-full w-full rounded-full object-cover ${
                  hasCustomFrame ? "ring-[1.5px] ring-(--surface)" : ""
                }`}
              />
            ) : (
              <span
                className={`flex h-full w-full items-center justify-center rounded-full text-xs font-bold ${
                  hasCustomFrame ? "ring-[1.5px] ring-(--surface)" : ""
                }`}
                style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
              >
                {(u.name || "ق").trim().charAt(0)}
              </span>
            )}
          </span>
          {frame.badgeKind && (
            <span
              aria-hidden
              className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border text-white shadow-soft"
              style={{ background: frame.badgeBg ?? "var(--accent)", borderColor: "var(--surface)" }}
            >
              <FrameGlyph kind={frame.badgeKind} size={7} />
            </span>
          )}
        </span>
      </button>

      {open && (
        <div
          className="absolute left-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border shadow-lift animate-fade-in"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <div className="border-b px-4 py-3 text-right" style={{ borderColor: "var(--border)" }}>
            <p className="truncate text-sm font-bold" style={{ color: "var(--ink)" }}>
              {u.name || "قارئ كلام له لازمة"}
            </p>
            {u.email && (
              <p className="mt-0.5 text-right text-[11px]" style={{ color: "var(--ink-muted)" }}>
                <span dir="ltr" className="inline-block max-w-full truncate align-bottom">
                  {u.email}
                </span>
              </p>
            )}
          </div>
          <nav className="p-2 text-sm">
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 transition-colors hover:bg-(--accent-soft)"
              style={{ color: "var(--ink)" }}
            >
              ملفي الشخصي
            </Link>
            <Link
              href="/saved"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 transition-colors hover:bg-(--accent-soft)"
              style={{ color: "var(--ink)" }}
            >
              قراءاتي المحفوظة
            </Link>
            <Link
              href="/profile?tab=settings"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 transition-colors hover:bg-(--accent-soft)"
              style={{ color: "var(--ink)" }}
            >
              الإعدادات والتفضيلات
            </Link>
            <Link
              href="/profile?tab=security"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 transition-colors hover:bg-(--accent-soft)"
              style={{ color: "var(--ink)" }}
            >
              الأمان والجلسات
            </Link>
            <div className="my-1 h-px" style={{ background: "var(--border)" }} aria-hidden />
            {confirmSignOut ? (
              <div
                className="rounded-xl border p-2.5 text-right"
                style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}
              >
                <p className="mb-2 text-xs font-bold" style={{ color: "var(--ink)" }}>
                  هل تريد تسجيل الخروج؟
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={async () => {
                      setSigningOut(true);
                      try {
                        window.localStorage.removeItem("kalam_was_logged_in");
                        window.localStorage.removeItem(AVATAR_CACHE_KEY);
                      } catch {}
                      await signOut({ redirectTo: "/" });
                    }}
                    className="flex-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white transition-opacity disabled:opacity-60"
                    style={{ background: "#b4443c" }}
                  >
                    {signingOut ? "جارٍ الخروج…" : "تأكيد الخروج"}
                  </button>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => setConfirmSignOut(false)}
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                    style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmSignOut(true)}
                className="block w-full rounded-xl px-3 py-2 text-right transition-colors hover:bg-(--accent-soft)"
                style={{ color: "#b4443c" }}
              >
                تسجيل الخروج
              </button>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
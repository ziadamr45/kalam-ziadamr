"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { displayName, validateCustomName, validateBio } from "@/lib/identity";
import { FramedAvatar } from "@/components/avatar-frame";
import { SocialPlatformIcon } from "@/components/social-platform-icon";
import {
  SOCIAL_LINK_KEYS,
  SOCIAL_LINK_LABELS,
  type VerifiedSocialLinks,
} from "@/lib/verification-meta";

type Initial = {
  customName: string | null;
  customImage: string | null;
  bio: string | null;
  extendedBio?: string | null;
  verifiedSocialLinks?: VerifiedSocialLinks;
};

export function ProfileEditor({
  googleName,
  googleImage,
  avatarFrame,
  initial,
  isVerified = false,
  sealColor = "#2563EB",
  sealLabel = "حساب موثّق",
}: {
  googleName: string | null;
  googleImage: string | null;
  avatarFrame?: string | null;
  initial: Initial;
  isVerified?: boolean;
  sealColor?: string;
  sealLabel?: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initial.customName ?? "");
  const [bio, setBio] = useState(initial.bio ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(initial.customImage);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [extendedBio, setExtendedBio] = useState(initial.extendedBio ?? "");
  const [links, setLinks] = useState<VerifiedSocialLinks>(initial.verifiedSocialLinks ?? {});
  const [showPreview, setShowPreview] = useState(false);

  const currentAvatar = imageUrl || googleImage;
  const nameError = name.trim() ? validateCustomName(name) : null;
  const bioError = bio.trim() ? validateBio(bio) : null;
  const dirty =
    name.trim() !== (initial.customName ?? "") ||
    bio.trim() !== (initial.bio ?? "") ||
    (imageUrl ?? "") !== (initial.customImage ?? "") ||
    (isVerified && extendedBio.trim() !== (initial.extendedBio ?? "")) ||
    (isVerified &&
      SOCIAL_LINK_KEYS.some((k) => (links[k] ?? "") !== (initial.verifiedSocialLinks?.[k] ?? "")));

  const uploadAvatar = async (file: File) => {
    setMessage(null);
    if (!file.type.startsWith("image/")) {
      setMessage({ ok: false, text: "تُقبل الصور فقط (JPG / PNG / WebP)" });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setMessage({ ok: false, text: "الصورة أكبر من 8MB — اختر صورة أخف" });
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("filename", file.name);
      form.append("folder", "account");
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data?.error || "تعذر رفع الصورة");
      setImageUrl(data.url as string);
      setMessage({ ok: true, text: "رُفعت الصورة — اضغط «حفظ التغييرات» لتثبيتها" });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "تعذر رفع الصورة" });
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (nameError || bioError) {
      setMessage({ ok: false, text: nameError ?? (bioError as string) });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customName: name.trim() || null,
          customImage: imageUrl,
          bio: bio.trim() || null,
          ...(isVerified
            ? {
                extendedBio: extendedBio.trim() || null,
                verifiedSocialLinks: SOCIAL_LINK_KEYS.some((k) => links[k]?.trim())
                  ? Object.fromEntries(
                      SOCIAL_LINK_KEYS.filter((k) => links[k]?.trim()).map((k) => [k, links[k]?.trim()]),
                    )
                  : null,
              }
            : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ ok: false, text: data?.error || "تعذر حفظ التغييرات" });
        return;
      }
      setMessage({ ok: true, text: "حُفظت هويتك المعروضة — تظهر الآن في كل أركان المنصة" });
      router.refresh();
    } catch {
      setMessage({ ok: false, text: "انقطع الاتصال — أعد المحاولة" });
    } finally {
      setBusy(false);
    }
  };

  const previewName = displayName({ customName: name.trim() || null, name: googleName });
  const filledLinks = SOCIAL_LINK_KEYS.filter((k) => Boolean(links[k]?.trim()));

  return (
    <div
      className="rounded-3xl border p-6 shadow-soft sm:p-8"
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}
    >
      <h2 className="font-ui mb-1 text-lg font-bold" style={{ color: "var(--ink)" }}>
        هويتي المعروضة
      </h2>
      <p className="mb-6 text-xs leading-6" style={{ color: "var(--ink-muted)" }}>
        تسجيل الدخول عبر Google بوابة توثيق وأمان فقط. أما اسمك وصورتك أمام القرّاء فأنت صاحب القرار فيها.
      </p>

      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) uploadAvatar(file);
            }}
            disabled={uploading}
            aria-label="تغيير الصورة الشخصية"
            className={`group relative inline-flex cursor-pointer items-center justify-center rounded-full p-2.5 transition-all hover:brightness-95 ${
              dragging ? "scale-105 outline-dashed outline-2 outline-(--accent)" : ""
            } disabled:opacity-70`}
            title="انقر أو أفلِت صورتك هنا — تُحسَّن تلقائيًا وتُرفع بجودة مناسبة"
          >
            <FramedAvatar
              src={currentAvatar}
              alt="صورتي الشخصية"
              fallbackLetter={displayName({ customName: name, name: googleName }).charAt(0)}
              frameId={avatarFrame}
              size="lg"
            />
          </button>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-soft transition-all hover:scale-105 active:scale-95 disabled:opacity-60"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            {uploading ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" className="animate-spin">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
            )}
            <span>{uploading ? "جارٍ الرفع…" : "تغيير الصورة"}</span>
          </button>

          <div className="flex flex-col items-center gap-0.5 text-center">
            <p className="text-[11px] leading-4" style={{ color: "var(--ink-muted)" }}>
              {imageUrl ? "صورة مخصصة" : googleImage ? "صورة Google الحالية" : "لا صورة بعد"}
            </p>
            {imageUrl && (
              <button
                type="button"
                onClick={() => {
                  setImageUrl(null);
                  setMessage({ ok: true, text: "ستعود صورة Google الأصلية بعد الحفظ" });
                }}
                className="text-[11px] font-bold leading-5 underline-offset-2 hover:underline"
                style={{ color: "var(--accent-strong)" }}
              >
                استرجاع صورة Google الأصلية
              </button>
            )}
          </div>

          {message && (
            <div
              className="mt-1 flex w-full flex-col items-center gap-2 rounded-2xl px-3.5 py-2.5 text-center text-xs font-bold leading-6 sm:hidden"
              style={{
                background: message.ok ? "var(--accent-soft)" : "rgba(220,38,38,0.08)",
                color: message.ok ? "var(--accent-strong)" : "#DC2626",
              }}
            >
              <span>{message.text}</span>
              {dirty && (
                <button
                  type="button"
                  onClick={save}
                  disabled={busy || uploading}
                  className="rounded-full px-5 py-1.5 text-xs font-bold shadow-soft transition-all active:scale-95 disabled:opacity-50"
                  style={{ background: "var(--accent)", color: "#fff" }}
                >
                  {busy ? "جارٍ الحفظ.." : "حفظ التغييرات"}
                </button>
              )}
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadAvatar(file);
              e.target.value = "";
            }}
          />
        </div>

        <div className="min-w-0 flex-1 space-y-4 text-right">
          <div>
            <label htmlFor="custom-name" className="mb-1.5 block text-xs font-bold" style={{ color: "var(--ink)" }}>
              الاسم المعروض للقرّاء
            </label>
            <input
              id="custom-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setMessage(null);
              }}
              maxLength={40}
              placeholder={googleName || "اكتب اسمك كما تريد أن يقرؤه الناس"}
              className="w-full rounded-xl border bg-transparent px-4 py-3 text-sm outline-hidden transition-colors focus:border-(--accent)"
              style={{
                borderColor: nameError ? "#DC2626" : "var(--border)",
                color: "var(--ink)",
              }}
            />
            <p className="mt-1.5 text-[11px]" style={{ color: nameError ? "#DC2626" : "var(--ink-muted)" }}>
              {nameError ?? (googleName ? `اسم Google الأصلي: ${googleName}` : "حرفان حتى 40 حرفًا")}
            </p>
          </div>

          <div>
            <label htmlFor="custom-bio" className="mb-1.5 block text-xs font-bold" style={{ color: "var(--ink)" }}>
              نبذتك الفكرية <span style={{ color: "var(--ink-muted)", fontWeight: 400 }}>(اختيارية)</span>
            </label>
            <textarea
              id="custom-bio"
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                setMessage(null);
              }}
              rows={3}
              maxLength={200}
              placeholder="عبارة مقتضبة تعبّر عنك — «أقرأ لأفهم» مثلًا"
              className="w-full resize-none rounded-xl border bg-transparent px-4 py-3 text-sm leading-7 outline-hidden transition-colors focus:border-(--accent)"
              style={{
                borderColor: bioError ? "#DC2626" : "var(--border)",
                color: "var(--ink)",
              }}
            />
            <p className="mt-1.5 flex justify-between text-[11px]" style={{ color: bioError ? "#DC2626" : "var(--ink-muted)" }}>
              <span>{bioError ?? "تظهر في بطاقة ملفك الشخصي وفي النقاشات"}</span>
              <span>{bio.length}/200</span>
            </p>
          </div>

          {isVerified && (
            <div
              className="rounded-2xl border p-4 text-right"
              style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}
            >
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center justify-start gap-1.5 text-right text-xs font-bold" style={{ color: "var(--accent-strong)" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0">
                    <path d="M12 1.5l2.5 2.1 3.2-.4 1.2 3 3 1.2-.4 3.2L23.5 12l-2 2.4.4 3.2-3 1.2-1.2 3-3.2-.4L12 23.5l-2.5-2.1-3.2.4-1.2-3-3-1.2.4-3.2L.5 12l2-2.4-.4-3.2 3-1.2 1.2-3 3.2.4L12 1.5z" />
                    <path d="M10.6 15.7l-3-3 1.3-1.3 1.7 1.7 4.5-4.5 1.3 1.3-5.8 5.8z" fill="#fff" />
                  </svg>
                  <span>بطاقتك الفكرية الموسعة</span>
                </p>
                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors hover:bg-(--accent-soft)"
                  style={{
                    borderColor: showPreview ? "var(--accent)" : "var(--border)",
                    color: "var(--accent-strong)",
                    background: showPreview ? "var(--accent-soft)" : "var(--surface)",
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <span>{showPreview ? "إخفاء المعاينة" : "معاينة بطاقتك كما يراها القرّاء"}</span>
                </button>
              </div>
              <p className="mb-3 text-right text-[11px] leading-5" style={{ color: "var(--ink-muted)" }}>
                امتياز توثيقك الرسمي: من يضغط على اسمك في النقاشات يرى نبذتك الموسعة وروابطك الشخصية.
              </p>

              {showPreview && (
                <div
                  className="mb-4 rounded-2xl border p-4 text-right shadow-soft animate-fade-in"
                  style={{ borderColor: "var(--accent)", background: "var(--surface)" }}
                >
                  <div className="mb-2.5 flex items-center gap-2.5">
                    <FramedAvatar
                      src={currentAvatar}
                      alt={previewName}
                      fallbackLetter={previewName.charAt(0)}
                      frameId={avatarFrame}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold" style={{ color: "var(--ink)" }}>
                          {previewName}
                        </span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill={sealColor} aria-hidden className="shrink-0">
                          <path d="M12 1.5l2.5 2.1 3.2-.4 1.2 3 3 1.2-.4 3.2L23.5 12l-2 2.4.4 3.2-3 1.2-1.2 3-3.2-.4L12 23.5l-2.5-2.1-3.2.4-1.2-3-3-1.2.4-3.2L.5 12l2-2.4-.4-3.2 3-1.2 1.2-3 3.2.4L12 1.5z" />
                          <path d="M10.6 15.7l-3-3 1.3-1.3 1.7 1.7 4.5-4.5 1.3 1.3-5.8 5.8z" fill="#fff" />
                        </svg>
                      </div>
                      <p className="text-[11px] font-bold" style={{ color: sealColor }}>
                        بطاقة {sealLabel}
                      </p>
                    </div>
                  </div>
                  {extendedBio.trim() ? (
                    <p className="whitespace-pre-line text-[13px] leading-7" style={{ color: "var(--ink)" }}>
                      {extendedBio.trim()}
                    </p>
                  ) : bio.trim() ? (
                    <p className="whitespace-pre-line text-[13px] leading-7" style={{ color: "var(--ink)" }}>
                      {bio.trim()}
                    </p>
                  ) : (
                    <p className="text-[12px]" style={{ color: "var(--ink-muted)" }}>
                      لم تكتب نبذتك الفكرية الموسعة بعد.
                    </p>
                  )}
                  {filledLinks.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {filledLinks.map((k) => (
                        <span
                          key={k}
                          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold"
                          style={{ borderColor: "var(--border)", color: "var(--accent-strong)" }}
                        >
                          <SocialPlatformIcon platform={k} size={12} />
                          <span>{SOCIAL_LINK_LABELS[k]}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <label htmlFor="extended-bio" className="mb-1.5 block text-right text-xs font-bold" style={{ color: "var(--ink)" }}>
                نبذة فكرية موسعة <span style={{ color: "var(--ink-muted)", fontWeight: 400 }}>(حتى 1200 حرف)</span>
              </label>
              <textarea
                id="extended-bio"
                value={extendedBio}
                onChange={(e) => {
                  setExtendedBio(e.target.value);
                  setMessage(null);
                }}
                rows={5}
                maxLength={1200}
                placeholder="اهتماماتك الفكرية، مشاريعك، اتجاهاتك القرائية، وخلاصة تجربتك — هذه بطاقتك أمام القراء"
                className="w-full resize-y rounded-xl border bg-transparent px-4 py-3 text-sm leading-7 outline-hidden transition-colors focus:border-(--accent)"
                style={{ borderColor: "var(--border)", color: "var(--ink)" }}
              />
              <p className="mt-1 text-right text-[11px]" style={{ color: "var(--ink-muted)" }}>
                {extendedBio.length}/1200
              </p>

              <p className="mb-2 mt-4 block text-right text-xs font-bold" style={{ color: "var(--ink)" }}>
                روابطك الاجتماعية العامة
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {SOCIAL_LINK_KEYS.map((k) => (
                  <div key={k}>
                    <label
                      htmlFor={`link-${k}`}
                      className="mb-1 flex items-center gap-1.5 text-[11px] font-bold"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      <SocialPlatformIcon platform={k} size={13} />
                      <span>{SOCIAL_LINK_LABELS[k]}</span>
                    </label>
                    <input
                      id={`link-${k}`}
                      type="url"
                      dir="ltr"
                      value={links[k] ?? ""}
                      onChange={(e) => {
                        setLinks((prev) => ({ ...prev, [k]: e.target.value }));
                        setMessage(null);
                      }}
                      placeholder="https://..."
                      maxLength={300}
                      className="w-full rounded-xl border bg-transparent px-3 py-2.5 text-left text-xs outline-hidden transition-colors focus:border-(--accent)"
                      style={{ borderColor: "var(--border)", color: "var(--ink)" }}
                    />
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-right text-[11px] leading-5" style={{ color: "var(--ink-muted)" }}>
                تظهر بطاقتك الفكرية كاملةً (النبذة الموسعة والروابط المضافة) تلقائيًا عند الضغط على اسمك في النقاشات — وتُهمل الحقول الفارغة.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={save}
              disabled={busy || uploading || (!dirty && !message)}
              className="rounded-full px-6 py-2.5 text-sm font-bold shadow-soft transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              {busy ? "جارٍ الحفظ.." : "حفظ التغييرات"}
            </button>
            {dirty && !busy && (
              <span className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                لديك تغييرات غير محفوظة
              </span>
            )}
          </div>

          {message && (
            <p
              className="rounded-xl px-4 py-3 text-xs font-bold leading-6"
              style={{
                background: message.ok ? "var(--accent-soft)" : "rgba(220,38,38,0.08)",
                color: message.ok ? "var(--accent-strong)" : "#DC2626",
              }}
            >
              {message.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

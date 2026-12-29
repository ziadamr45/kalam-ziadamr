"use client";

import { useState } from "react";
import { FramedAvatar } from "@/components/avatar-frame";
import { ZoomableImageLightbox } from "@/components/zoomable-image-lightbox";

export function ProfileAvatarLightbox({
  src,
  alt,
  frameId,
}: {
  src: string;
  alt: string;
  frameId?: string | null;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="عرض الصورة الشخصية كاملة"
        title="اضغط لعرض الصورة كاملة"
        className="group relative inline-flex cursor-zoom-in rounded-full transition-transform hover:scale-[1.03] focus:outline-hidden focus-visible:ring-2"
      >
        <FramedAvatar
          src={src}
          alt={alt}
          fallbackLetter={alt.charAt(0)}
          frameId={frameId}
          size="lg"
        />
      </button>

      <ZoomableImageLightbox
        open={open}
        onClose={() => setOpen(false)}
        src={src}
        alt={alt}
        ariaLabel={`صورة ${alt}`}
        referrerPolicy="no-referrer"
      />
    </>
  );
}

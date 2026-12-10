"use client";

// The LinkedIn tab's "Photo & banner" row. The bookmarklet sends the image addresses
// on its own; anyone who pasted text can add a screenshot of the top of their profile.

import { useRef } from "react";
import { Check, ImagePlus, X } from "lucide-react";
import type { ProfileImages } from "@/lib/bookmarklet";
import { PlainButton } from "@/components/plain-button";

export type Screenshot = { data: string; name: string } | null;

// Shrink to at most 1600px wide as JPEG, so the upload stays well under the size limit.
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / bmp.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
}

export function PhotoInput({
  images,
  screenshot,
  onScreenshot,
}: {
  images: ProfileImages;
  screenshot: Screenshot;
  onScreenshot: (s: Screenshot) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const fromLinkedIn = Boolean(images.photo || images.banner);

  if (fromLinkedIn && !screenshot) {
    const noPhoto = images.photo === "none";
    const noBanner = images.banner === "none";
    const msg = noPhoto && noBanner
      ? "No photo or banner. Both cost points."
      : noPhoto
      ? "No photo. Costs points."
      : noBanner
      ? "No custom banner. Costs points."
      : "Photo and banner graded.";
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Check className="size-4 shrink-0 text-pass" aria-hidden /> {msg}
      </p>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-white/70 bg-white/55 px-3 py-2.5 text-sm">
      {screenshot ? (
        <>
          <span className="flex min-w-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- an inline preview of a local file */}
            <img src={`data:image/jpeg;base64,${screenshot.data}`} alt="" className="h-8 w-14 shrink-0 rounded object-cover" />
            <span className="truncate">{screenshot.name}</span>
          </span>
          <button type="button" onClick={() => onScreenshot(null)} aria-label="Remove screenshot" className="cursor-pointer rounded p-1 text-muted-foreground hover:text-foreground">
            <X className="size-4" />
          </button>
        </>
      ) : (
        <>
          <span className="text-muted-foreground">
            <span className="font-medium text-foreground">Photo &amp; banner</span>
          </span>
          <PlainButton
            type="button"
            size="sm"
            material="tinted"
            className="shrink-0 bg-white/80 text-foreground"
            onClick={() => ref.current?.click()}
            iconPosition="start"
            icon={<ImagePlus className="size-3.5" aria-hidden />}
          >
            Add
          </PlainButton>
        </>
      )}
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onScreenshot({ data: await shrink(f), name: f.name });
        }}
      />
    </div>
  );
}

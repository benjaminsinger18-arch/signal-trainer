"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Copy, Download, Info, Share } from "lucide-react";
import { PlainButton } from "@/components/plain-button";
import { gradeCardFilename, gradeCardPng, type GradeCardPillar } from "@/lib/grade-card";

type Action = "copy" | "download" | "share";

export function ShareGrade({
  letter,
  score,
  target,
  pillars,
}: {
  letter: string;
  score: number;
  target: string;
  pillars: GradeCardPillar[];
}) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [done, setDone] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [info, setInfo] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteId = useId();

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  useEffect(() => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") return;
    try {
      const file = new File(["png"], "grade.png", { type: "image/png" });
      setCanShare(!navigator.canShare || navigator.canShare({ files: [file] }));
    } catch {
      setCanShare(false);
    }
  }, []);

  useEffect(() => {
    if (!info) return;
    const down = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setInfo(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInfo(false);
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [info]);

  const flash = (action: Action, text: string) => {
    setDone(action);
    setNote(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setDone(null);
      setNote("");
    }, 1800);
  };

  const card = () => gradeCardPng({ letter, score, target, pillars });

  const run = async (action: Action) => {
    if (busy) return;
    setBusy(action);
    setDone(null);
    setNote("");
    try {
      if (action === "copy") {
        // Pass the blob promise straight through so Safari still treats this as a user gesture.
        const pending = card();
        await navigator.clipboard.write([new ClipboardItem({ "image/png": pending })]);
        flash("copy", "Copied");
      } else if (action === "download") {
        const blob = await card();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = gradeCardFilename(score);
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        flash("download", "Saved");
      } else {
        const blob = await card();
        const file = new File([blob], gradeCardFilename(score), { type: "image/png" });
        if (navigator.canShare && !navigator.canShare({ files: [file] })) throw new Error("share");
        await navigator.share({ files: [file], title: "Signal Trainer" });
        flash("share", "Shared");
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      flash(action, "Failed");
    } finally {
      setBusy(null);
    }
  };

  const label = (action: Action, idle: string) => (done === action && note ? note : idle);

  return (
    <div ref={box} className="relative space-y-1.5" onBlur={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) setInfo(false);
    }}>
      <div role="group" aria-label="Share grade" className="grid grid-cols-2 gap-1.5">
        <PlainButton
          size="sm"
          icon={<Copy />}
          iconPosition="start"
          className="w-full bg-white/80 !px-2 text-foreground"
          disabled={busy !== null}
          aria-busy={busy === "copy"}
          onClick={() => void run("copy")}
        >
          {label("copy", "Copy image")}
        </PlainButton>
        <PlainButton
          size="sm"
          icon={<Download />}
          iconPosition="start"
          className="w-full bg-white/80 !px-2 text-foreground"
          disabled={busy !== null}
          aria-busy={busy === "download"}
          onClick={() => void run("download")}
        >
          {label("download", "Download")}
        </PlainButton>
        {canShare && (
          <PlainButton
            size="sm"
            icon={<Share />}
            iconPosition="start"
            className="w-full bg-white/80 !px-2 text-foreground"
            disabled={busy !== null}
            aria-busy={busy === "share"}
            onClick={() => void run("share")}
          >
            {label("share", "Share")}
          </PlainButton>
        )}
        <button
          type="button"
          className={`inline-flex size-9 items-center justify-center rounded-full border border-black/10 bg-white/80 text-muted-foreground hover:text-foreground ${canShare ? "justify-self-end" : "col-span-2 justify-self-center"}`}
          aria-expanded={info}
          aria-controls={noteId}
          aria-describedby={info ? noteId : undefined}
          onClick={() => setInfo((v) => !v)}
        >
          <Info className="size-3.5" aria-hidden />
          <span className="sr-only">What&apos;s shared</span>
        </button>
      </div>
      <p id={noteId} hidden={!info} className="rounded-md bg-foreground px-2.5 py-1.5 text-center text-xs leading-snug text-background">
        Letter, score, target, pillars. No profile.
      </p>
      <span className="sr-only" aria-live="polite">
        {note}
      </span>
    </div>
  );
}

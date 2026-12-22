"use client";

// LinkedIn import: three icon steps. Drag the bookmarklet up once, open his profile from
// a pasted link, click the bookmark there. The bookmarklet sends the page back here.
import { useEffect, useRef, useState, type RefObject } from "react";
import { ArrowUp, Bookmark, Check, ExternalLink, MousePointerClick } from "lucide-react";
import { BOOKMARKLET_VERSION } from "@/lib/bookmarklet";
import { GlassButton } from "@/components/liquid-glass";
import { BookmarkletDemo, Keys, useIsMac } from "@/components/bookmarklet-demo";

const LinkedInLogo = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
  </svg>
);

// Versioned: a new bookmarklet clears the ✓ until the new one is dragged.
const DRAGGED = `st-bookmark-dragged-v${BOOKMARKLET_VERSION}`;
// Old builds kept the pasted link here; it is cleared so the box always starts empty.
const OLD_LINK = "st-linkedin-link";

// "linkedin.com/in/jane-doe-12?x" or a bare slug → https://www.linkedin.com/in/jane-doe-12/
export function profileUrl(raw: string) {
  const s = raw.trim();
  if (!s) return "https://www.linkedin.com/in/me/";
  const m = s.match(/linkedin\.com\/in\/([^/?#\s]+)/i) ?? (/^[\w-]{3,100}$/.test(s) ? [s, s] : null);
  return m ? `https://www.linkedin.com/in/${m[1]}/` : null;
}

function Step({ n, icon, tint, label, done, children }: { n: number; icon: React.ReactNode; tint: string; label: string; done?: boolean; children?: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 bg-white/55 p-4">
      <div className="flex items-center gap-2.5">
        <span className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in oklab, ${tint} 14%, transparent)`, color: tint }}>
          {icon}
          <span
            className={`absolute -right-1.5 -top-1.5 inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold ring-2 ring-card ${done ? "bg-pass text-white" : "bg-foreground text-background"}`}
          >
            {done ? <Check className="size-3" strokeWidth={3} aria-label="Done" /> : n}
          </span>
        </span>
        <span className="font-medium tracking-tight">{label}</span>
      </div>
      {children}
    </li>
  );
}

// The demo shows until he has dragged the button or pasted a profile. His own Show or Hide wins and is remembered.
const DEMO = "st-demo";
export function useDemo(hasProfile: boolean) {
  const [dragged, setDragged] = useState(false);
  const [parked, setParked] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  useEffect(() => {
    const d = localStorage.getItem(DRAGGED) === "1";
    setDragged(d);
    setParked(d);
    setChoice(localStorage.getItem(DEMO));
  }, []);
  const shown = choice ? choice === "show" : !parked && !hasProfile;
  return {
    shown,
    dragged,
    toggle: () => {
      const next = shown ? "hide" : "show";
      localStorage.setItem(DEMO, next);
      setChoice(next);
    },
    dragStart: () => {
      localStorage.setItem(DRAGGED, "1");
      setDragged(true);
    },
    // Hidden only once the drag ends: moving the button mid-drag makes Chrome drop it.
    dragEnd: () => setParked(true),
  };
}
export type Demo = ReturnType<typeof useDemo>;

export function LinkedInImport({ bookmarkRef, onNote, demo }: { bookmarkRef: RefObject<HTMLAnchorElement | null>; onNote: (n: string) => void; demo: Demo }) {
  const { dragged } = demo;
  const [link, setLink] = useState("");
  const [bad, setBad] = useState(false);
  const mac = useIsMac();
  // Bookmarks bar shortcut: this visitor's OS first.
  const shortcuts = [
    { os: "Mac", keys: ["⌘", "⇧", "B"], mine: mac },
    { os: "Windows", keys: ["Ctrl", "⇧", "B"], mine: !mac },
  ].sort((a, b) => Number(b.mine) - Number(a.mine));

  useEffect(() => {
    localStorage.removeItem(OLD_LINK);
  }, []);

  // Open is a real link (target=_blank), not window.open: browsers never block a link click as a popup.
  const url = profileUrl(link);
  const openRef = useRef<HTMLAnchorElement>(null);

  return (
    <div className="flex flex-col gap-3">
    {demo.shown && <BookmarkletDemo />}
    <ol className="grid gap-px overflow-hidden rounded-2xl border border-white/70 bg-white/70 text-sm sm:grid-cols-[auto_minmax(0,1fr)_auto]">
      <Step n={1} done={dragged} tint="#2e6be6" label="Drag to bar" icon={<ArrowUp className="size-5" strokeWidth={2.25} aria-hidden />}>
        <a
          ref={bookmarkRef}
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onNote("Drag it to your bookmarks bar.");
          }}
          onDragStart={demo.dragStart}
          onDragEnd={demo.dragEnd}
          title="Drag to your bookmarks bar"
          className="inline-flex min-h-10 cursor-grab items-center whitespace-nowrap justify-center gap-2 rounded-2xl bg-foreground px-3 text-sm font-medium text-background transition-opacity hover:opacity-90 active:cursor-grabbing"
        >
          <Bookmark className="size-4" aria-hidden /> Grade my LinkedIn
        </a>
        <div className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-foreground">Show bookmarks bar</span>
          {shortcuts.map((s) => (
            <span key={s.os} className={`flex items-center gap-1.5 ${s.mine ? "" : "opacity-55"}`}>
              <Keys keys={s.keys} />
              <span className="text-muted-foreground">{s.os}</span>
            </span>
          ))}
        </div>
      </Step>

      <Step n={2} tint="#0a66c2" label="Open profile" icon={<LinkedInLogo />}>
        <label htmlFor="li-link" className="-mb-1 text-xs font-medium">Paste your LinkedIn link</label>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            openRef.current?.click();
          }}
        >
          <input
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              setBad(false);
            }}
            id="li-link"
            placeholder="linkedin.com/in/you"
            aria-invalid={bad}
            className={`min-h-10 w-full min-w-0 rounded-2xl border bg-white/55 px-3 text-sm outline-none focus:border-[#2e6be6]/60 focus:ring-4 focus:ring-[#2e6be6]/10 ${bad ? "border-pen" : "border-white/70"}`}
          />
          <GlassButton
            asChild
            size="md"
            material="tinted"
            className="bg-white/80 text-foreground shrink-0"
            icon={<ExternalLink className="size-3.5" aria-hidden />}
            iconPosition="end"
          >
            <a
              ref={openRef}
              href={url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (!url) {
                  e.preventDefault();
                  setBad(true);
                }
              }}
            >
              Open
            </a>
          </GlassButton>
        </form>
      </Step>

      <Step n={3} tint="#7a4fe0" label="Click it" icon={<MousePointerClick className="size-5" strokeWidth={2.25} aria-hidden />} />
    </ol>
    </div>
  );
}

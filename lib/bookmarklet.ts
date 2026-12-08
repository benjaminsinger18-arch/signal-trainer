// "Grade my LinkedIn" bookmarklet. Runs on the user's own LinkedIn profile, in their
// logged-in browser: scrolls so every section loads (LinkedIn now scrolls inside <main>,
// not the page, so it scrolls whichever box scrolls furthest), opens "see more", reads the page
// text, then opens Signal Trainer with the text in the URL fragment (#linkedin=...).
// The fragment never leaves the browser, and LinkedIn's CSP blocks sending data out
// with fetch, so navigating is the only way across. It also passes the addresses of
// the profile photo and banner (&photo=...&banner=...), so the server can rate them.

export const HASH_KEY = "linkedin";
// Bumped whenever the bookmarklet's code changes. A saved bookmark keeps the code from the
// day it was dragged, so the page checks this and asks old bookmarks to be replaced.
export const BOOKMARKLET_VERSION = 6;
export const MAX_CHARS = 58_000;

const SOURCE = (origin: string) => `(async()=>{
const O=${JSON.stringify(origin)};
if(!/(^|\\.)linkedin\\.com$/.test(location.hostname)||!/^\\/in\\//.test(location.pathname)){alert("Open your LinkedIn profile (linkedin.com/in/...) and click Grade my LinkedIn again.");return}
const d=document.createElement("div");
d.style.cssText="position:fixed;z-index:2147483647;top:16px;right:16px;background:#111;color:#fff;padding:12px 16px;border-radius:8px;font:14px system-ui;box-shadow:0 4px 12px rgba(0,0,0,.3)";
d.textContent="Signal Trainer: reading your profile...";
document.body.appendChild(d);
const w=ms=>new Promise(r=>setTimeout(r,ms));
let vs="",vk=0;
const vt=document.querySelector('main a[componentkey^="ProfileVerificationTriggerRef"],main button[componentkey^="ProfileVerificationTriggerRef"]');
if(vt){try{vt.click();let L=[];for(let i=0;i<12&&!L.length;i++){await w(250);L=document.body.innerText.match(/Verified using[^\\n]*/g)||[]}
for(const l of L)vs+=/government|identity|passport|driver|CLEAR|Persona/i.test(l)?"i":/education|school|student/i.test(l)?"e":"w";vk=L.length?1:-1;
const dn=[...document.querySelectorAll("button")].find(b=>/^\\s*Done\\s*$/.test(b.innerText||""));if(dn)dn.click();else document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));await w(800)}catch(e){}}
let el=document.scrollingElement||document.documentElement;
for(const e of document.querySelectorAll("main,body>div,body>div>div")){if(/(auto|scroll)/.test(getComputedStyle(e).overflowY)&&e.scrollHeight-e.clientHeight>el.scrollHeight-el.clientHeight)el=e}
let last=-1;
for(let i=0;i<60;i++){el.scrollBy(0,el.clientHeight);await w(250);if(el.scrollTop+el.clientHeight>=el.scrollHeight-5){if(el.scrollHeight===last)break;last=el.scrollHeight;await w(600)}}
document.querySelectorAll("button").forEach(b=>{if(/^\\s*(…|\\.\\.\\.)?\\s*see more\\s*$/i.test(b.innerText||""))b.click()});
await w(400);
el.scrollTo(0,0);
const m=document.querySelector("main")||document.body;
const t=(m.innerText||"").replace(/[ \\t]+\\n/g,"\\n").replace(/\\n{3,}/g,"\\n\\n").trim().slice(0,${MAX_CHARS});
if(t.length<100){d.textContent="Signal Trainer: couldn't read this page. Copy and paste it instead.";return}
const src=[...m.querySelectorAll("img")].map(i=>i.currentSrc||i.src||"");
const ph=src.find(s=>/profile-(display|framed)photo/.test(s));
const bn=src.find(s=>/profile-displaybackgroundimage/.test(s));
const ghost=[...m.querySelectorAll("img")].some(i=>/ghost/i.test((i.className||"")+" "+(i.src||"")));
let x="";
if(ph)x="&photo="+encodeURIComponent(ph)+"&banner="+(bn?encodeURIComponent(bn):"none");
else if(ghost)x="&photo=none"+(bn?"&banner="+encodeURIComponent(bn):"");
x+="&verified="+(m.querySelector('[componentkey^="ProfileVerificationTriggerRef"],svg[aria-label*="verifications" i]')?1:0);
if(vt&&vk)x+="&verifs="+(vk>0?vs:"-");
const U=O+"/#${HASH_KEY}="+encodeURIComponent(t)+x+"&v=${BOOKMARKLET_VERSION}";
d.textContent="Signal Trainer: opening...";
location.href=U;
setTimeout(()=>{d.textContent="";const a=document.createElement("a");a.href=U;a.textContent="Open Signal Trainer →";a.style.cssText="color:#fff;text-decoration:underline;font-weight:600";d.appendChild(a)},3000);
})();`;

export function bookmarkletHref(origin: string) {
  return "javascript:" + encodeURIComponent(SOURCE(origin).replace(/\n/g, ""));
}

// What the bookmarklet found for each image: an address, "none" (it can tell there isn't
// one), or nothing (it couldn't tell, so the check is skipped).
// verifs: one letter per LinkedIn verification found: i = identity, w = workplace, e = school. Empty = none.
export type ProfileImages = { photo?: string; banner?: string; verified?: boolean; verifs?: string };
export type FromBookmarklet = { text: string; images: ProfileImages; outdated: boolean };

// Read and clear #linkedin=...&photo=...&banner=... so a reload doesn't regrade.
export function takeProfileFromHash(): FromBookmarklet | null {
  if (typeof window === "undefined") return null;
  const prefix = `#${HASH_KEY}=`;
  const hash = window.location.hash;
  if (!hash.startsWith(prefix)) return null;
  history.replaceState(null, "", window.location.pathname + window.location.search);
  // The text is encoded, so a raw "&" can only start one of the image fields.
  const [rawText, ...fields] = hash.slice(prefix.length).split("&");
  const images: ProfileImages = {};
  let text = "";
  let version = 1; // the first bookmarklet sent no version
  try {
    text = decodeURIComponent(rawText);
    for (const f of fields) {
      const [k, v] = f.split("=");
      if ((k === "photo" || k === "banner") && v) images[k] = v === "none" ? "none" : decodeURIComponent(v);
      if (k === "verified") images.verified = v === "1";
      if (k === "verifs" && /^(-|[iwe]{1,6})$/.test(v ?? "")) images.verifs = v === "-" ? "" : v;
      if (k === "v") version = Number(v) || 1;
    }
  } catch {
    return null;
  }
  return text.trim().length > 40 ? { text: text.slice(0, MAX_CHARS), images, outdated: version < BOOKMARKLET_VERSION } : null;
}

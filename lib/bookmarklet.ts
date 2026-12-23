// "Grade my LinkedIn" bookmarklet. Runs on the user's own LinkedIn profile, in their
// logged-in browser: scrolls so every section loads (LinkedIn now scrolls inside <main>,
// not the page, so it scrolls whichever box scrolls furthest), waits for About and Featured (LinkedIn
// fills those in last, a second or two after the rest), opens "see more", reads the page
// text, adds the full Skills list (the profile page names only two; the rest sit on
// /details/skills/, read in a hidden frame that is tall so every row loads), then opens Signal Trainer with the text in the URL fragment (#linkedin=...).
// The fragment never leaves the browser, and LinkedIn's CSP blocks sending data out
// with fetch, so navigating is the only way across. It also passes the addresses of
// the profile photo and banner (&photo=...&banner=...), so the server can rate them.

export const HASH_KEY = "linkedin";
// Bumped whenever the bookmarklet's code changes. A saved bookmark keeps the code from the
// day it was dragged, so the page checks this and asks old bookmarks to be replaced.
export const BOOKMARKLET_VERSION = 8;
export const MAX_CHARS = 58_000;

const SOURCE = (origin: string) => `(async()=>{
const O=${JSON.stringify(origin)};
if(!/(^|\\.)linkedin\\.com$/.test(location.hostname)||!/^\\/in\\//.test(location.pathname)){alert("Open your LinkedIn profile (linkedin.com/in/...) and click Grade my LinkedIn again.");return}
const d=document.createElement("div");
d.style.cssText="position:fixed;z-index:2147483647;top:16px;right:16px;background:#111;color:#fff;padding:12px 16px;border-radius:8px;font:14px system-ui;box-shadow:0 4px 12px rgba(0,0,0,.3)";
d.textContent="Signal Trainer: reading your profile...";
document.body.appendChild(d);
const w=ms=>new Promise(r=>setTimeout(r,ms));
const f=document.createElement("iframe");
f.style.cssText="position:fixed;left:-3000px;top:0;width:1200px;height:12000px;visibility:hidden";
f.src=location.pathname.match(/^\\/in\\/[^\\/]+/)[0]+"/details/skills/";
document.body.appendChild(f);
const names=()=>{try{return [...new Set([...f.contentDocument.querySelectorAll('main [componentkey*="profile.skill"]')].map(e=>((e.querySelector("p")||{}).innerText||"").trim()).filter(s=>s&&s.length<=80))]}catch(e){return []}};
let el=document.scrollingElement||document.documentElement;
for(const e of document.querySelectorAll("main,body>div,body>div>div")){if(/(auto|scroll)/.test(getComputedStyle(e).overflowY)&&e.scrollHeight-e.clientHeight>el.scrollHeight-el.clientHeight)el=e}
let last=-1;
for(let i=0;i<60;i++){el.scrollBy(0,el.clientHeight);await w(250);if(el.scrollTop+el.clientHeight>=el.scrollHeight-5){if(el.scrollHeight===last)break;last=el.scrollHeight;await w(600)}}
const m=document.querySelector("main")||document.body;
const has=()=>/^\\s*(About|Summary)\\s*$[^]*^\\s*(Experience|Education)\\s*$/m.test(m.innerText||"");
let n=0,still=0;
for(let i=0;i<32;i++){el.scrollTo(0,has()?0:el.clientHeight*(i>>2)%(el.clientHeight*4));await w(250);const l=(m.innerText||"").length;still=l===n?still+1:0;n=l;if(has()&&still>=5)break}
document.querySelectorAll("button").forEach(b=>{if(/^\\s*(…|\\.\\.\\.)?\\s*see more\\s*$/i.test(b.innerText||""))b.click()});
await w(400);
el.scrollTo(0,0);
let t=(m.innerText||"").replace(/[ \\t]+\\n/g,"\\n").replace(/\\n{3,}/g,"\\n\\n").trim();
const H=/^Skills(?: \\((\\d+)\\))?$/m,N=+((t.match(H)||[])[1]||0);
let sk=names(),same=0;
for(let i=0;i<(H.test(t)?32:8)&&!(N&&sk.length>=N)&&!(sk.length&&same>=6);i++){await w(250);const k=names();same=k.length===sk.length?same+1:0;sk=k}
f.remove();
if(sk.length){const L=sk.join("\\n");t=H.test(t)?t.replace(H,h=>h+"\\n"+L):t.replace(/^Experience$/m,h=>"Skills\\n"+L+"\\n\\n"+h)}
t=t.slice(0,${MAX_CHARS});
if(t.length<100){d.textContent="Signal Trainer: couldn't read this page. Copy and paste it instead.";return}
const src=[...m.querySelectorAll("img")].map(i=>i.currentSrc||i.src||"");
const ph=src.find(s=>/profile-(display|framed)photo/.test(s));
const bn=src.find(s=>/profile-displaybackgroundimage/.test(s));
const ghost=[...m.querySelectorAll("img")].some(i=>/ghost/i.test((i.className||"")+" "+(i.src||"")));
let x="";
if(ph)x="&photo="+encodeURIComponent(ph)+"&banner="+(bn?encodeURIComponent(bn):"none");
else if(ghost)x="&photo=none"+(bn?"&banner="+encodeURIComponent(bn):"");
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
export type ProfileImages = { photo?: string; banner?: string };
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
      if (k === "v") version = Number(v) || 1;
    }
  } catch {
    return null;
  }
  return text.trim().length > 40 ? { text: text.slice(0, MAX_CHARS), images, outdated: version < BOOKMARKLET_VERSION } : null;
}

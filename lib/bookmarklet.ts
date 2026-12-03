// "Grade my LinkedIn" bookmarklet. Runs on the user's own LinkedIn profile, in their
// logged-in browser: scrolls so every section loads, opens "see more", reads the page
// text, then opens Signal Check with the text in the URL fragment (#linkedin=...).
// The fragment never leaves the browser, and LinkedIn's CSP blocks sending data out
// with fetch, so navigating is the only way across.

export const HASH_KEY = "linkedin";
export const MAX_CHARS = 58_000;

const SOURCE = (origin: string) => `(async()=>{
const O=${JSON.stringify(origin)};
if(!/(^|\\.)linkedin\\.com$/.test(location.hostname)||!/^\\/in\\//.test(location.pathname)){alert("Open your LinkedIn profile (linkedin.com/in/...) and click Grade my LinkedIn again.");return}
const d=document.createElement("div");
d.style.cssText="position:fixed;z-index:2147483647;top:16px;right:16px;background:#111;color:#fff;padding:12px 16px;border-radius:8px;font:14px system-ui;box-shadow:0 4px 12px rgba(0,0,0,.3)";
d.textContent="Signal Check: reading your profile...";
document.body.appendChild(d);
const w=ms=>new Promise(r=>setTimeout(r,ms));
const el=document.scrollingElement||document.documentElement;
let last=-1;
for(let i=0;i<60;i++){el.scrollBy(0,innerHeight);await w(250);if(el.scrollTop+innerHeight>=el.scrollHeight-5){if(el.scrollHeight===last)break;last=el.scrollHeight;await w(600)}}
document.querySelectorAll("button").forEach(b=>{if(/^\\s*(…|\\.\\.\\.)?\\s*see more\\s*$/i.test(b.innerText||""))b.click()});
await w(400);
el.scrollTo(0,0);
const m=document.querySelector("main")||document.body;
const t=(m.innerText||"").replace(/[ \\t]+\\n/g,"\\n").replace(/\\n{3,}/g,"\\n\\n").trim().slice(0,${MAX_CHARS});
if(t.length<100){d.textContent="Signal Check: couldn't read this page. Copy and paste it instead.";return}
d.textContent="Signal Check: opening...";
location.href=O+"/#${HASH_KEY}="+encodeURIComponent(t);
})();`;

export function bookmarkletHref(origin: string) {
  return "javascript:" + encodeURIComponent(SOURCE(origin).replace(/\n/g, ""));
}

// Read and clear #linkedin=... so a reload doesn't regrade.
export function takeProfileFromHash(): string | null {
  if (typeof window === "undefined") return null;
  const prefix = `#${HASH_KEY}=`;
  if (!window.location.hash.startsWith(prefix)) return null;
  let text: string | null = null;
  try {
    text = decodeURIComponent(window.location.hash.slice(prefix.length));
  } catch {
    text = null;
  }
  history.replaceState(null, "", window.location.pathname + window.location.search);
  return text && text.trim().length > 40 ? text.slice(0, MAX_CHARS) : null;
}

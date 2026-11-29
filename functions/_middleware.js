const COOKIE = "f1_archive_session";
const DAY = 60 * 60 * 24;

function b64url(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function signature(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  return b64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}
function cookieValue(request) {
  const raw = request.headers.get("Cookie") || "";
  const item = raw.split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="));
  return item ? decodeURIComponent(item.slice(COOKIE.length + 1)) : "";
}
async function validSession(request, secret) {
  const value = cookieValue(request);
  const dot = value.indexOf(".");
  if (dot < 1) return false;
  const exp = Number(value.slice(0, dot));
  if (!Number.isSafeInteger(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
  const expected = await signature("f1-archive:" + exp, secret);
  return safeEqual(value.slice(dot + 1), expected);
}
function redirect(url, headers = {}) {
  return new Response(null, { status: 302, headers: { Location: url, ...headers } });
}
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === "/__auth/login" && request.method === "POST") {
    if (!env.F1_SITE_PASSWORD || !env.F1_SESSION_SECRET) {
      return new Response("请先在 Cloudflare Pages 设置 F1_SITE_PASSWORD 和 F1_SESSION_SECRET。", { status: 503 });
    }
    const form = await request.formData();
    const submitted = String(form.get("password") || "");
    if (!safeEqual(submitted, String(env.F1_SITE_PASSWORD))) {
      return redirect("/login.html?error=1");
    }
    const exp = Math.floor(Date.now() / 1000) + 7 * DAY;
    const sig = await signature("f1-archive:" + exp, env.F1_SESSION_SECRET);
    return redirect("/", {
      "Set-Cookie": COOKIE + "=" + encodeURIComponent(exp + "." + sig) + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + (7 * DAY)
    });
  }
  if (path === "/__auth/logout") {
    return redirect("/login.html", {
      "Set-Cookie": COOKIE + "=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"
    });
  }
  if (path === "/login.html" || path === "/favicon.svg") return next();
  if (!env.F1_SESSION_SECRET || !(await validSession(request, env.F1_SESSION_SECRET))) {
    return redirect("/login.html");
  }
  const response = await next();
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

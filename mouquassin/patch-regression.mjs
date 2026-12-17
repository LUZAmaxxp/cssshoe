// Regression test: partial PATCH must not wipe default-valued fields (Zod4 .partial() gotcha)
const BASE = "http://localhost:3000";
const jar = new Map();

function absorb(setCookieHeaders) {
  for (const h of setCookieHeaders) {
    const [pair] = h.split(";");
    const [k, v] = pair.split("=");
    jar.set(k.trim(), v);
  }
}
function cookieHeader() {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

async function req(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    redirect: "manual",
    headers: { ...(opts.headers || {}), cookie: cookieHeader() },
  });
  const sc = res.headers.getSetCookie?.() || [];
  absorb(sc);
  return res;
}

async function main() {
  // 1. CSRF
  const csrfRes = await req("/api/auth/csrf");
  const { csrfToken } = await csrfRes.json();

  // 2. Login (form-encoded, classic flow)
  const login = await req("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      csrfToken,
      email: "admin@lyzane.com",
      password: "admin123",
      callbackUrl: "/admin",
      json: "true",
    }).toString(),
  });
  console.log("login status:", login.status, "| cookies:", [...jar.keys()].join(", "));
  if (![...jar.keys()].some((k) => k.includes("session"))) {
    console.log("FAIL: no session cookie");
    process.exit(1);
  }

  // 3. Find the product id
  const list = await fetch(BASE + "/api/products?limit=5").then((r) => r.json());
  const p = (list.products || list || []).find((x) => x.slug === "lyzane-essential-black-2");
  if (!p) { console.log("FAIL: product not found in list"); process.exit(1); }
  const before = await fetch(BASE + "/api/products/" + p._id).then((r) => r.json());
  console.log("before: images=" + (before.images || []).length, "sizes=" + JSON.stringify(before.sizes));

  // 4. Partial PATCH: name only (the operation that previously wiped data)
  const patchRes = await req("/api/products/" + p._id, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: before.name }),
  });
  console.log("patch status:", patchRes.status);

  const after = await fetch(BASE + "/api/products/" + p._id).then((r) => r.json());
  const imgsOk = JSON.stringify(after.images) === JSON.stringify(before.images);
  const sizesOk = JSON.stringify(after.sizes) === JSON.stringify(before.sizes);
  console.log("after:  images=" + (after.images || []).length, "sizes=" + JSON.stringify(after.sizes));
  console.log(imgsOk && sizesOk ? "PASS: partial PATCH preserved images + sizes" : "FAIL: data changed!");
  process.exit(imgsOk && sizesOk ? 0 : 1);
}
main().catch((e) => { console.error("ERR", e.message); process.exit(1); });

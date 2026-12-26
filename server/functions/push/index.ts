// Satzbuch Benachrichtigungen: schickt fällige Nachrichten an die Handys (Web Push).
// Läuft als Edge Function "push" bei Supabase. Einrichten: server/ANLEITUNG.md, Abschnitt "Benachrichtigungen".
// Der Takt in schema_push.sql ruft sie nur, wenn in den nächsten Sekunden etwas fällig ist.
// Einzutragen gibt es nichts: Das Schlüsselpaar für die Push-Dienste legt sie beim ersten Aufruf selbst an.
type Keys = { pub: string; jwk: JsonWebKey };
type Token = { t: string; exp: number };
type Job = { device: string; kind: string; due: string; wait: number; endpoint: string; dh: string; secret: string; title: string; body: string; view: string };

const SUBJECT = "https://audavo.github.io/satzbuch/"; // damit wissen Apple und Google, wer schickt
const P256 = { name: "ECDH", namedCurve: "P-256" };
const enc = new TextEncoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const bytes = (s: string) => Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
const join = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
};
async function hkdf(salt: Uint8Array, key: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey("raw", key, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}

// Verschlüsseln nach RFC 8291: Lesen kann die Nachricht nur das Handy, nicht Apple oder Google
async function seal(text: string, dh: string, secret: string, pair?: CryptoKeyPair, salt = crypto.getRandomValues(new Uint8Array(16))) {
  pair ??= await crypto.subtle.generateKey(P256, true, ["deriveBits"]) as CryptoKeyPair;
  const phone = bytes(dh), own = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const peer = await crypto.subtle.importKey("raw", phone, P256, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: peer }, pair.privateKey, 256));
  const base = await hkdf(bytes(secret), shared, join(enc.encode("WebPush: info\0"), phone, own), 32);
  const cek = await hkdf(salt, base, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const iv = await hkdf(salt, base, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, own.length]), own, body);
}
async function newKeys(): Promise<Keys> {
  const p = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  return { pub: b64(await crypto.subtle.exportKey("raw", p.publicKey)), jwk: await crypto.subtle.exportKey("jwk", p.privateKey) };
}
// Ausweis für einen Push-Dienst nach RFC 8292, gilt 12 Stunden
async function newToken(aud: string, keys: Keys): Promise<Token> {
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600, part = (o: unknown) => b64(enc.encode(JSON.stringify(o)));
  const text = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud, exp, sub: SUBJECT })}`;
  const key = await crypto.subtle.importKey("jwk", keys.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return { t: `${text}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(text)))}`, exp };
}

// Schlüssel des Projekts. Supabase stellt ihn der Funktion bereit, er steht nirgends im Code.
function access(): Record<string, string> {
  try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default; if (k) return { apikey: k }; } catch { /* alte Projekte haben nur den Schlüssel unten */ }
  const old = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return { apikey: old, Authorization: `Bearer ${old}` };
}
async function rpc(name: string, args: unknown) {
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${name}`, { method: "POST", headers: { ...access(), "Content-Type": "application/json" }, body: JSON.stringify(args) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name} ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

async function run(p_secret: string) {
  let box = await rpc("push_due", { p_secret });
  if (!box) return console.error("push", "Kennwort passt nicht");
  if (!box.keys) { await rpc("push_report", { p_secret, p_keys: await newKeys() }); box = await rpc("push_due", { p_secret }); }
  const keys: Keys = box.keys, jobs: Job[] = box.jobs, tokens: Record<string, Token> = box.tokens ?? {}, gone: string[] = [];
  let fresh = false;
  for (const aud of new Set(jobs.map((j) => new URL(j.endpoint).origin))) {
    if ((tokens[aud]?.exp ?? 0) < Date.now() / 1000 + 3600) { tokens[aud] = await newToken(aud, keys); fresh = true; }
  }
  if (fresh) await rpc("push_report", { p_secret, p_tokens: tokens });
  await Promise.all(jobs.map(async (j) => {
    try {
      const rest = j.kind === "pause", aud = new URL(j.endpoint).origin;
      const body = await seal(JSON.stringify({ t: j.title, b: j.body, v: j.view, k: j.kind }), j.dh, j.secret);
      if (j.wait > 0) await new Promise((ok) => setTimeout(ok, j.wait));
      if (!await rpc("push_claim", { p_secret, p_device: j.device, p_kind: j.kind, p_due: j.due })) return; // inzwischen übersprungen oder verschoben
      const res = await fetch(j.endpoint, {
        method: "POST", body, signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: `vapid t=${tokens[aud].t}, k=${keys.pub}`, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream",
          TTL: rest ? "90" : "7200", Urgency: rest ? "high" : "normal", Topic: `satzbuch-${j.kind}`, // zu spät hilft keine Nachricht mehr
        },
      });
      if (res.status === 404 || res.status === 410) gone.push(j.device); // auf dem Handy abgeschaltet oder gelöscht
      else if (!res.ok) console.error("push", aud, res.status, (await res.text()).slice(0, 200));
    } catch (e) { console.error("push", j.kind, e instanceof Error ? e.message : "Fehler"); }
  }));
  if (gone.length) await rpc("push_report", { p_secret, p_gone: gone });
}

export default {
  fetch: (req: Request) => {
    const secret = req.headers.get("x-satzbuch");
    if (req.method !== "POST" || !secret) return new Response(null, { status: 404 });
    const work = run(secret).catch((e) => console.error("push", e instanceof Error ? e.message : "Fehler"));
    // Sofort antworten und im Hintergrund weiterarbeiten, der Takt wartet nicht
    // deno-lint-ignore no-explicit-any
    (globalThis as any).EdgeRuntime?.waitUntil(work);
    return new Response(null, { status: 202 });
  },
};

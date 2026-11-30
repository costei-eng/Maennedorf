// Gegenstück: node tools/kontakte_entschluesseln.mjs <datei mit LOCKED-Base64 oder index.html> <code>
import { readFileSync } from "node:fs";
import { webcrypto as c } from "node:crypto";
const [, , file, code] = process.argv;
let t = readFileSync(file, "utf8"); const m = t.match(/LOCKED\s*=\s*"([^"]+)"/); if (m) t = m[1];
const b = Buffer.from(t.trim(), "base64");
const base = await c.subtle.importKey("raw", new TextEncoder().encode(code.trim().toLowerCase()), "PBKDF2", false, ["deriveKey"]);
const key = await c.subtle.deriveKey({ name: "PBKDF2", salt: b.subarray(0, 16), iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
console.log(new TextDecoder().decode(await c.subtle.decrypt({ name: "AES-GCM", iv: b.subarray(16, 28) }, key, b.subarray(28))));

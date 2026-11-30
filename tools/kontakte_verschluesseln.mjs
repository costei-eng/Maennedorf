// Verschlüsselt geschützte Gäste-Infos (Kontakte, WLAN) mit einem Gäste-Code.
// Aufruf: node tools/kontakte_verschluesseln.mjs <klartext.json> <code>
// Ausgabe: eine Zeile Base64 (Salt|IV|Chiffretext) zum Einsetzen als LOCKED in der Seite.
// Der Klartext gehört NIE ins Repo. Entschlüsseln: tools/kontakte_entschluesseln.mjs
import { readFileSync } from "node:fs";
import { webcrypto as c } from "node:crypto";
const [, , file, code] = process.argv;
if (!file || !code) { console.error("Aufruf: node kontakte_verschluesseln.mjs <klartext.json> <code>"); process.exit(1); }
const plain = new TextEncoder().encode(JSON.stringify(JSON.parse(readFileSync(file, "utf8"))));
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey("raw", new TextEncoder().encode(code.trim().toLowerCase()), "PBKDF2", false, ["deriveKey"]);
const key = await c.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
const out = new Uint8Array(salt.length + iv.length + ct.length); out.set(salt); out.set(iv, 16); out.set(ct, 28);
console.log(Buffer.from(out).toString("base64"));

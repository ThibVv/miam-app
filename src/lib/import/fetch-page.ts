import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const MAX_BYTES = 3_000_000;

function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivateAddress(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

async function assertPublicUrl(raw: string): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Lien http(s) uniquement");
  const addresses = await lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new Error("Adresse non autorisée");
  }
  return url;
}

class PageNotFound extends Error {}

/** Le lien dans ce qui a été collé : « Regarde cette recette : https://… » partagé depuis un téléphone. */
export function extractUrl(pasted: string): string | null {
  const text = pasted.trim();
  const found = text.match(/https?:\/\/[^\s<>"'«»]+/i)?.[0] ?? (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) ? `https://${text}` : null);
  return found?.replace(/[).,;!?…\]]+$/, "") ?? null;
}

/**
 * Les adresses à essayer. Certains blogs répondent 404 pour un « / » de trop à la fin ou un
 * « .html » perdu en route, ce qui arrive avec les liens recopiés ou partagés.
 */
export function urlCandidates(raw: string): string[] {
  const url = new URL(raw);
  const path = url.pathname.replace(/\/+$/, "");
  const paths = [url.pathname];
  if (path && path !== url.pathname) paths.push(path);
  if (path && !/\.[a-z]{2,5}$/i.test(path)) paths.push(`${path}.html`);
  return paths.map((p) => {
    const next = new URL(url);
    next.pathname = p;
    return next.toString();
  });
}

async function fetchPage(raw: string): Promise<{ html: string; url: string }> {
  let url = await assertPublicUrl(raw);
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "user-agent": "Mozilla/5.0 (compatible; MiamRecipeImport/1.0)", accept: "text/html" },
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = await assertPublicUrl(new URL(res.headers.get("location")!, url).toString());
      continue;
    }
    if (res.status === 404 || res.status === 410) throw new PageNotFound();
    if (!res.ok) throw new Error(`Le site a refusé la lecture (erreur ${res.status}). Copiez le texte de la recette et passez par « Coller un texte ».`);
    const text = await res.text();
    return { html: text.slice(0, MAX_BYTES), url: url.toString() };
  }
  throw new Error("Trop de redirections");
}

/** Télécharge une page publique (pas d'adresse locale, redirections vérifiées). */
export async function fetchPublicPage(pasted: string): Promise<{ html: string; url: string }> {
  const raw = extractUrl(pasted);
  if (!raw) throw new Error("Collez l'adresse complète de la page, qui commence par https://");
  for (const candidate of urlCandidates(raw)) {
    try {
      return await fetchPage(candidate);
    } catch (e) {
      if (!(e instanceof PageNotFound)) throw e;
    }
  }
  throw new Error("Cette page n'existe pas (erreur 404) : le lien est sans doute incomplet. Ouvrez la recette dans le navigateur et copiez l'adresse en entier.");
}

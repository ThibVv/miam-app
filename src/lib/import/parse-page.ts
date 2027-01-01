import type { RecipeDraft } from "@/lib/types";
import { decodeEntities, parseRecipeFromHtml } from "@/lib/import/parse-recipe";
import { parseMeta, parseTextRecipe } from "@/lib/import/parse-text-recipe";

/**
 * Beaucoup de blogs (Overblog, dont amandinecooking.com) ne décrivent pas leurs recettes en
 * JSON-LD : on lit alors l'article comme un lecteur, par ses titres « Ingrédients » et « Préparation ».
 */

interface Block {
  kind: "h" | "li" | "p";
  text: string;
}

const INGREDIENTS = /^(les )?ingr[ée]dients?(?![a-zà-ÿ])/i;
const STEPS = /^(la |les )?(pr[ée]paration|[ée]tapes|r[ée]alisation|instructions|d[ée]roul[ée]|progression|recette)(?![a-zà-ÿ])/i;
const END = /(foire aux questions|^faq|autres? (recettes?|id[ée]es)|commentaires?$|photographies et textes|d[ée]tails nutritionnels|weight ?watchers|^partager|vous aimerez)/i;
const NOTE = /^(sans|version|avec|astuces?|conseils?|variantes?|conservation|notes?|remarques?|bon à savoir)(?![a-zà-ÿ])[^:]{0,40}:\s*\S/i;

/** Au-delà, une ligne est une phrase, pas un titre */
const TITLE_MAX = 70;

const clean = (s: string) =>
  decodeEntities(s)
    .replace(/[\s\u00a0]+/g, " ")
    .trim();

function readBlocks(html: string): Block[] {
  const body = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|noscript|nav|form|svg)\b[\s\S]*?<\/\1>/gi, "");
  const blocks: Block[] = [];
  let kind: Block["kind"] = "p";
  let text = "";
  let items = 0;
  const flush = () => {
    const t = clean(text);
    if (t) blocks.push({ kind, text: t });
    text = "";
  };
  for (const [token, close, name] of body.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>|[^<]+|</gi)) {
    if (!name) {
      text += token;
      continue;
    }
    const tag = name.toLowerCase();
    if (/^h[1-6]$/.test(tag)) {
      flush();
      kind = close ? "p" : "h";
    } else if (tag === "li") {
      flush();
      items = Math.max(0, items + (close ? -1 : 1));
      kind = items ? "li" : "p";
    } else if (tag === "ul" || tag === "ol") {
      flush();
    } else if (/^(p|div|br|tr|td|th|section|article|figure|figcaption|table|blockquote)$/.test(tag)) {
      // Dans une puce ou un titre, un retour à la ligne ne coupe pas la phrase
      if (kind === "p") flush();
      else text += " ";
    }
  }
  flush();
  return blocks;
}

function metaContent(html: string, property: string): string | null {
  const tag = html.match(new RegExp(`<meta[^>]*(?:property|name)=["']${property}["'][^>]*>`, "i"))?.[0];
  const content = tag?.match(/content="([^"]*)"/i)?.[1] ?? tag?.match(/content='([^']*)'/i)?.[1];
  return content ? clean(content) : null;
}

function pageTitle(html: string): string {
  const title = metaContent(html, "og:title") ?? clean(html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "");
  const site = metaContent(html, "og:site_name");
  // « Risotto aux petits-pois - Amandine Cooking » : le nom du site ne fait pas partie du plat
  for (const sep of [" - ", " | ", " – "]) if (site && title.endsWith(sep + site)) return title.slice(0, -(sep + site).length);
  return title || "Recette importée";
}

/** Lit une recette dans le texte d'un article, sans balisage dédié. */
export function parseRecipeFromArticle(html: string, url: string): RecipeDraft | null {
  const blocks = readBlocks(html);
  const isTitle = (b: Block) => b.kind !== "li" && b.text.length <= TITLE_MAX;
  const start = blocks.findIndex((b, i) => isTitle(b) && INGREDIENTS.test(b.text) && blocks.slice(i + 1, i + 5).some((n) => n.kind === "li"));
  if (start < 0) return null;
  const stepsAt = blocks.findIndex((b, i) => i > start && isTitle(b) && STEPS.test(b.text));
  if (stepsAt < 0) return null;

  const ingredients = blocks.slice(start + 1, stepsAt).flatMap((b) => {
    if (b.kind === "li") return [`- ${b.text}`];
    // « Pour la pâte sucrée : » ouvre une sous-partie ; une phrase plus longue n'est pas un ingrédient
    return b.kind === "h" || /:$/.test(b.text) ? [`- ${b.text.replace(/\s*:$/, "")} :`] : [];
  });

  const steps: string[] = [];
  let end = stepsAt + 1;
  const numbered = blocks.slice(end, end + 4).some((b) => b.kind === "li");
  for (; end < blocks.length; end++) {
    const b = blocks[end];
    if (END.test(b.text) && b.text.length < 160) break;
    if (b.kind === "li") steps.push(b.text);
    else if (/:$/.test(b.text) && b.text.length <= TITLE_MAX) continue;
    else if (numbered || b.kind === "h") break;
    else steps.push(b.text);
  }
  if (!ingredients.some((l) => !l.endsWith(":")) || !steps.length) return null;

  const notes = blocks
    .slice(end, end + 5)
    .filter((b) => b.kind === "p" && NOTE.test(b.text) && !END.test(b.text))
    .map((b) => b.text);
  // « Conserver au frais jusqu'à 48 h » est un conseil : en étape, il ajouterait deux jours de repos
  if (steps.length > 1 && /^(se )?conserve[rz]?\b/i.test(steps[steps.length - 1])) notes.unshift(steps.pop()!);

  const title = pageTitle(html);
  const draft = parseTextRecipe(["## Ingrédients", ...ingredients, "## Préparation", ...steps.map((s, i) => `${i + 1}. ${s}`)].join("\n"), { title });

  // « Ingrédients (pour 30 mini tartelettes) », ou « Pour 4 personnes » juste avant
  const around = [blocks[start], blocks[start + 1], blocks[start - 1]].map((b) => b?.text ?? "").find((t) => /pour\s+(environ\s+)?\d/i.test(t) && t.length <= TITLE_MAX) ?? "";
  const meta = parseMeta(around);
  const pieces = meta.yield_label && around.match(/pour\s+(?:environ\s+)?(\d+[^):,.]*)/i)?.[1].trim();

  return {
    ...draft,
    description: metaContent(html, "og:description") ?? metaContent(html, "description"),
    servings: meta.servings ?? 4,
    yield_label: pieces || null,
    notes: notes.join("\n") || null,
    source_url: url,
  };
}

export interface RecipeLink {
  name: string;
  url: string;
}

/** Une page qui renvoie vers des recettes (« menu de la semaine ») : la liste de ses recettes. */
export function recipeLinks(html: string, url: string): RecipeLink[] {
  // Le corps de l'article seulement : les menus et la colonne du blog mènent ailleurs
  const from = ['class="ob-sections"', "<article", "<main"].map((m) => html.indexOf(m)).find((i) => i >= 0);
  if (from == null) return [];
  const rest = html.slice(from);
  const to = rest.search(/class="ob-(Shares|Related)|<\/article>|<\/main>/);
  const page = new URL(url);
  const site = (u: URL) => u.hostname.replace(/^www\./, "");
  const found = new Map<string, string>();
  for (const [, href, label] of rest.slice(0, to < 0 ? undefined : to).matchAll(/<a\b[^>]*href=["']([^"'#]+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let target: URL;
    try {
      target = new URL(decodeEntities(href), page);
    } catch {
      continue;
    }
    const name = clean(label.replace(/<[^>]+>/g, " "));
    if (site(target) !== site(page) || target.pathname === page.pathname || target.pathname === "/") continue;
    if (name.length < 4 || name.length > 120 || /\/(tag|tags|category|categorie|categories|page)\//i.test(target.pathname)) continue;
    if (/(code|promo|boutique|livre|e-?book|^ici$|cliquez)/i.test(name)) continue;
    const key = target.origin + target.pathname;
    // Un même lien coupé en plusieurs balises : on recolle son texte
    found.set(key, found.has(key) && !found.get(key)!.includes(name) ? `${found.get(key)} ${name}` : name);
  }
  return [...found].map(([link, name]) => ({ url: link, name }));
}

/** Une page web : sa recette, ou à défaut les recettes vers lesquelles elle renvoie. */
export function readPage(html: string, url: string): { draft?: RecipeDraft; links?: RecipeLink[] } {
  const draft = parseRecipeFromHtml(html, url) ?? parseRecipeFromArticle(html, url);
  if (draft) return { draft };
  const links = recipeLinks(html, url);
  return links.length > 1 ? { links } : {};
}

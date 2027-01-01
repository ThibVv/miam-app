import { describe, expect, it } from "vitest";
import { extractUrl, urlCandidates } from "@/lib/import/fetch-page";
import { readPage } from "@/lib/import/parse-page";

const URL_BLOG = "https://www.blog.fr/tarte.html";
const page = (body: string, title = "Tarte au Cookeo") =>
  `<html><head><meta property="og:title" content="${title} - Mon Blog" /><meta property="og:site_name" content="Mon Blog" /><meta property="og:description" content="Une tarte d&#039;été." /></head>
  <body><nav><a href="/tag/x/">Ingrédients</a></nav><div class="ob-sections">${body}</div><div class="ob-Shares"><a href="/autre-article.html">Un autre article</a></div></body></html>`;

describe("readPage", () => {
  it("lit un article sans JSON-LD, avec ses sous-parties", () => {
    const { draft } = readPage(
      page(`<p>Une belle recette.</p><p><strong>Ingr&eacute;dients</strong>: (pour 6 personnes)</p><p>Pour la pâte:</p>
        <ul><li><div><span>200</span><span>g de farine</span></div></li><li>2 CS de sucre</li></ul><p>Pour la garniture:</p><ul><li>3 pommes</li></ul>
        <h2>Préparation</h2><p>De la pâte:</p><ol><li>Mélanger la farine et le sucre.</li></ol><p>De la garniture:</p><ol><li>Faire cuire sous pression 8min.</li><li>Conserver au frais jusqu'à 48h.</li></ol>
        <p>Sans Cookeo: cuire 20 min à la casserole.</p><h3>Foire aux questions</h3><p>Peut-on congeler ?</p><ul><li><a href="/x.html">Une autre tarte</a></li></ul>`),
      URL_BLOG,
    );
    expect(draft).toMatchObject({ name: "Tarte au Cookeo", servings: 6, description: "Une tarte d'été.", source_url: URL_BLOG });
    expect(draft!.recipe_ingredients.map((i) => [i.group_label, i.quantity, i.unit, i.name])).toEqual([
      ["Pour la pâte", 200, "g", "Farine"],
      ["Pour la pâte", 2, "c. à s.", "Sucre"],
      ["Pour la garniture", 3, "", "Pommes"],
    ]);
    expect(draft!.recipe_steps).toHaveLength(2);
    expect(draft!.recipe_steps[1]).toMatchObject({ station: "multicuiseur", duration_minutes: 8, hands_busy: false });
    expect(draft!.notes).toContain("Sans Cookeo");
    expect(draft!.notes).toContain("48h");
  });

  it("propose les recettes d'une page menu, sans les liens du site", () => {
    const { draft, links } = readPage(
      page(
        `<p>Lundi:</p><p><a href="https://www.blog.fr/soupe.html">Soupe chorba</a></p><p><a href="/dahl.html">Dahl d&#39;épinards</a> <a href="https://ailleurs.fr/a.html">Ailleurs</a> <a href="/tag/soupes/">Soupes</a></p>`,
        "Menu",
      ),
      URL_BLOG,
    );
    expect(draft).toBeUndefined();
    expect(links).toEqual([
      { name: "Soupe chorba", url: "https://www.blog.fr/soupe.html" },
      { name: "Dahl d'épinards", url: "https://www.blog.fr/dahl.html" },
    ]);
  });

  it("ne devine rien sur une page sans recette", () => {
    expect(readPage(page("<p>Bonjour</p>"), URL_BLOG)).toEqual({});
  });
});

describe("liens collés", () => {
  it.each([
    ["Regarde : https://www.blog.fr/soupe.html.", "https://www.blog.fr/soupe.html"],
    ["  www.blog.fr/soupe.html ", "https://www.blog.fr/soupe.html"],
    ["une soupe", null],
  ])("%s", (pasted, url) => expect(extractUrl(pasted)).toBe(url));

  it("rattrape un « / » de trop et un « .html » manquant", () => {
    expect(urlCandidates("https://b.fr/soupe.html/")).toContain("https://b.fr/soupe.html");
    expect(urlCandidates("https://b.fr/soupe")).toContain("https://b.fr/soupe.html");
    expect(urlCandidates("https://b.fr/soupe.html")).toEqual(["https://b.fr/soupe.html"]);
  });
});

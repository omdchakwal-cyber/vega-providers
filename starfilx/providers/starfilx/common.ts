export const BASE = "https://www.starfilx.in";

export const cleanTitle = (t: string) =>
  t.replace(/\s+/g, " ").split("|")[0].replace(/\(\s*(official\s+)?HINDI DUBBED\s*\)/i, "").trim() ||
  t.trim();

export const absolute = (u: string) =>
  !u ? "" : u.startsWith("http") ? u : u.startsWith("//") ? "https:" + u : BASE + (u.startsWith("/") ? u : "/" + u);
import { Post, ProviderContext } from "../types";
import { BASE, absolute, cleanTitle } from "./common";

const catCache: Record<string, number> = {};

const fromApi = (items: any[], cheerio: any): Post[] =>
  (items || [])
    .map((p: any) => {
      const raw = cheerio.load(<p>${p?.title?.rendered || ""}</p>)("p").text();
      return {
        title: cleanTitle(raw),
        link: p?.link || "",
        image: absolute(p?.jetpack_featured_media_url || ""),
      };
    })
    .filter((p: Post) => p.title && p.link);

const pickImage = (a: any): string => {
  let node = a;
  for (let i = 0; i < 6; i++) {
    node = node.parent();
    if (!node || !node.length) break;
    const img = node.find("img").first();
    if (img.length) {
      const srcset = (img.attr("srcset") || "").split(",")[0].trim().split(" ")[0];
      const good = [img.attr("data-src"), img.attr("data-lazy-src"), srcset, img.attr("src")].find(
        (c) => c && !c.startsWith("data:")
      );
      if (good) return good;
    }
  }
  return "";
};

const parseHtml = ($: any): Post[] => {
  const posts: Post[] = [];
  const seen = new Set<string>();
  $("h1 a, h2 a, h3 a").each((_: number, el: any) => {
    const a = $(el);
    const link = absolute(a.attr("href") || "");
    const title = cleanTitle(a.text());
    if (!link.startsWith(BASE) || !title || seen.has(link)) return;
    if (/\/(page|category|author|tag|feed)\//.test(link)) return;
    if (link.replace(/\/$/, "") === BASE) return;
    seen.add(link);
    posts.push({ title, link, image: absolute(pickImage(a)) });
  });
  return posts;
};

const FIELDS = "&_fields=link,title,jetpack_featured_media_url";

const getCategoryId = async (slug: string, ctx: ProviderContext, signal: AbortSignal) => {
  if (catCache[slug]) return catCache[slug];
  const r = await ctx.axios.get(${BASE}/wp-json/wp/v2/categories?slug=${slug}&_fields=id, {
    headers: ctx.commonHeaders,
    signal,
  });
  const id = r.data?.[0]?.id;
  if (id) catCache[slug] = id;
  return id;
};

export const getPosts = async function ({
  filter,
  page,
  signal,
  providerContext,
}: {
  filter: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const { axios, cheerio, commonHeaders } = providerContext;
  try {
    let url = ${BASE}/wp-json/wp/v2/posts?per_page=20&page=${page}${FIELDS};
    const slug = (filter || "").replace(/\//g, "");
    if (slug) {
      const id = await getCategoryId(slug, providerContext, signal);
      if (id) url += &categories=${id};
    }
    const res = await axios.get(url, { headers: commonHeaders, signal });
    const posts = fromApi(res.data, cheerio);
    if (posts.length) return posts;
  } catch (e) {}
  try {
    const path = (filter || "/").replace(/\/?$/, "/");
    const url = page > 1 ? ${BASE}${path}page/${page}/ : ${BASE}${path};
    const res = await axios.get(url, { headers: commonHeaders, signal });
    return parseHtml(cheerio.load(res.data));
  } catch (e) {
    return [];
  }
};

export const getSearchPosts = async function ({
  searchQuery,
  page,
  signal,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const { axios, cheerio, commonHeaders } = providerContext;
  try {
    const url = ${BASE}/wp-json/wp/v2/posts?per_page=20&page=${page}&search=${encodeURIComponent(searchQuery)}${FIELDS};
    const res = await axios.get(url, { headers: commonHeaders, signal });
    const posts = fromApi(res.data, cheerio);
    if (posts.length) return posts;
  } catch (e) {}
  try {
    const url =
      page > 1
        ? ${BASE}/page/${page}/?s=${encodeURIComponent(searchQuery)}
        : ${BASE}/?s=${encodeURIComponent(searchQuery)};
    const res = await axios.get(url, { headers: commonHeaders, signal });
    return parseHtml(cheerio.load(res.data));
  } catch (e) {
    return [];
  }
};
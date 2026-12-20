import { Post, ProviderContext } from "../types";
import { BASE, absolute, cleanTitle } from "./common";

const pickImage = ($: any, a: any): string => {
  let node = a;
  for (let i = 0; i < 6; i++) {
    node = node.parent();
    if (!node || !node.length) break;
    const img = node.find("img").first();
    if (img.length) {
      const srcset = (img.attr("srcset") || "").split(",")[0].trim().split(" ")[0];
      const candidates = [
        img.attr("data-src"),
        img.attr("data-lazy-src"),
        img.attr("data-original"),
        srcset,
        img.attr("src"),
      ];
      const good = candidates.find((c) => c && !c.startsWith("data:"));
      if (good) return good;
    }
  }
  return "";
};

const parseList = ($: any): Post[] => {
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
    posts.push({ title, link, image: absolute(pickImage($, a)) });
  });
  return posts;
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
  try {
    const { axios, cheerio, commonHeaders } = providerContext;
    const path = (filter || "/").replace(/\/?$/, "/");
    const url = page > 1 ? `${BASE}${path}page/${page}/` : `${BASE}${path}`;
    const res = await axios.get(url, { headers: commonHeaders, signal });
    return parseList(cheerio.load(res.data));
  } catch (e) {
    console.error("starfilx getPosts", e);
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
  try {
    const { axios, cheerio, commonHeaders } = providerContext;
    const url =
      page > 1
        ? `${BASE}/page/${page}/?s=${encodeURIComponent(searchQuery)}`
        : `${BASE}/?s=${encodeURIComponent(searchQuery)}`;
    const res = await axios.get(url, { headers: commonHeaders, signal });
    return parseList(cheerio.load(res.data));
  } catch (e) {
    console.error("starfilx getSearchPosts", e);
    return [];
  }
};

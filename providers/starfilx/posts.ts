import { Post, ProviderContext } from "../types";
import { BASE, absolute, cleanTitle } from "./common";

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
    let img = a.closest("li, article, .post, div").find("img").first();
    const src = img.attr("data-src") || img.attr("data-lazy-src") || img.attr("src") || "";
    seen.add(link);
    posts.push({ title, link, image: absolute(src) });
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

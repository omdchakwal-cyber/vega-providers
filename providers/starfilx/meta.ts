import { Info, ProviderContext } from "../types";
import { cleanTitle, absolute } from "./common";

const HOSTS = /terabox|1024tera|videonext|filenext|teraboxapp|mirrobox|4funbox|momerybox|tibibox/i;

export const getMeta = async function ({
  link,
  providerContext,
}: {
  link: string;
  providerContext: ProviderContext;
}): Promise<Info> {
  const empty: Info = { title: "", synopsis: "", image: "", imdbId: "", type: "series", linkList: [] };
  try {
    const { axios, cheerio, commonHeaders } = providerContext;
    const res = await axios.get(link, { headers: commonHeaders });
    const $ = cheerio.load(res.data);

    const title = cleanTitle($("h1").first().text() || $("meta[property='og:title']").attr("content") || "");
    const image = absolute($("meta[property='og:image']").attr("content") || "");

    // synopsis: text of the paragraph(s) following the "Synopsis" heading, fallback to meta description
    let synopsis = "";
    $("h1,h2,h3,h4,h5,strong").each((_: number, el: any) => {
      if (!synopsis && /^synopsis$/i.test($(el).text().trim())) {
        const p = $(el).closest("h1,h2,h3,h4,h5,p").nextAll("p").first().text().trim();
        if (p) synopsis = p;
      }
    });
    if (!synopsis) synopsis = ($("meta[name='description']").attr("content") || "").trim();

    // episode links (Terabox / videonext)
    const eps: { title: string; link: string; type: string }[] = [];
    const seen = new Set<string>();
    $("a[href]").each((_: number, el: any) => {
      const href = ($(el).attr("href") || "").trim();
      if (!HOSTS.test(href) || seen.has(href)) return;
      seen.add(href);
      const t = $(el).text().replace(/\s+/g, " ").trim() || `Link ${eps.length + 1}`;
      eps.push({ title: t, link: href, type: "series" });
    });

    return {
      title,
      synopsis,
      image,
      imdbId: "",
      type: "series",
      linkList: eps.length
        ? [{ title: "Episodes", episodesLink: "", directLinks: eps, quality: "720" } as any]
        : [],
    };
  } catch (e) {
    console.error("starfilx getMeta", e);
    return empty;
  }
};

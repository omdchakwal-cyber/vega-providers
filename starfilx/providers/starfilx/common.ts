export const BASE = "https://www.starfilx.in";

export const cleanTitle = (t: string) =>
  t.replace(/\s+/g, " ").split("|")[0].replace(/\(\s*(official\s+)?HINDI DUBBED\s*\)/i, "").trim() ||
  t.trim();

export const absolute = (u: string) =>
  !u ? "" : u.startsWith("http") ? u : u.startsWith("//") ? "https:" + u : BASE + (u.startsWith("/") ? u : "/" + u);
export const proxyImg = (u: string) =>
  u ? https://wsrv.nl/?url=${encodeURIComponent(u)}&w=400&output=jpg : "";

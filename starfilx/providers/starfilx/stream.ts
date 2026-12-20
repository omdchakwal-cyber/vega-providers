import { Stream, ProviderContext } from "../types";

// NOTE: starfilx only links to file-host pages (Terabox / videonext), not direct video files.
// This returns the link as-is so the app can hand it to an external player/browser.
export const getStream = async function ({
  link,
}: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const server = /terabox|1024tera/i.test(link) ? "Terabox" : "FileNext";
  return [{ server, link, type: "mp4" } as any];
};

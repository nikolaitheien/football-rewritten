export interface YoutubeFeedVideo {
  id: string;
  title: string;
  publishedAt: string;
  thumbnailUrl: string;
}

function feedUrl(
  param: { channelId: string } | { playlistId: string },
): string {
  const query =
    "channelId" in param
      ? `channel_id=${encodeURIComponent(param.channelId)}`
      : `playlist_id=${encodeURIComponent(param.playlistId)}`;
  return `https://www.youtube.com/feeds/videos.xml?${query}`;
}

// Every anonymous page view would otherwise make a live request to YouTube
// before the page can render — this feed only needs to be fresh to within a
// few minutes, so the Cache API absorbs that round trip for everyone but the
// first request in each window.
const FEED_CACHE_SECONDS = 10 * 60;

async function fetchFeedXml(url: string): Promise<string | undefined> {
  const cache = await caches.open("youtube-feed");
  const cacheKey = new Request(url);

  const cached = await cache.match(cacheKey);
  if (cached) return cached.text();

  const res = await fetch(url);
  if (!res.ok) return undefined;

  const body = await res.text();
  await cache.put(
    cacheKey,
    new Response(body, {
      headers: { "Cache-Control": `public, max-age=${FEED_CACHE_SECONDS}` },
    }),
  );
  return body;
}

async function fetchFeed(
  url: string,
  limit: number,
): Promise<YoutubeFeedVideo[]> {
  try {
    const xml = await fetchFeedXml(url);
    if (!xml) return [];

    const videos = parseFeed(xml);
    videos.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
    return videos.slice(0, limit);
  } catch {
    return [];
  }
}

export function fetchLatestVideos(
  channelId: string | null | undefined,
  limit = 10,
): Promise<YoutubeFeedVideo[]> {
  if (!channelId) return Promise.resolve([]);
  return fetchFeed(feedUrl({ channelId }), limit);
}

export function fetchPlaylistVideos(
  playlistId: string | null | undefined,
  limit = 10,
): Promise<YoutubeFeedVideo[]> {
  if (!playlistId) return Promise.resolve([]);
  return fetchFeed(feedUrl({ playlistId }), limit);
}

function parseFeed(xml: string): YoutubeFeedVideo[] {
  const videos: YoutubeFeedVideo[] = [];
  for (const entry of xml.split("<entry>").slice(1)) {
    const id = entry.match(/<yt:videoId>(.*?)<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>(.*?)<\/title>/)?.[1];
    const publishedAt = entry.match(/<published>(.*?)<\/published>/)?.[1];
    if (!id || !title || !publishedAt) continue;
    videos.push({
      id,
      title,
      publishedAt,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    });
  }
  return videos;
}

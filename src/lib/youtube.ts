/**
 * Per-request fetch of a YouTube channel or playlist's public RSS feed, run
 * server-side during SSR (the Worker, not the browser, so no CORS issue). No
 * API key needed.
 */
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

async function fetchFeed(
  url: string,
  limit: number,
): Promise<YoutubeFeedVideo[]> {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const videos = parseFeed(await res.text());
    // Playlist feeds follow the playlist's own ordering (often oldest-added
    // first), not upload recency — sort explicitly so "latest" is reliable
    // for both channel and playlist feeds.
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

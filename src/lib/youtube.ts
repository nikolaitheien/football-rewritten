/**
 * Build-time fetch of a YouTube channel's public RSS feed. No API key,
 * runs server-side during `astro build` (no CORS). Not a Tina query.
 */
export interface YoutubeFeedVideo {
  id: string;
  title: string;
  publishedAt: string;
  thumbnailUrl: string;
}

const feedUrl = (channelId: string) =>
  `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;

export async function fetchLatestVideos(
  channelId: string | null | undefined,
  limit = 6,
): Promise<YoutubeFeedVideo[]> {
  if (!channelId) return [];
  try {
    const res = await fetch(feedUrl(channelId));
    if (!res.ok) return [];
    return parseFeed(await res.text()).slice(0, limit);
  } catch {
    return [];
  }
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

import type { Collection } from "tinacms";

export const YoutubeCollection: Collection = {
  name: "youtube",
  label: "YouTube Channels",
  path: "src/content/youtube",
  format: "json",
  ui: {
    global: true,
    allowedActions: { create: false, delete: false },
  },
  fields: [
    {
      type: "string",
      name: "primaryHeading",
      label: "Primary Heading",
      description: 'e.g. "Latest Videos"',
    },
    {
      type: "string",
      name: "primaryChannelName",
      label: "Primary Channel Name",
    },
    {
      type: "image",
      name: "primaryChannelAvatar",
      label: "Primary Channel Avatar",
      description:
        "Channel icon shown next to this reel. YouTube's RSS feeds don't expose this, so it's uploaded manually.",
    },
    {
      type: "string",
      name: "primaryChannelId",
      label: "Primary Channel ID",
      required: true,
      description:
        "The channel's UC... ID (not the @handle) — found in the channel page source. Used to fetch latest uploads via the public RSS feed at build time, unless a playlist ID below is set.",
    },
    {
      type: "string",
      name: "primaryChannelUrl",
      label: "Primary Channel URL",
      description:
        '"View all" link target, unless a playlist URL below is set.',
    },
    {
      type: "string",
      name: "primaryPlaylistId",
      label: "Primary Playlist ID (optional)",
      description:
        "The PL... playlist ID (from a playlist URL's ?list= param). If set, this reel shows that playlist's videos instead of the channel's uploads.",
    },
    {
      type: "string",
      name: "primaryPlaylistUrl",
      label: "Primary Playlist URL (optional)",
      description:
        'If set, used as the "View all" link instead of the channel URL.',
    },

    {
      type: "string",
      name: "secondaryHeading",
      label: "Secondary Heading",
      description: 'e.g. "Development Diary"',
    },
    {
      type: "string",
      name: "secondaryChannelName",
      label: "Secondary Channel Name",
    },
    {
      type: "image",
      name: "secondaryChannelAvatar",
      label: "Secondary Channel Avatar",
      description:
        "Channel icon shown next to this reel. YouTube's RSS feeds don't expose this, so it's uploaded manually.",
    },
    {
      type: "string",
      name: "secondaryChannelId",
      label: "Secondary Channel ID",
      required: true,
      description:
        "The channel's UC... ID (not the @handle) — found in the channel page source. Used to fetch latest uploads via the public RSS feed at build time, unless a playlist ID below is set.",
    },
    {
      type: "string",
      name: "secondaryChannelUrl",
      label: "Secondary Channel URL",
      description:
        '"View all" link target, unless a playlist URL below is set.',
    },
    {
      type: "string",
      name: "secondaryPlaylistId",
      label: "Secondary Playlist ID (optional)",
      description:
        "The PL... playlist ID (from a playlist URL's ?list= param). If set, this reel shows that playlist's videos instead of the channel's uploads.",
    },
    {
      type: "string",
      name: "secondaryPlaylistUrl",
      label: "Secondary Playlist URL (optional)",
      description:
        'If set, used as the "View all" link instead of the channel URL.',
    },
  ],
};

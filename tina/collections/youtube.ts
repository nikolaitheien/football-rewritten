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
    { type: "string", name: "heading", label: "Heading" },
    {
      type: "string",
      name: "primaryChannelName",
      label: "Primary Channel Name",
    },
    {
      type: "string",
      name: "primaryChannelId",
      label: "Primary Channel ID",
      required: true,
      description:
        "The channel's UC... ID (not the @handle) — found in the channel page source. Used to fetch latest uploads via the public RSS feed at build time.",
    },
    {
      type: "string",
      name: "primaryChannelUrl",
      label: "Primary Channel URL",
      description: '"View all videos" link target.',
    },
    {
      type: "string",
      name: "secondaryChannelName",
      label: "Secondary Channel Name",
      description: 'e.g. "Geografifa"',
    },
    {
      type: "string",
      name: "secondaryChannelUrl",
      label: "Secondary Channel URL",
      description: "Plain outbound link — no feed needed.",
    },
    {
      type: "string",
      name: "playlistId",
      label: "Featured Playlist ID",
      description:
        "The PL... playlist ID (from a playlist URL's ?list= param). Used to fetch that playlist's videos via the public RSS feed at build time.",
    },
    {
      type: "string",
      name: "playlistUrl",
      label: "Featured Playlist URL",
      description: '"Watch the full playlist" link target.',
    },
    {
      type: "string",
      name: "playlistHeading",
      label: "Featured Playlist Heading",
      description: 'e.g. "Development Diary"',
    },
  ],
};

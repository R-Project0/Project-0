import { Innertube } from 'youtubei.js';

let ytInstance = null;

async function getYT() {
  if (!ytInstance) {
    ytInstance = await Innertube.create({ generate_session_locally: true });
  }
  return ytInstance;
}

export default async (req) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  const url = new URL(req.url);
  const channelId = (url.searchParams.get('id') || '').trim();

  if (!channelId) {
    return new Response(JSON.stringify({ error: 'Missing channel id parameter' }), { status: 400, headers });
  }

  try {
    const yt = await getYT();
    const channel = await yt.getChannel(channelId);
    const videosTab = await channel.getVideos();
    const channelName = channel.metadata?.title || 'Channel';
    const rawVideos = videosTab.videos || [];

    const items = rawVideos
      .map((v) => {
        const id = v.id || v.video_id || v.content_id;
        if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;

        const title =
          v.title?.text ||
          v.metadata?.title?.text ||
          (typeof v.title === 'string' ? v.title : '') ||
          'Untitled';

        const thumbnail =
          v.thumbnails?.[0]?.url ||
          v.content_image?.image?.[0]?.url ||
          `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

        return {
          url: `/watch?v=${id}`,
          title,
          uploaderName: channelName,
          uploaderUrl: `/channel/${channelId}`,
          thumbnail,
          duration: v.duration?.seconds || 0
        };
      })
      .filter(Boolean);

    return new Response(JSON.stringify({ name: channelName, items }), { status: 200, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Failed to load channel' }), { status: 500, headers });
  }
};

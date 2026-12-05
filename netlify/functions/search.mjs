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
  const query = (url.searchParams.get('q') || '').trim();
  const filter = url.searchParams.get('filter') || 'videos';
  const page = Math.min(10, Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1));

  if (!query) {
    return new Response(JSON.stringify({ error: 'Missing query parameter q' }), { status: 400, headers });
  }

  try {
    const yt = await getYT();
    let items = [];
    let hasMore = false;

    if (filter === 'music_songs') {
      let current = await yt.music.search(query, { type: 'song' });
      for (let p = 1; p < page; p++) {
        if (!current.has_continuation) break;
        current = await current.getContinuation();
      }
      hasMore = Boolean(current.has_continuation);
      const songs = current.songs?.contents || current.results || [];
      items = songs
        .filter((s) => s.id || s.video_id)
        .map((s) => {
          const id = s.id || s.video_id;
          const channelId = s.artists?.[0]?.channel_id || s.author?.id || '';
          return {
            url: `/watch?v=${id}`,
            title: s.title?.text || s.title || 'Untitled',
            uploaderName: s.artists?.map((a) => a.name).join(', ') || s.author?.name || 'YouTube Music',
            uploaderUrl: channelId ? `/channel/${channelId}` : '',
            thumbnail: s.thumbnails?.[0]?.url || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
            duration: s.duration?.seconds || 0
          };
        });
    } else {
      let current = await yt.search(query, { type: 'video' });
      for (let p = 1; p < page; p++) {
        if (!current.has_continuation) break;
        current = await current.getContinuation();
      }
      hasMore = Boolean(current.has_continuation);
      const rawList = (current.videos && current.videos.length > 0) ? current.videos : (current.results || []);
      items = rawList
        .filter((v) => v.id || v.video_id)
        .map((v) => {
          const id = v.id || v.video_id;
          const channelId = v.author?.id || '';
          return {
            url: `/watch?v=${id}`,
            title: v.title?.text || v.title?.toString?.() || 'Untitled',
            uploaderName: v.author?.name || 'YouTube Channel',
            uploaderUrl: channelId ? `/channel/${channelId}` : '',
            thumbnail: v.thumbnails?.[0]?.url || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
            duration: v.duration?.seconds || 0
          };
        });
    }

    return new Response(JSON.stringify({ items, page, hasMore }), { status: 200, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Search failed' }), { status: 500, headers });
  }
};

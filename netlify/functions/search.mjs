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

  if (!query) {
    return new Response(JSON.stringify({ error: 'Missing query parameter q' }), { status: 400, headers });
  }

  try {
    const yt = await getYT();
    let items = [];

    if (filter === 'music_songs') {
      const musicSearch = await yt.music.search(query, { type: 'song' });
      const songs = musicSearch.songs?.contents || musicSearch.results || [];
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
      const search = await yt.search(query, { type: 'video' });
      const rawList = (search.videos && search.videos.length > 0) ? search.videos : (search.results || []);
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

    return new Response(JSON.stringify({ items }), { status: 200, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Search failed' }), { status: 500, headers });
  }
};

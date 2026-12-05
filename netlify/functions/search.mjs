import { Innertube } from 'youtubei.js';

let ytInstance = null;

async function getYT() {
  if (!ytInstance) {
    ytInstance = await Innertube.create();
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
      const songs = musicSearch.results || [];
      items = songs
        .filter((s) => s.id)
        .map((s) => ({
          url: `/watch?v=${s.id}`,
          title: s.title || 'Untitled',
          uploaderName: s.artists?.map((a) => a.name).join(', ') || 'YouTube Music',
          thumbnail: s.thumbnails?.[0]?.url || `https://i.ytimg.com/vi/${s.id}/mqdefault.jpg`,
          duration: s.duration?.seconds || 0
        }));
    } else {
      const search = await yt.search(query, { type: 'video' });
      const videos = search.videos || [];
      items = videos
        .filter((v) => v.id)
        .map((v) => ({
          url: `/watch?v=${v.id}`,
          title: v.title?.text || 'Untitled',
          uploaderName: v.author?.name || 'YouTube Channel',
          thumbnail: v.thumbnails?.[0]?.url || `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`,
          duration: v.duration?.seconds || 0
        }));
    }

    return new Response(JSON.stringify({ items }), { status: 200, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Search failed' }), { status: 500, headers });
  }
};

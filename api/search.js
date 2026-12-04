import { Innertube } from 'youtubei.js';

let ytInstance = null;

async function getYT() {
  if (!ytInstance) {
    ytInstance = await Innertube.create();
  }
  return ytInstance;
}

export default async function handler(req, res) {
  // Allow Google Apps Script iframe to call this API
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const query = (req.query.q || '').trim();
  const filter = req.query.filter || 'videos';

  if (!query) {
    return res.status(400).json({ error: 'Missing query parameter q' });
  }

  try {
    const yt = await getYT();
    let items = [];

    if (filter === 'music_songs') {
      // Query YouTube Music directly for clean song results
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
      // Query standard YouTube videos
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

    return res.status(200).json({ items });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Search failed' });
  }
}

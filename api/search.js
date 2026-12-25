import ytSearch from 'yt-search';

function extractVideoId(input) {
  const s = (input || '').trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
    /^([A-Za-z0-9_-]{11})$/
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) return m[1];
  }
  return null;
}

// เชื่อมคำ "คาราโอเกะ" หรือ "karaoke" ด้านหน้าชื่อเพลงอัตโนมัติ
function buildKaraokeQuery(rawQuery) {
  const q = rawQuery.trim();
  // ถ้าผู้ใช้พิมพ์คำว่า คาราโอเกะ หรือ karaoke มาแล้ว ไม่ต้องเติมซ้ำ
  if (/คาราโอเกะ|karaoke/i.test(q)) {
    return q;
  }
  const hasThai = /[\u0E00-\u0E7F]/.test(q);
  return hasThai ? `คาราโอเกะ ${q}` : `karaoke ${q}`;
}

// คัดกรองเฉพาะคลิปที่เป็นคาราโอเกะ (ตรวจจากชื่อคลิปและชื่อช่อง)
function isKaraokeVideo(v) {
  const text = `${v.title || ''} ${v.author?.name || ''}`;
  return /คาราโอเกะ|karaoke|ซาวด์ฟ้อน|ซาวด์ดนตรี|ดนตรีสด|soundfont|midi|instrumental|backing\s*track|no\s*vocal|ตัดเสียงร้อง|ลดคีย์|เพิ่มคีย์/i.test(text);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const q = String(req.query.q || '').trim();
  const limitRaw = parseInt(String(req.query.limit || '15'), 10);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 25) : 15;

  if (!q) {
    return res.status(400).json({ error: 'กรุณาระบุคำค้นหา (q)' });
  }

  try {
    // กรณีวางลิงก์ YouTube โดยตรง ให้ดึงคลิปนั้นเลยโดยไม่เติมคำ
    const directId = extractVideoId(q);
    if (directId) {
      const video = await ytSearch({ videoId: directId });
      if (video && video.videoId) {
        const song = {
          VideoId: video.videoId,
          Title: video.title || `YouTube (${video.videoId})`,
          Channel: video.author?.name || 'YouTube',
          DurationText: video.timestamp || '',
          ThumbnailUrl: video.thumbnail || `https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`,
          VideoUrl: `https://www.youtube.com/watch?v=${video.videoId}`
        };
        res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
        return res.status(200).json([song]);
      }
    }

    const searchQuery = buildKaraokeQuery(q);
    const result = await ytSearch({ query: searchQuery, hl: 'th', gl: 'TH' });
    const videos = Array.isArray(result?.videos)
      ? result.videos.filter((v) => v && v.videoId && v.title)
      : [];

    // ด่านที่ 2: คัดเอาเฉพาะคลิปที่เป็นคาราโอเกะ (ถ้าไม่เจอเลยค่อยคืนผลปกติเป็นตัวสำรอง)
    const karaokeOnly = videos.filter(isKaraokeVideo);
    const selected = karaokeOnly.length > 0 ? karaokeOnly : videos;

    const songs = selected.slice(0, limit).map((v) => ({
      VideoId: v.videoId,
      Title: v.title,
      Channel: v.author?.name || '',
      DurationText: v.timestamp || '',
      ThumbnailUrl: v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`,
      VideoUrl: `https://www.youtube.com/watch?v=${v.videoId}`
    }));

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(songs);
  } catch (err) {
    return res.status(500).json({
      error: 'ค้นหาเพลงจาก YouTube ไม่สำเร็จ',
      detail: err?.message || String(err)
    });
  }
}

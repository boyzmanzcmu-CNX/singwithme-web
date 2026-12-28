export default async function handler(req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

    const restUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const restToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

    if (!restUrl || !restToken) {
      return res.status(500).json({ error: 'Missing Redis environment variables' });
    }

    const urlObj = new URL(req.url || '/', 'http://localhost');
    const rawId = urlObj.searchParams.get('id') || 'guest';
    const clientId = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest';
    const isVisit = urlObj.searchParams.get('visit') === '1';

    const now = Date.now();
    const onlineWindowMs = 150 * 1000;
    const cutoff = now - onlineWindowMs;

    const thDate = new Date(now + 7 * 60 * 60 * 1000);
    const todayStr = thDate.toISOString().slice(0, 10);
    const todayKey = 'swm:today:' + todayStr;

    const commands = [
      ['ZADD', 'swm:online', String(now), clientId],
      ['ZREMRANGEBYSCORE', 'swm:online', '0', String(cutoff)],
      ['ZCARD', 'swm:online']
    ];

    if (isVisit) {
      commands.push(['INCR', 'swm:visitors']);
      commands.push(['INCR', todayKey]);
      commands.push(['EXPIRE', todayKey, '172800']);
    } else {
      commands.push(['GET', 'swm:visitors']);
      commands.push(['GET', todayKey]);
    }

    const resp = await fetch(restUrl.replace(/\/$/, '') + '/pipeline', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + restToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(commands)
    });

    if (!resp.ok) {
      throw new Error('Redis HTTP ' + resp.status);
    }

    const results = await resp.json();
    const online = Math.max(1, Number(results[2] && results[2].result) || 1);
    const visitors = Math.max(online, Number(results[3] && results[3].result) || 1);
    const today = Math.max(1, Number(results[4] && results[4].result) || 1);

    return res.status(200).json({ online, visitors, today });
  } catch (err) {
    return res.status(500).json({
      error: 'Stats error',
      detail: err && err.message ? err.message : String(err)
    });
  }
}

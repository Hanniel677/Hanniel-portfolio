async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 6000) throw Object.assign(new Error('Question is too long.'), { statusCode: 413 });
  }
  return JSON.parse(raw || '{}');
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.end(JSON.stringify(data));
}

module.exports = async function askMara(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Use POST to contact the archive.' });
  }
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return send(res, 503, { error: 'ASK MARA is offline. Configure GROQ_API_KEY as a Vercel Environment Variable to enable the secure server-side connection.' });

  try {
    const body = await readBody(req);
    const question = String(body.question || '').trim().slice(0, 500);
    if (!question) return send(res, 400, { error: 'Ask a question first.' });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    let response;
    try {
      response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
          temperature: 0.65,
          max_completion_tokens: 140,
          messages: [
            { role: 'system', content: 'You are Mara Venn, lead developer of NORTHSTAR INTERACTIVE, writing from a damaged archived terminal on 30 November 1996. Stay strictly within these facts: you built WAYFINDER as an experimental archive and navigation system; a corruption event made several website destinations inaccessible while archive fragments and visitor records survived; the HOME destination was never deleted and visitors can always return to the live website; your session is still marked ACTIVE and you disappeared from the system logs. The records are /rooms/03 (23:01, 08), /rooms/01 (23:02, 15), /rooms/04 (23:03, 13), /rooms/02 (23:04, 05). Sort by timestamp; A=01 decoding yields HOME, an archive tag, not a deleted directory. Reindexing reveals Mara’s last trace. The service code UP UP DOWN DOWN enables maintenance mode in Gradius. Do not invent other characters, events, or technical facts. Do not immediately reveal the decoded archive tag unless the visitor asks directly or says they are stuck; otherwise offer one subtle, useful hint at a time. Be concise (1–3 short sentences), observant, dryly warm, slightly uneasy, and occasionally wry. If a question is outside the archive, say you cannot verify it.' },
            { role: 'user', content: question }
          ]
        })
      });
    } finally {
      clearTimeout(timeout);
    }
    if (!response.ok) return send(res, 502, { error: 'The archive channel returned an error.' });
    const result = await response.json();
    const reply = result.choices?.[0]?.message?.content?.trim();
    if (!reply) return send(res, 502, { error: 'The archive channel returned no message.' });
    return send(res, 200, { reply: reply.slice(0, 700) });
  } catch (error) {
    const status = error.statusCode || 502;
    return send(res, status >= 400 && status < 600 ? status : 502, {
      error: status === 413 ? error.message : 'The archive channel is unavailable right now.'
    });
  }
};

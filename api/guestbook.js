const { createHash } = require('node:crypto');

const ISSUE_TITLE = 'Hanniel Portfolio Guestbook';
const ISSUE_MARKER = 'hanniel-portfolio-guestbook:v1';
const ENTRY_MARKER_RE = /<!--\s*hanniel-portfolio-guestbook:v1:([a-f0-9]{64})\s*-->/i;

function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.end(JSON.stringify(value));
}

function getConfig() {
  const token = process.env.GUESTBOOK_GITHUB_TOKEN;
  const owner = process.env.GUESTBOOK_OWNER;
  const repo = process.env.GUESTBOOK_REPO;
  if (!token || !owner || !repo) {
    const error = new Error('Guestbook setup is incomplete. Add GUESTBOOK_GITHUB_TOKEN, GUESTBOOK_OWNER, and GUESTBOOK_REPO to Vercel Environment Variables, then redeploy.');
    error.statusCode = 503;
    throw error;
  }
  return { token, base: `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}` };
}

async function github(config, path, method = 'GET', body) {
  const response = await fetch(`${config.base}${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'hanniel-portfolio-guestbook',
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(`GitHub returned ${response.status}.`);
    error.statusCode = response.status;
    throw error;
  }
  return data;
}

async function getGuestbookIssue(config) {
  const configuredNumber = process.env.GUESTBOOK_ISSUE_NUMBER;
  if (configuredNumber && /^\d+$/.test(configuredNumber)) {
    const issue = await github(config, `/issues/${configuredNumber}`);
    if (issue.pull_request) throw Object.assign(new Error('Configured guestbook issue number points to a pull request.'), { statusCode: 500 });
    return issue;
  }

  const issues = await github(config, '/issues?state=all&per_page=100');
  const existing = issues.find(issue => !issue.pull_request && issue.title === ISSUE_TITLE && String(issue.body || '').includes(ISSUE_MARKER));
  if (existing) return existing;

  return github(config, '/issues', 'POST', {
    title: ISSUE_TITLE,
    body: `${ISSUE_MARKER}\n\nThis issue stores entries from the portfolio website guestbook. Entries are appended by the Vercel guestbook function. Please leave it open.`
  });
}

async function getIssueComments(config, issueNumber) {
  const all = [];
  for (let page = 1; ; page++) {
    const comments = await github(config, `/issues/${issueNumber}/comments?per_page=100&page=${page}`);
    all.push(...comments);
    if (comments.length < 100) return all;
  }
}

function parseGuestbookEntry(comment) {
  const body = String(comment.body || '');
  const marker = body.match(ENTRY_MARKER_RE);
  if (!marker) return null;
  const visible = body.replace(marker[0], '').trim();
  const split = visible.indexOf('\n\n');
  if (split < 0) return null;
  const alias = visible.slice(0, split).replace(/^Guestbook entry:\s*/i, '').trim() || 'UNKNOWN';
  const message = visible.slice(split + 2).trim();
  if (!message) return null;
  return { visitorHash: marker[1].toLowerCase(), alias, message, createdAt: comment.created_at };
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 12000) throw Object.assign(new Error('Request body is too large.'), { statusCode: 413 });
  }
  return JSON.parse(raw || '{}');
}

function cleanText(value) {
  return String(value || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
}

function visitorHash(value) {
  if (typeof value !== 'string' || value.length < 32 || value.length > 100) return null;
  return createHash('sha256').update(value).digest('hex');
}

function presentError(error) {
  if (error.statusCode === 503) return error.message;
  if (error.statusCode === 401 || error.statusCode === 403) return 'GitHub rejected the guestbook token. Check that it has Issues read and write access to this repository.';
  if (error.statusCode === 404) return 'GitHub could not find the repository or guestbook issue. Check GUESTBOOK_OWNER, GUESTBOOK_REPO, and repository Issues settings.';
  if (error.statusCode === 413) return error.message;
  return 'The guestbook service could not reach GitHub. Please try again later.';
}

module.exports = async function guestbook(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  try {
    const config = getConfig();
    const issue = await getGuestbookIssue(config);
    const comments = await getIssueComments(config, issue.number);
    const entries = comments.map(parseGuestbookEntry).filter(Boolean);

    if (req.method === 'GET') {
      const url = new URL(req.url, 'https://guestbook.local');
      const hash = visitorHash(url.searchParams.get('visitorId'));
      return sendJson(res, 200, {
        entries: entries.map(({ alias, message, createdAt }) => ({ alias, message, createdAt })),
        hasPosted: Boolean(hash && entries.some(entry => entry.visitorHash === hash))
      });
    }

    const body = await readBody(req);
    if (body.website) return sendJson(res, 200, { created: false });
    const hash = visitorHash(body.visitorId);
    const message = cleanText(body.message).trim().replace(ENTRY_MARKER_RE, '').trim();
    const alias = cleanText(body.alias).replace(/\s+/g, ' ').trim().slice(0, 32) || 'UNKNOWN';
    if (!hash) return sendJson(res, 400, { error: 'This browser could not create a guestbook identity. Enable local storage and try again.' });
    if (!message) return sendJson(res, 400, { error: 'Write a note before signing the guestbook.' });
    if (message.length > 1500) return sendJson(res, 400, { error: 'Guestbook notes are limited to 1,500 characters.' });
    if (entries.some(entry => entry.visitorHash === hash)) return sendJson(res, 409, { error: 'A note has already been submitted from this browser profile.' });

    const comment = `Guestbook entry: ${alias}\n\n${message}\n\n<!-- ${ISSUE_MARKER}:${hash} -->`;
    await github(config, `/issues/${issue.number}/comments`, 'POST', { body: comment });
    return sendJson(res, 201, { created: true });
  } catch (error) {
    const status = error.statusCode || 502;
    return sendJson(res, status >= 400 && status <= 599 ? status : 502, { error: presentError(error) });
  }
};

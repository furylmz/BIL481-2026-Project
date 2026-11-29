// AT-03 (UC3) execution script — Acceptance Tests document §4.3.
// Drives the deployed system (Deployment Plan §2) with Playwright: UI steps in Chromium,
// API checks through the same browser session (cookies + CSRF), database check through psql.
//
// Usage (from the repository root, system deployed with ./scripts/deploy.sh on a fresh database):
//   node docs/test-results/scripts/at03-run.js <output-dir>
// Requires Node 18+ and the `playwright` package with Chromium.
// Verification links are read from the backend log (MAIL_ENABLED=false, Deployment Plan §3.5.1).

const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE = process.env.AT_BASE_URL || 'http://localhost:8081';
const OUT = process.argv[2] || 'at03-output';
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const RESOLVED_TEXT = 'This post is Resolved and no longer accepts new messages.';
const RESOLVED_TEXT_TR = 'Bu ilan çözüldü olarak işaretlendiği için artık yeni mesaj kabul etmiyor.';
// 1x1 PNG used as the post image of P2 (FR-10 allows JPEG/PNG up to 5 MB).
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const ACCOUNTS = {
  A: { email: 'at.author@etu.edu.tr', password: 'Author2026' },
  B: { email: 'at.seeker@etu.edu.tr', password: 'Seeker2026' },
  C: { email: 'at.other@etu.edu.tr', password: 'Other2026x' },
};

fs.mkdirSync(OUT, { recursive: true });
const log = [];
const results = [];
const responses = []; // JSON bodies of messaging responses, for step 14
function note(line) { log.push(line); console.log(line); }
function record(step, criteria, expected, observed, pass) {
  results.push({ step, criteria, expected, observed, result: pass ? 'Pass' : 'Fail' });
  note(`[${pass ? 'PASS' : 'FAIL'}] Step ${step} (${criteria}): ${observed}`);
}

async function csrf(ctx) {
  await ctx.request.get(`${BASE}/api/auth/csrf`);
  const cookie = (await ctx.cookies()).find(c => c.name === 'XSRF-TOKEN');
  return cookie ? cookie.value : '';
}
async function api(ctx, method, url, data, multipart) {
  const headers = {};
  if (method !== 'GET') headers['X-XSRF-TOKEN'] = await csrf(ctx);
  const opts = { method, headers };
  if (multipart) opts.multipart = multipart; else if (data !== undefined) opts.data = data;
  const res = await ctx.request.fetch(`${BASE}/api${url}`, opts);
  let body = null;
  const text = await res.text();
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: res.status(), body };
}
function verificationTokens() {
  const logs = execSync('docker compose logs --no-color backend', { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return [...logs.matchAll(/verify\?token=([A-Za-z0-9_%\-]+)/g)].map(m => decodeURIComponent(m[1]));
}
async function registerAndLogin(browser, who) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const before = verificationTokens().length;
  const reg = await api(ctx, 'POST', '/auth/register', ACCOUNTS[who]);
  const tokens = verificationTokens();
  const token = tokens.length > before ? tokens[tokens.length - 1] : null;
  const ver = token ? await api(ctx, 'GET', `/auth/verify?token=${encodeURIComponent(token)}`) : { status: 'no token' };
  const login = await api(ctx, 'POST', '/auth/login', ACCOUNTS[who]);
  const alias = login.body && login.body.displayAlias;
  note(`Precondition: account ${who} register=${reg.status} verify=${ver.status} login=${login.status} alias=${alias}`);
  return { ctx, alias, ok: reg.status === 201 && ver.status === 200 && login.status === 200 };
}
async function createPost(ctx, post, image) {
  const multipart = { post: { name: 'post.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(post)) } };
  if (image) multipart.image = { name: 'umbrella.png', mimeType: 'image/png', buffer: image };
  return api(ctx, 'POST', '/posts', undefined, multipart);
}
const pageItems = body => (body && (body.content || [])) || [];
async function shot(page, name) { await page.screenshot({ path: path.join(OUT, name), fullPage: false }); }

(async () => {
  note(`AT-03 run — ${new Date().toISOString()} — ${BASE}`);
  const browser = await chromium.launch({ args: ['--no-proxy-server'] });

  // ---- Preconditions (UC1, UC2) ---------------------------------------------------------
  const A = await registerAndLogin(browser, 'A');
  const B = await registerAndLogin(browser, 'B');
  const C = await registerAndLogin(browser, 'C');
  if (!(A.ok && B.ok && C.ok)) { note('Precondition 2 failed: accounts could not be created/logged in.'); }

  // 21 extra Active posts by C first, so that page 1 holds P2, P1 and 18 extras.
  for (let i = 1; i <= 21; i++) {
    await createPost(C.ctx, { category: 'STUDENT_COOPERATION', subtype: 'OTHER', title: `Extra post number ${i}`, description: `Seed post ${i} for pagination.`, locationText: 'Campus' });
  }
  const P1 = await createPost(A.ctx, { category: 'STUDENT_COOPERATION', subtype: 'BOOK', title: 'Software Engineering textbook', description: 'Lending my BIL 481 textbook for the semester.', locationText: 'Engineering building' });
  const P2 = await createPost(A.ctx, { category: 'LOST_FOUND', subtype: 'LOST', title: 'Lost blue umbrella', description: 'Left near the library entrance', locationText: 'Library' }, PNG);
  const P3 = await createPost(A.ctx, { category: 'LOST_FOUND', subtype: 'FOUND', title: 'Found student card', description: 'Found at the cafeteria.', locationText: 'Cafeteria' });
  const resolve = P3.body && P3.body.id ? await api(A.ctx, 'PATCH', `/posts/${P3.body.id}/resolve`) : { status: 'skipped' };
  note(`Precondition 3: P1=${P1.status} P2=${P2.status} P3=${P3.status} resolve(P3)=${resolve.status}`);
  const p1 = P1.body.id, p2 = P2.body.id, p3 = P3.body.id;

  const page = await B.ctx.newPage();

  // ---- Step 1: feed --------------------------------------------------------------------
  const feed = await api(B.ctx, 'GET', '/posts?page=0');
  const items = pageItems(feed.body);
  const ids = items.map(p => p.id);
  const allActive = items.every(p => p.status === 'ACTIVE');
  const sortedDesc = items.every((p, i) => i === 0 || new Date(items[i - 1].createdAt) >= new Date(p.createdAt));
  const cardFields = items.every(p => p.title && p.descriptionSnippet !== undefined && p.category && p.createdAt && p.authorAlias);
  await page.goto(`${BASE}/feed`, { waitUntil: 'networkidle' });
  const uiCards = await page.locator('article.post-card').count();
  await shot(page, 'AT-03-step01-feed.png');
  record(1, 'AC-3.1', '20 Active posts newest first, P2 before P1, P3 absent, card fields with alias',
    `API page size ${items.length}, all Active=${allActive}, newest first=${sortedDesc}, P2 before P1=${ids.indexOf(p2) > -1 && ids.indexOf(p2) < ids.indexOf(p1)}, P3 absent=${!ids.includes(p3)}, fields+alias=${cardFields}; UI cards=${uiCards}`,
    items.length === 20 && allActive && sortedDesc && ids.indexOf(p2) > -1 && ids.indexOf(p2) < ids.indexOf(p1) && !ids.includes(p3) && cardFields && uiCards === 20);

  // ---- Steps 2–4: search (UI) ------------------------------------------------------------
  async function uiSearch(keyword) {
    await page.goto(`${BASE}/feed`, { waitUntil: 'networkidle' });
    await page.fill('#feed-search-input', keyword);
    await page.press('#feed-search-input', 'Enter');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    return page.locator('article.post-card h2').allInnerTexts();
  }
  let titles = await uiSearch('UMBRELLA');
  await shot(page, 'AT-03-step02-search-uppercase.png');
  record(2, 'AC-3.2', 'Upper-case keyword finds "Lost blue umbrella"', `results: ${JSON.stringify(titles)}`, titles.includes('Lost blue umbrella'));
  titles = await uiSearch('library');
  record(3, 'AC-3.2', 'Word only in the description finds P2', `results: ${JSON.stringify(titles)}`, titles.includes('Lost blue umbrella'));
  titles = await uiSearch('zzqx-no-match');
  const emptyText = (await page.locator('.empty-state-title').allInnerTexts()).join(' ');
  await shot(page, 'AT-03-step04-no-results.png');
  record(4, 'AC-3.2', '"İlan bulunamadı" / "No posts found"', `cards=${titles.length}, text="${emptyText}"`, titles.length === 0 && /İlan bulunamadı|No posts found/.test(emptyText));

  // ---- Step 5: keyword + filters (API, same query the UI sends) -------------------------
  const today = new Date(); const from = new Date(today); from.setUTCHours(0, 0, 0, 0); const to = new Date(today); to.setUTCHours(23, 59, 59, 0);
  const q = `keyword=lost&category=LOST_FOUND&subtype=LOST&from=${from.toISOString()}&to=${to.toISOString()}`;
  const f1 = await api(B.ctx, 'GET', `/posts?${q}&status=ACTIVE`);
  const f2 = await api(B.ctx, 'GET', `/posts?${q}&status=RESOLVED`);
  const f1ids = pageItems(f1.body).map(p => p.id);
  record(5, 'AC-3.3', 'Only P2 with Active; empty with Resolved', `Active → ${f1.status} ids ${JSON.stringify(f1ids)}; Resolved → ${f2.status} count ${pageItems(f2.body).length}`,
    f1.status === 200 && f1ids.length === 1 && f1ids[0] === p2 && pageItems(f2.body).length === 0);

  // ---- Step 6: post detail ---------------------------------------------------------------
  await page.goto(`${BASE}/posts/${p2}`, { waitUntil: 'networkidle' });
  const detailText = await page.locator('main').innerText().catch(() => page.locator('body').innerText());
  const hasImage = await page.locator('img.detail-image').count();
  const sendButton = await page.getByRole('button', { name: /Mesaj Gönder|Send message/ }).count();
  await shot(page, 'AT-03-step06-detail.png');
  record(6, 'AC-3.4, AC-3.8', 'Description, location, image, author alias, Send message; no e-mail',
    `description=${detailText.includes('Left near the library entrance')}, location=${detailText.includes('Library')}, image=${hasImage}, alias=${detailText.includes(A.alias)}, send button=${sendButton}, e-mail on page=${EMAIL.test(detailText)}`,
    detailText.includes('Left near the library entrance') && detailText.includes('Library') && hasImage === 1 && detailText.includes(A.alias) && sendButton >= 1 && !EMAIL.test(detailText));

  // ---- Step 7: first message through the UI ---------------------------------------------
  const startResp = page.waitForResponse(r => r.url().endsWith(`/api/posts/${p2}/conversations`) && r.request().method() === 'POST');
  await page.fill('#initial-message', 'Hi, I think I found your umbrella.');
  await page.getByRole('button', { name: /Mesaj Gönder|Send message/ }).first().click();
  const started = await startResp;
  const startedBody = await started.json();
  responses.push({ step: 7, body: startedBody });
  await page.waitForURL(/\/conversations\//, { timeout: 10000 }).catch(() => {});
  await page.waitForLoadState('networkidle');
  await shot(page, 'AT-03-step07-conversation-B.png');
  const convId = startedBody.id;
  record(7, 'AC-3.5', '201, conversation opened, message shown as sent by B',
    `status ${started.status()}, conversation ${convId}, url ${page.url().replace(BASE, '')}, sentByMe=${startedBody.firstMessage && startedBody.firstMessage.sentByMe}`,
    started.status() === 201 && /\/conversations\//.test(page.url()) && startedBody.firstMessage.sentByMe === true);

  // ---- Step 8: second first message reuses the conversation -----------------------------
  const again = await api(B.ctx, 'POST', `/posts/${p2}/conversations`, { content: 'Are you still looking for it?' });
  const listB = await api(B.ctx, 'GET', '/conversations');
  responses.push({ step: 8, body: again.body }, { step: 8, body: listB.body });
  const forP2 = listB.body.filter(c => c.postId === p2);
  record(8, 'AC-3.5', 'Same conversation id; one entry for P2', `status ${again.status}, id ${again.body.id} (step 7: ${convId}), entries for P2: ${forP2.length}`,
    again.status === 201 && again.body.id === convId && forP2.length === 1);

  // ---- Step 9: A sees the conversation ----------------------------------------------------
  const listA = await api(A.ctx, 'GET', '/conversations');
  const msgsA = await api(A.ctx, 'GET', `/conversations/${convId}/messages`);
  responses.push({ step: 9, body: listA.body }, { step: 9, body: msgsA.body });
  const pageA = await A.ctx.newPage();
  await pageA.goto(`${BASE}/conversations/${convId}`, { waitUntil: 'networkidle' });
  await shot(pageA, 'AT-03-step09-conversation-A.png');
  const contentsA = Array.isArray(msgsA.body) ? msgsA.body.map(m => m.content) : [];
  record(9, 'AC-3.5, AC-3.6', 'One conversation with B\'s alias; both messages in order',
    `list ${listA.status}: ${listA.body.length} conversation(s), counterpart ${listA.body[0] && listA.body[0].counterpartAlias}; messages ${JSON.stringify(contentsA)}`,
    listA.body.length === 1 && listA.body[0].counterpartAlias === B.alias && contentsA[0] === 'Hi, I think I found your umbrella.' && contentsA[1] === 'Are you still looking for it?');

  // ---- Step 10: A replies -------------------------------------------------------------------
  const reply = await api(A.ctx, 'POST', `/conversations/${convId}/messages`, { content: 'Thank you! I can come to the library at 14:00.' });
  responses.push({ step: 10, body: reply.body });
  record(10, 'AC-3.6', '201, reply stored', `status ${reply.status}, senderAlias ${reply.body.senderAlias}`, reply.status === 201 && reply.body.senderAlias === A.alias);

  // ---- Step 11: B sees the reply ---------------------------------------------------------
  await page.goto(`${BASE}/conversations/${convId}`, { waitUntil: 'networkidle' });
  const msgsB = await api(B.ctx, 'GET', `/conversations/${convId}/messages`);
  responses.push({ step: 11, body: msgsB.body });
  const uiTexts = await page.locator('.message-text').allInnerTexts();
  await shot(page, 'AT-03-step11-reply-B.png');
  const last = msgsB.body[msgsB.body.length - 1];
  record(11, 'AC-3.6', 'A\'s reply shown with A\'s alias', `last message "${last.content}" by ${last.senderAlias}; UI shows reply=${uiTexts.includes('Thank you! I can come to the library at 14:00.')}`,
    last.senderAlias === A.alias && uiTexts.includes('Thank you! I can come to the library at 14:00.'));

  // ---- Step 12: length boundaries ---------------------------------------------------------
  const empty = await api(B.ctx, 'POST', `/conversations/${convId}/messages`, { content: '' });
  const tooLong = await api(B.ctx, 'POST', `/conversations/${convId}/messages`, { content: 'a'.repeat(1001) });
  const max = await api(B.ctx, 'POST', `/conversations/${convId}/messages`, { content: 'a'.repeat(1000) });
  record(12, 'AC-3.6', 'empty → 400, 1,001 → 400, 1,000 → 201', `empty ${empty.status}, 1,001 ${tooLong.status}, 1,000 ${max.status}`,
    empty.status === 400 && tooLong.status === 400 && max.status === 201);

  // ---- Step 13: non-participant -----------------------------------------------------------
  const listC = await api(C.ctx, 'GET', '/conversations');
  const readC = await api(C.ctx, 'GET', `/conversations/${convId}/messages`);
  const sendC = await api(C.ctx, 'POST', `/conversations/${convId}/messages`, { content: 'let me in' });
  record(13, 'AC-3.7', 'Not in C\'s list; read 403; send 403', `C list contains it=${listC.body.some(c => c.id === convId)}, read ${readC.status}, send ${sendC.status}`,
    !listC.body.some(c => c.id === convId) && readC.status === 403 && sendC.status === 403);

  // ---- Step 14: no e-mail in messaging responses and pages ------------------------------
  const allJson = JSON.stringify(responses.map(r => r.body));
  const pageTextA = await pageA.locator('body').innerText();
  const pageTextB = await page.locator('body').innerText();
  const otherEmailOnPages = pageTextB.includes(ACCOUNTS.A.email) || pageTextA.includes(ACCOUNTS.B.email);
  const emailKey = /"[^"]*mail[^"]*"\s*:/i.test(allJson);
  fs.writeFileSync(path.join(OUT, 'AT-03-step14-messaging-responses.json'), JSON.stringify(responses, null, 2));
  record(14, 'AC-3.8', '0 e-mail addresses, no e-mail key, aliases only',
    `${responses.length} responses scanned: e-mail pattern found=${EMAIL.test(allJson)}, e-mail key=${emailKey}; other participant's e-mail on conversation pages=${otherEmailOnPages}`,
    !EMAIL.test(allJson) && !emailKey && !otherEmailOnPages);

  // ---- Step 15: Resolved post ---------------------------------------------------------------
  await page.goto(`${BASE}/posts/${p3}`, { waitUntil: 'networkidle' });
  const resolvedText = await page.locator('body').innerText();
  // Design Document §3.4.1 flow 3a: the message form is disabled on a Resolved post.
  const textareaDisabled = await page.locator('#initial-message').isDisabled().catch(() => true);
  const buttonDisabled = await page.getByRole('button', { name: /Mesaj Gönder|Send message/ }).first().isDisabled().catch(() => true);
  await shot(page, 'AT-03-step15-resolved.png');
  const onResolved = await api(B.ctx, 'POST', `/posts/${p3}/conversations`, { content: 'hello' });
  record(15, 'AC-3.9', 'Message field and Send button disabled; 409 with exact text; Turkish text in UI',
    `textarea disabled=${textareaDisabled}, button disabled=${buttonDisabled}, TR banner=${resolvedText.includes(RESOLVED_TEXT_TR)}, API ${onResolved.status} "${onResolved.body && onResolved.body.detail}"`,
    textareaDisabled && buttonDisabled && resolvedText.includes(RESOLVED_TEXT_TR) && onResolved.status === 409 && onResolved.body.detail === RESOLVED_TEXT);

  // ---- Step 16: ciphertext in the database ------------------------------------------------
  const rows = execSync(`docker compose exec -T db psql -U unihelp -d unihelp -tA -F '|' -c "select id, content_ciphertext, content_iv from messages order by id"`, { encoding: 'utf8' })
    .trim().split('\n').filter(Boolean).map(l => l.split('|'));
  fs.writeFileSync(path.join(OUT, 'AT-03-step16-messages-table.txt'), rows.map(r => r.join(' | ')).join('\n') + '\n');
  const plainFound = rows.some(r => /umbrella|library|Thank/i.test(r[1]));
  const ivs = new Set(rows.map(r => r[2]));
  // Messages stored in this run: step 7, step 8, step 10 and the 1,000-character message of step 12.
  record(16, 'AC-3.10', '4 rows (one per stored message); no plain text; one IV per row', `${rows.length} rows, plain text found=${plainFound}, distinct IVs=${ivs.size}`,
    rows.length === 4 && !plainFound && ivs.size === rows.length);

  await browser.close();
  const passed = results.filter(r => r.result === 'Pass').length;
  note(`RESULT: ${passed}/${results.length} steps passed → AT-03 ${passed === results.length ? 'PASS' : 'FAIL'}`);
  fs.writeFileSync(path.join(OUT, 'AT-03-results.json'), JSON.stringify({ accounts: { A: A.alias, B: B.alias, C: C.alias }, results }, null, 2));
  fs.writeFileSync(path.join(OUT, 'AT-03-run.log'), log.join('\n') + '\n');
})().catch(e => { console.error(e); process.exit(1); });

/** Small HTTP smoke test with no third-party package.
 * Start Uvicorn and Vite before running: npm run smoke:local.
 */
const backend = process.env.BACKEND_URL || 'http://127.0.0.1:8000';
const frontend = process.env.FRONTEND_URL || 'http://127.0.0.1:3000';
let failed = false;
async function check(label, url, verify) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const body = await response.text();
    if (!verify(response, body)) throw new Error(`HTTP ${response.status}; réponse inattendue`);
    console.log(`PASS ${label}`);
  } catch (error) {
    console.error(`FAIL ${label} — ${error.message}`);
    failed = true;
  }
}
await check('FastAPI health', `${backend}/api/health`, (r, text) => r.ok && /"status"\s*:\s*"healthy"/.test(text));
await check('Vite SPA', frontend, (r, text) => r.ok && /<div id="root"><\/div>/.test(text));
await check('Vite proxy API', `${frontend}/api/ping`, (r, text) => r.ok && /"status"\s*:\s*"alive"/.test(text));
await check('robots.txt local', `${frontend}/robots.txt`, (r, text) => r.ok && /User-agent:\s*\*/.test(text));
if (process.env.CHECK_SITEMAP === '1') {
  await check('sitemap.xml', `${frontend}/sitemap.xml`, (r, text) => r.ok && /<urlset[^>]*>/.test(text));
}
process.exitCode = failed ? 1 : 0;

/** Small safe Markdown subset for technical notes; never executes embedded HTML. */
export function slugifyArticle(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 200);
}

const SAFE_IMAGE_RE = /!\[([^\]\n]{0,240})\]\((\/uploads\/(?:media\/[a-f0-9]{32}\.webp|screenshots\/[a-f0-9]{32}\.(?:jpg|png|webp|gif)))\)/;

export function parseSafeImage(line) {
  const match = new RegExp(`^${SAFE_IMAGE_RE.source}$`).exec(line.trim());
  return match ? {type: 'image', alt: match[1], src: match[2]} : null;
}

export function extractArticleCover(source) {
  const match = SAFE_IMAGE_RE.exec(String(source || ''));
  return match ? { alt: match[1], src: match[2] } : null;
}

export function cleanArticleExcerpt(source) {
  return String(source || '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function estimateReadingTime(source) {
  const words = cleanArticleExcerpt(source).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function articleBlocks(source) {
  const lines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let paragraph = [];
  let code = [];
  let list = [];
  let inCode = false;
  let language = '';
  const flushParagraph = () => { if (paragraph.length) { blocks.push({ type: 'paragraph', text: paragraph.join(' ') }); paragraph = []; } };
  const flushList = () => { if (list.length) { blocks.push({ type: 'list', items: list }); list = []; } };
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      if (inCode) { blocks.push({ type: 'code', text: code.join('\n'), language }); code = []; language = ''; inCode = false; }
      else { flushParagraph(); flushList(); inCode = true; language = trimmed.slice(3).slice(0, 30); }
      continue;
    }
    if (inCode) { code.push(line); continue; }
    if (!trimmed) { flushParagraph(); flushList(); continue; }
    const image = parseSafeImage(trimmed);
    if (image) { flushParagraph(); flushList(); blocks.push(image); continue; }
    const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (heading) { flushParagraph(); flushList(); blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] }); continue; }
    const listItem = /^(?:[-*]|\d+\.)\s+(.+)$/.exec(trimmed);
    if (listItem) { flushParagraph(); list.push(listItem[1]); continue; }
    if (/^>\s?/.test(trimmed)) { flushParagraph(); flushList(); blocks.push({ type: 'quote', text: trimmed.replace(/^>\s?/, '') }); continue; }
    flushList(); paragraph.push(trimmed);
  }
  if (inCode) blocks.push({ type: 'code', text: code.join('\n'), language });
  flushParagraph(); flushList();
  return blocks;
}

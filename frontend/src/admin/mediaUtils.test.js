import test from 'node:test';
import assert from 'node:assert/strict';
import { appendMediaUrl, filterMedia, formatMediaSize, isManagedMediaUrl, mediaMarkdown } from './mediaUtils.js';
const url = `/uploads/media/${'a'.repeat(32)}.webp`;
const sample = {url, original_name:'Architecture.png', alt_text:'Architecture [API]'};
test('managed image URLs are constrained to generated local paths', () => {
  assert.equal(isManagedMediaUrl(url), true);
  assert.equal(isManagedMediaUrl('https://evil.example/track.webp'), false);
  assert.equal(isManagedMediaUrl('/uploads/media/../../key.webp'), false);
  assert.equal(isManagedMediaUrl('//evil.example/a.webp'), false);
});
test('markdown image insertion sanitizes alternative text', () => {
  assert.equal(mediaMarkdown(sample), `![Architecture  API](${url})`);
  assert.equal(mediaMarkdown({url: 'javascript:alert(1)'}), '');
});
test('file searching and byte display', () => {
  assert.equal(filterMedia([sample], 'ARCHI').length, 1);
  assert.equal(filterMedia([sample], 'rien').length, 0);
  assert.equal(formatMediaSize(2048), '2.0 Kio');
});
test('project media selections are unique', () => {
  assert.deepEqual(appendMediaUrl([url], url), [url]);
  assert.deepEqual(appendMediaUrl([], url), [url]);
});

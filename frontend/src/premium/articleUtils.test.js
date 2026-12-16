import test from 'node:test';
import assert from 'node:assert/strict';
import { articleBlocks, slugifyArticle } from './articleUtils.js';

test('slugify produces stable lowercase URL slugs', () => {
  assert.equal(slugifyArticle('Déploiement Sécurisé : FastAPI & React !'), 'deploiement-securise-fastapi-react');
});
test('markdown subset converts headings, lists, code and paragraphs without HTML interpretation', () => {
  const input = '# Test\n\nUn texte.\n\n- Un\n- Deux\n\n```python\nprint("ok")\n```\n\n<script>alert(1)</script>';
  const blocks = articleBlocks(input);
  assert.equal(blocks[0].type, 'heading');
  assert.deepEqual(blocks[2].items, ['Un', 'Deux']);
  assert.equal(blocks[3].type, 'code');
  assert.equal(blocks[3].language, 'python');
  assert.equal(blocks[4].text, '<script>alert(1)</script>'); // React renders as escaped text.
});
test('unclosed code fences are treated as literal code', () => {
  assert.deepEqual(articleBlocks('```bash\necho hello'), [{ type: 'code', text: 'echo hello', language: 'bash' }]);
});

test('image blocks only allow internally managed screenshot/media paths', () => {
  const valid = `/uploads/media/${'a'.repeat(32)}.webp`;
  const blocks = articleBlocks(`Avant\n\n![Diagramme](${valid})\n\n![unsafe](javascript:alert(1))`);
  assert.equal(blocks[1].type, 'image');
  assert.equal(blocks[1].alt, 'Diagramme');
  assert.equal(blocks[1].src, valid);
  assert.equal(blocks[2].type, 'paragraph');
  assert.ok(blocks[2].text.includes('javascript:'));
});

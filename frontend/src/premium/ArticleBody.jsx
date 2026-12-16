import { articleBlocks } from './articleUtils.js';

/** React escapes the source automatically. No dangerouslySetInnerHTML. */
export default function ArticleBody({ content }) {
  return <div className="article-markdown">
    {articleBlocks(content).map((block, index) => {
      const key = `${block.type}-${index}`;
      if (block.type === 'heading') {
        if (block.level === 1) return <h2 key={key}>{block.text}</h2>;
        if (block.level === 2) return <h3 key={key}>{block.text}</h3>;
        return <h4 key={key}>{block.text}</h4>;
      }
      if (block.type === 'image') return <figure key={key} className="article-image"><img loading="lazy" decoding="async" src={block.src} alt={block.alt || ''} />{block.alt && <figcaption>{block.alt}</figcaption>}</figure>;
      if (block.type === 'code') return <figure key={key} className="article-code"><figcaption>{block.language || 'Code'}</figcaption><pre><code>{block.text}</code></pre></figure>;
      if (block.type === 'quote') return <blockquote key={key}>{block.text}</blockquote>;
      if (block.type === 'list') return <ul key={key}>{block.items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
      return <p key={key}>{block.text}</p>;
    })}
  </div>;
}

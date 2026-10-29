import { visit, SKIP } from 'unist-util-visit';
import { pathWithBase } from './url-path.mjs';

const element = (tagName, properties = {}, children = []) => ({ type: 'element', tagName, properties, children });
const text = (value) => ({ type: 'text', value });
const plainText = (node) => node.type === 'text' ? node.value : (node.children || []).map(plainText).join('');

/** Build-time affordances shared by Markdown and MDX. No browser framework. */
export default function rehypeTechnical({ base = '/' } = {}) {
  return (tree) => {
    // Normalize descendants before wrapping tables/code and skipping those subtrees.
    visit(tree, 'element', (node) => {
      if (node.tagName === 'img') {
        const src = node.properties.src;
        if (typeof src === 'string' && src.startsWith('/')) node.properties.src = pathWithBase(src, base);
        node.properties.loading ||= 'lazy';
        node.properties.decoding ||= 'async';
      }
      if (node.tagName === 'a') {
        const href = node.properties.href;
        if (typeof href === 'string' && href.startsWith('/')) node.properties.href = pathWithBase(href, base);
      }
    });
    const usedIds = new Set();
    visit(tree, 'element', (node, index, parent) => {
      if (['h2', 'h3'].includes(node.tagName)) {
        const title = plainText(node);
        const initial = node.properties.id || title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-') || 'section';
        let id = initial;
        for (let suffix = 1; usedIds.has(id); suffix++) id = `${initial}-${suffix}`;
        usedIds.add(id);
        node.properties.id = id;
        node.children.push(element('a', { href: `#${id}`, className: ['heading-anchor'], ariaLabel: `Link to ${title}` }, [text('#')]));
      }
      if (!parent || index === undefined) return;
      if (node.tagName === 'table') {
        parent.children[index] = element('div', { className: ['table-scroll'], role: 'region', tabIndex: 0, ariaLabel: 'Scrollable data table' }, [node]);
        return SKIP;
      }
      if (node.tagName !== 'pre') return;
      const code = node.children.find((child) => child.tagName === 'code');
      if (!code) return;
      const classes = code.properties.className || [];
      const language = node.properties['data-language'] || node.properties.dataLanguage || classes.find((value) => value.startsWith('language-'))?.replace('language-', '') || 'text';
      if (language === 'mermaid') {
        parent.children[index] = element('figure', { className: ['mermaid-diagram'], 'data-mermaid': true }, [
          element('figcaption', {}, [text('Diagram · Mermaid')]),
          element('div', { className: ['mermaid-rendered'] }, []),
          element('details', { open: true }, [element('summary', {}, [text('Diagram source (text fallback)')]), node]),
        ]);
      } else {
        parent.children[index] = element('div', { className: ['code-block'] }, [
          element('div', { className: ['code-toolbar'] }, [
            element('span', { className: ['code-language'] }, [text(String(language))]),
            element('button', { type: 'button', className: ['code-copy'], hidden: true, ariaLabel: `Copy ${language} code` }, [text('Copy')]),
            element('span', { className: ['visually-hidden', 'copy-status'], role: 'status', ariaLive: 'polite' }),
          ]), node,
        ]);
      }
      return SKIP;
    });
  };
}

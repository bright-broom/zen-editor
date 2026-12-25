import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { sanitizeText } from '@/lib/utils/security';

const FRONT_MATTER = /^---\n[\s\S]*?\n---(?:\n|$)/;

export const renderMarkdown = (source: string): string => {
  const body = source.replace(/\r\n?/g, '\n').replace(FRONT_MATTER, '');
  const html = marked.parse(body, { async: false, gfm: true, breaks: false });
  const container = document.createElement('div');
  container.innerHTML = DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'form', 'iframe'] });
  for (const link of container.querySelectorAll('a[href]')) {
    if (link.getAttribute('href')?.startsWith('#')) continue;
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
  }
  return container.innerHTML;
};

const DOCUMENT_STYLE = `
body{max-width:46rem;margin:2rem auto;padding:0 1.25rem;font:16px/1.75 "Segoe UI","Hiragino Sans","BIZ UDPGothic",Meiryo,sans-serif;color:#1f1f1f}
h1,h2,h3{line-height:1.35;margin:1.8em 0 .6em}h1,h2{border-bottom:1px solid #ddd;padding-bottom:.25em}
code,pre{font-family:"Cascadia Mono",Consolas,Menlo,"BIZ UDGothic",monospace;font-size:.9em}
code{background:#f2f2f2;padding:.1em .35em;border-radius:3px}pre{background:#f6f6f6;padding:1em;border-radius:6px;white-space:pre-wrap}
pre code{background:none;padding:0}blockquote{margin:1em 0;padding-left:1em;border-left:3px solid #ccc;color:#555}
table{border-collapse:collapse}th,td{border:1px solid #ccc;padding:.4em .75em}img{max-width:100%}
.plain{white-space:pre-wrap;overflow-wrap:anywhere;font-family:"Cascadia Mono",Consolas,Menlo,"BIZ UDGothic",monospace;font-size:13px}
`;

export const isMarkdownFile = (name: string | undefined): boolean =>
  /\.(md|markdown|mdx)$/i.test(name ?? '');

export const buildHtmlDocument = (name: string, content: string, lang: string): string => {
  const body = isMarkdownFile(name)
    ? renderMarkdown(content)
    : `<div class="plain">${sanitizeText(content)}</div>`;
  return `<!doctype html>\n<html lang="${lang}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${sanitizeText(name)}</title>\n<style>${DOCUMENT_STYLE}</style>\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
};

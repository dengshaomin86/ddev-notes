/**
 * 极简 Markdown 渲染器：只覆盖笔记里常用的语法。
 * 先转义所有文本，再生成标签；链接仅允许 http(s)/mailto，避免注入。
 */

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

function inline(raw) {
  const codes = [];
  let text = String(raw).replace(/`([^`\n]+)`/g, (_, code) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });

  text = text
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/~~([^~\n]+)~~/g, '<del>$1</del>')
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const safe = /^(https?:\/\/|mailto:)/i.test(url) ? url : '#';
      return `<a href="${safe}" target="_blank" rel="noreferrer noopener">${label}</a>`;
    });

  return text.replace(/\u0000(\d+)\u0000/g, (_, index) => codes[Number(index)]);
}

function renderNodes(nodes) {
  if (!nodes.length) return '';
  const tag = nodes[0].ordered ? 'ol' : 'ul';
  const items = nodes
    .map((node) => {
      let body = inline(escapeHtml(node.text));
      const task = node.text.match(/^\[([ xX])\]\s+([\s\S]*)$/);
      if (task) {
        const done = task[1].toLowerCase() === 'x';
        body = `<span class="md-task${done ? ' is-done' : ''}" aria-hidden="true"></span>${inline(escapeHtml(task[2]))}`;
      }
      const children = node.children.length ? renderNodes(node.children) : '';
      return `<li>${body}${children}</li>`;
    })
    .join('');
  return `<${tag}>${items}</${tag}>`;
}

function renderList(items) {
  const root = { children: [] };
  const stack = [{ indent: -1, node: root }];
  for (const item of items) {
    while (stack.length > 1 && item.indent <= stack[stack.length - 1].indent) stack.pop();
    const node = { text: item.text, ordered: item.ordered, children: [] };
    stack[stack.length - 1].node.children.push(node);
    stack.push({ indent: item.indent, node });
  }
  return renderNodes(root.children);
}

function splitTableRow(line) {
  const text = line.trim();
  const cells = [];
  let start = 0;
  for (const match of text.matchAll(/\\[\\|]|\|/g)) {
    if (match[0] !== '|') continue;
    if (match.index > 0) cells.push(text.slice(start, match.index));
    start = match.index + 1;
  }
  if (start < text.length) cells.push(text.slice(start));
  return cells.map((cell) => cell.trim().replace(/\\([\\|])/g, '$1'));
}

function tableAlignment(cell) {
  if (!/^:?-+:?$/.test(cell)) return null;
  if (cell.endsWith(':')) return cell.startsWith(':') ? 'center' : 'right';
  return 'left';
}

function renderTableRow(cells, alignments, tag) {
  const scope = tag === 'th' ? ' scope="col"' : '';
  const html = alignments.map((alignment, index) =>
    `<${tag}${scope} class="md-align-${alignment}">${inline(escapeHtml(cells[index] ?? ''))}</${tag}>`
  );
  return `<tr>${html.join('')}</tr>`;
}

export function renderMarkdown(source) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  const paragraph = [];
  let i = 0;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    const html = inline(escapeHtml(paragraph.join('\n'))).replace(/\n/g, '<br>');
    out.push(`<p>${html}</p>`);
    paragraph.length = 0;
  };

  while (i < lines.length) {
    const line = lines[i];

    const fence = line.match(/^\s*(```|~~~)\s*([\w+#.-]*)\s*$/);
    if (fence) {
      flushParagraph();
      const marker = fence[1];
      const lang = fence[2];
      const buffer = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        buffer.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(
        `<pre><code${lang ? ` class="lang-${escapeHtml(lang)}"` : ''}>${escapeHtml(buffer.join('\n'))}</code></pre>`
      );
      continue;
    }

    if (!line.trim()) {
      flushParagraph();
      i += 1;
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      flushParagraph();
      const level = heading[1].length;
      out.push(`<h${level}>${inline(escapeHtml(heading[2]))}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
      flushParagraph();
      out.push('<hr>');
      i += 1;
      continue;
    }

    if (/^\s{0,3}>\s?/.test(line)) {
      flushParagraph();
      const quote = [];
      while (i < lines.length && /^\s{0,3}>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote>${inline(escapeHtml(quote.join('\n'))).replace(/\n/g, '<br>')}</blockquote>`);
      continue;
    }

    if (!paragraph.length && line.includes('|') && lines[i + 1]) {
      const header = splitTableRow(line);
      const alignments = splitTableRow(lines[i + 1]).map(tableAlignment);
      if (header.length && header.length === alignments.length && alignments.every(Boolean)) {
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() &&
          !/^\s*(?:```|~~~|#{1,6}\s|>|(?:[-*+]|\d+[.)])\s|([-*_])(?:\s*\1){2,}\s*$)/.test(lines[i])) {
          rows.push(renderTableRow(splitTableRow(lines[i]), alignments, 'td'));
          i += 1;
        }
        const head = renderTableRow(header, alignments, 'th');
        const body = rows.length ? `<tbody>${rows.join('')}</tbody>` : '';
        out.push(`<div class="md-table"><table><thead>${head}</thead>${body}</table></div>`);
        continue;
      }
    }

    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      flushParagraph();
      const items = [];
      while (i < lines.length) {
        const match = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
        if (match) {
          items.push({
            indent: match[1].length,
            ordered: /^\d/.test(match[2]),
            text: match[3]
          });
          i += 1;
          continue;
        }
        if (items.length && lines[i].trim() && /^\s+/.test(lines[i])) {
          items[items.length - 1].text += ` ${lines[i].trim()}`;
          i += 1;
          continue;
        }
        break;
      }
      out.push(renderList(items));
      continue;
    }

    paragraph.push(line);
    i += 1;
  }

  flushParagraph();
  return out.join('\n');
}

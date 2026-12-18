import React from 'react';

function isSafeHttpUrl(url) {
  return /^https?:\/\//i.test(url);
}

function renderInline(text, dark = false, keyPrefix = 'in') {
  if (!text) return null;

  // Tokenize markdown links, bold, inline code, italic, bare URLs, and emails safely.
  const tokenRegex =
    /(\*\*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|\*([^\s*][^*]*?)\*|(https?:\/\/[^\s),*]+)|([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}))/g;

  const nodes = [];
  let lastIndex = 0;
  let match;
  let idx = 0;

  const linkClass = dark
    ? 'text-emerald-300 underline decoration-emerald-400/50 hover:text-emerald-200 break-all'
    : 'text-[#1B5E3A] font-medium underline decoration-[#35604A]/50 hover:text-[#12301F] break-all';

  const boldClass = dark ? 'font-bold text-white' : 'font-semibold text-[#0D2417]';
  const codeClass = dark
    ? "font-['JetBrains_Mono',monospace] text-[11px] px-1.5 py-0.5 rounded bg-white/10 text-emerald-200"
    : "font-['JetBrains_Mono',monospace] text-[12px] px-1.5 py-0.5 rounded bg-[#F2EBDC] text-[#12301F]";

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const key = `${keyPrefix}-${idx++}`;

    if (match[2] && match[3] && isSafeHttpUrl(match[3])) {
      // **[label](url)**
      nodes.push(
        <a
          key={key}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className={`${linkClass} font-bold`}
        >
          {match[2]}
        </a>
      );
    } else if (match[4] && match[5] && isSafeHttpUrl(match[5])) {
      // [label](url)
      nodes.push(
        <a
          key={key}
          href={match[5]}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {match[4]}
        </a>
      );
    } else if (match[6]) {
      // **bold** (may contain URL or email inside)
      nodes.push(
        <strong key={key} className={boldClass}>
          {renderInline(match[6], dark, `${key}-b`)}
        </strong>
      );
    } else if (match[7]) {
      // `code`
      nodes.push(
        <code key={key} className={codeClass}>
          {match[7]}
        </code>
      );
    } else if (match[8]) {
      // *italic*
      nodes.push(<em key={key}>{renderInline(match[8], dark, `${key}-i`)}</em>);
    } else if (match[9] && isSafeHttpUrl(match[9])) {
      // bare https://... URL (strip trailing sentence period if attached)
      let rawUrl = match[9];
      let trailing = '';
      while (/[.,;:!?]$/.test(rawUrl)) {
        trailing = rawUrl.slice(-1) + trailing;
        rawUrl = rawUrl.slice(0, -1);
      }
      nodes.push(
        <React.Fragment key={key}>
          <a
            href={rawUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            {rawUrl}
          </a>
          {trailing}
        </React.Fragment>
      );
    } else if (match[10]) {
      // email address
      nodes.push(
        <a key={key} href={`mailto:${match[10]}`} className={linkClass}>
          {match[10]}
        </a>
      );
    } else {
      nodes.push(match[0]);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export default function FormattedMessage({ text, dark = false }) {
  if (!text) return null;

  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const elements = [];
  let listItems = [];
  let listType = null; // 'ul' | 'ol'

  const flushList = (keySeed) => {
    if (listItems.length === 0) return;
    if (listType === 'ol') {
      elements.push(
        <ol key={`ol-${keySeed}`} className="my-1.5 space-y-1 pl-4 list-decimal marker:font-semibold">
          {listItems.map((item, idx) => (
            <li key={`oli-${keySeed}-${idx}`} className="pl-1 leading-relaxed">
              {renderInline(item, dark, `ol-${keySeed}-${idx}`)}
            </li>
          ))}
        </ol>
      );
    } else {
      const dotClass = dark ? 'bg-emerald-400' : 'bg-[#2E6A47]';
      elements.push(
        <ul key={`ul-${keySeed}`} className="my-1.5 space-y-1.5">
          {listItems.map((item, idx) => (
            <li key={`uli-${keySeed}-${idx}`} className="flex items-start gap-2 leading-relaxed">
              <span
                aria-hidden="true"
                className={`mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotClass}`}
              />
              <span className="flex-1 min-w-0">
                {renderInline(item, dark, `ul-${keySeed}-${idx}`)}
              </span>
            </li>
          ))}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, lineIdx) => {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList(lineIdx);
      return;
    }

    // Bullet item: * text, - text, • text
    const ulMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (ulMatch) {
      if (listType && listType !== 'ul') flushList(lineIdx);
      listType = 'ul';
      listItems.push(ulMatch[1]);
      return;
    }

    // Ordered list item: 1. text
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listType && listType !== 'ol') flushList(lineIdx);
      listType = 'ol';
      listItems.push(olMatch[1]);
      return;
    }

    flushList(lineIdx);

    // Markdown heading: ### Heading
    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      elements.push(
        <p
          key={`h-${lineIdx}`}
          className={`font-bold mt-2 first:mt-0 ${dark ? 'text-white' : 'text-[#0D2417]'}`}
        >
          {renderInline(headingMatch[1], dark, `hd-${lineIdx}`)}
        </p>
      );
      return;
    }

    elements.push(
      <p key={`p-${lineIdx}`} className="mt-1.5 first:mt-0 leading-relaxed">
        {renderInline(trimmed, dark, `p-${lineIdx}`)}
      </p>
    );
  });

  flushList('end');

  return <div className="space-y-0.5 break-words">{elements}</div>;
}

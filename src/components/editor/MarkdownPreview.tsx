import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Check, Copy } from 'lucide-react';

interface MarkdownPreviewProps {
  content: string;
  emptyPlaceholder?: string;
}

function safeUrlTransform(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-slate-800 bg-[#1e2433]">
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#141926] px-4 py-2 text-xs text-slate-400">
        <span className="font-mono lowercase">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${language || 'code'} snippet`}
          className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={oneDark}
        PreTag="div"
        customStyle={{
          margin: 0,
          padding: '1rem 1.15rem',
          background: '#1a202e',
          fontSize: '0.86rem',
          lineHeight: 1.65,
          borderRadius: 0,
        }}
        codeTagProps={{
          style: {
            fontFamily: "var(--font-mono), 'JetBrains Mono', ui-monospace, monospace",
          },
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

export function MarkdownPreview({
  content,
  emptyPlaceholder = 'Start writing Markdown to see your formatted preview here.',
}: MarkdownPreviewProps) {
  if (!content.trim()) {
    return (
      <p className="text-sm italic text-slate-400 dark:text-slate-500">{emptyPlaceholder}</p>
    );
  }

  return (
    <div className="markdown-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={safeUrlTransform}
        components={{
          code({ className, children, ...props }) {
            const match = /language-([a-zA-Z0-9_+-]+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');

            if (isBlock) {
              return <CodeBlock language={match ? match[1] : 'text'} code={text} />;
            }

            return (
              <code
                className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.875em] font-medium text-slate-900 dark:bg-slate-800 dark:text-blue-300"
                {...props}
              >
                {children}
              </code>
            );
          },
          a({ href, children, ...props }) {
            const safeHref = href ? safeUrlTransform(href) : '';
            if (!safeHref) {
              return <span className="text-slate-500">{children}</span>;
            }
            const isExternal = safeHref.startsWith('http');
            return (
              <a
                href={safeHref}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                {...props}
              >
                {children}
              </a>
            );
          },
          img({ src, alt, ...props }) {
            const safeSrc = src ? safeUrlTransform(src) : '';
            if (!safeSrc) return null;
            return <img src={safeSrc} alt={alt || ''} referrerPolicy="no-referrer" {...props} />;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

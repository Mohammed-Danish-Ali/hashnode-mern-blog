import { useRef, useState } from 'react';
import {
  Bold,
  Code,
  Code2,
  Heading2,
  Italic,
  Link2,
  List,
  Quote,
} from 'lucide-react';
import { estimateClientReadingTime } from '../../utils/format';
import { MarkdownPreview } from './MarkdownPreview';

interface MarkdownEditorProps {
  value: string;
  onChange: (next: string) => void;
}

type ViewMode = 'split' | 'write' | 'preview';

export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('split');

  const stats = estimateClientReadingTime(value);

  function insertSnippet(before: string, after = '', placeholder = '') {
    const textarea = textareaRef.current;
    if (!textarea) {
      onChange(`${value}${before}${placeholder}${after}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);

    window.requestAnimationFrame(() => {
      textarea.focus();
      const cursorStart = start + before.length;
      textarea.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  const toolbarActions = [
    {
      label: 'Heading',
      icon: Heading2,
      action: () => insertSnippet('\n## ', '\n', 'Section heading'),
    },
    {
      label: 'Bold',
      icon: Bold,
      action: () => insertSnippet('**', '**', 'bold text'),
    },
    {
      label: 'Italic',
      icon: Italic,
      action: () => insertSnippet('*', '*', 'italic text'),
    },
    {
      label: 'Inline code',
      icon: Code,
      action: () => insertSnippet('`', '`', 'const x = 42'),
    },
    {
      label: 'Code block',
      icon: Code2,
      action: () =>
        insertSnippet('\n```typescript\n', '\n```\n', 'export function greet(name: string) {\n  return `Hello, ${name}`;\n}'),
    },
    {
      label: 'Link',
      icon: Link2,
      action: () => insertSnippet('[', '](https://example.com)', 'link label'),
    },
    {
      label: 'Bullet list',
      icon: List,
      action: () => insertSnippet('\n- ', '\n', 'List item'),
    },
    {
      label: 'Blockquote',
      icon: Quote,
      action: () => insertSnippet('\n> ', '\n', 'Key engineering takeaway'),
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Toolbar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Markdown formatting shortcuts">
          {toolbarActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                title={item.label}
                aria-label={`Insert ${item.label}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden font-mono-tabular text-xs text-slate-500 sm:inline dark:text-slate-400">
            {stats.words} words · {stats.minutes} min read
          </span>

          <div
            className="inline-flex items-center rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800"
            role="tablist"
            aria-label="Editor layout mode"
          >
            {(['write', 'split', 'preview'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  viewMode === mode
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Editor & Live Preview Panes */}
      <div
        className={`grid min-h-[460px] ${
          viewMode === 'split'
            ? 'grid-cols-1 divide-y divide-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0 dark:divide-slate-800'
            : 'grid-cols-1'
        }`}
      >
        {(viewMode === 'write' || viewMode === 'split') && (
          <div className="flex flex-col">
            <label htmlFor="markdown-editor-textarea" className="sr-only">
              Article Markdown content
            </label>
            <textarea
              id="markdown-editor-textarea"
              ref={textareaRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Write your article in Markdown... Use ```language for syntax-highlighted code blocks."
              spellCheck="true"
              className="min-h-[460px] w-full flex-1 resize-y bg-transparent p-5 font-mono text-[14px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        )}

        {(viewMode === 'preview' || viewMode === 'split') && (
          <div
            data-testid="markdown-live-preview"
            className="min-h-[460px] overflow-y-auto bg-white p-6 dark:bg-[#0B1120]"
          >
            <MarkdownPreview content={value} />
          </div>
        )}
      </div>
    </div>
  );
}

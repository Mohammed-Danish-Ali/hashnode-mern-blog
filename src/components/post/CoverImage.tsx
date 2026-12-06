import { useState } from 'react';
import { Code2 } from 'lucide-react';

interface CoverImageProps {
  src?: string;
  title: string;
  className?: string;
}

export function CoverImage({ src, title, className = 'aspect-[16/9]' }: CoverImageProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div
        className={`overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900 ${className}`}
      >
        <img
          src={src}
          alt={`Cover illustration for ${title}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 px-6 text-center dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <Code2 className="h-7 w-7 text-slate-400 dark:text-slate-600" aria-hidden="true" />
      <span className="line-clamp-2 max-w-[260px] text-xs font-medium text-slate-500 dark:text-slate-400">
        {title}
      </span>
    </div>
  );
}

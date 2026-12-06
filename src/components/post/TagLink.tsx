import { Link } from 'react-router-dom';

interface TagLinkProps {
  tag: string;
  active?: boolean;
  onClick?: (tag: string) => void;
}

export function TagLink({ tag, active = false, onClick }: TagLinkProps) {
  const baseClass = `inline-flex items-center text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
    active
      ? 'text-blue-700 underline underline-offset-4 dark:text-blue-400'
      : 'text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400'
  }`;

  if (onClick) {
    return (
      <button type="button" onClick={() => onClick(tag)} className={baseClass}>
        #{tag}
      </button>
    );
  }

  return (
    <Link to={`/tag/${encodeURIComponent(tag)}`} className={baseClass}>
      #{tag}
    </Link>
  );
}

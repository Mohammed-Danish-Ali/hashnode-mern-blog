export function formatPublishDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'D';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function estimateClientReadingTime(markdown: string): { words: number; minutes: number } {
  const cleaned = markdown
    .replace(/```[a-zA-Z0-9_-]*\n?/g, ' ')
    .replace(/[#>*_~`[\]()|-]/g, ' ')
    .trim();
  if (!cleaned) return { words: 0, minutes: 1 };
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  return { words, minutes: Math.max(1, Math.ceil(words / 200)) };
}

export const COVER_PRESETS = [
  { label: 'MongoDB Index Tree', url: '/covers/mongodb-indexing.svg' },
  { label: 'React Component Tree', url: '/covers/react-rendering.svg' },
  { label: 'Node.js Stream Pipeline', url: '/covers/node-streams.svg' },
  { label: 'JWT Auth Architecture', url: '/covers/jwt-auth.svg' },
  { label: 'Markdown Split Editor', url: '/covers/markdown-ast.svg' },
];

export const AVATAR_PRESETS = [
  { label: 'Cobalt Portrait', url: '/avatars/maya.svg' },
  { label: 'Slate Portrait', url: '/avatars/arjun.svg' },
  { label: 'Indigo Portrait', url: '/avatars/elena.svg' },
];

import { Link } from 'react-router-dom';
import type { Post } from '../../types';
import { formatPublishDate } from '../../utils/format';
import { Avatar } from './Avatar';
import { CoverImage } from './CoverImage';
import { TagLink } from './TagLink';

interface PostCardProps {
  post: Post;
  featured?: boolean;
  onTagSelect?: (tag: string) => void;
}

export function PostCard({ post, featured = false, onTagSelect }: PostCardProps) {
  const publishedDate = formatPublishDate(post.createdAt);

  if (featured) {
    return (
      <article className="group grid grid-cols-1 items-stretch gap-6 border-b border-slate-200 pb-10 lg:grid-cols-12 lg:gap-10 dark:border-slate-800">
        <div className="lg:col-span-6">
          <Link to={`/post/${post.slug}`} className="block h-full">
            <CoverImage
              src={post.coverImage}
              title={post.title}
              className="aspect-[16/10] w-full lg:h-full"
            />
          </Link>
        </div>

        <div className="flex flex-col justify-center lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Link
              to={`/@${post.author.username}`}
              className="inline-flex items-center gap-2 font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400"
            >
              <Avatar src={post.author.avatarUrl} name={post.author.name} size="xs" />
              <span>{post.author.name}</span>
            </Link>
            <span aria-hidden="true">·</span>
            <time dateTime={post.createdAt} className="tabular-nums">
              {publishedDate}
            </time>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{post.readingTime} min read</span>
          </div>

          <h2 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-blue-600 sm:text-3xl dark:text-white dark:group-hover:text-blue-400">
            <Link to={`/post/${post.slug}`}>{post.title}</Link>
          </h2>

          <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
            {post.excerpt}
          </p>

          {post.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              {post.tags.map((tag) => (
                <TagLink key={tag} tag={tag} onClick={onTagSelect} />
              ))}
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article className="group grid grid-cols-1 items-start gap-6 border-b border-slate-200 py-8 sm:grid-cols-12 dark:border-slate-800">
      <div className={post.coverImage ? 'sm:col-span-8' : 'sm:col-span-12'}>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link
            to={`/@${post.author.username}`}
            className="inline-flex items-center gap-2 font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400"
          >
            <Avatar src={post.author.avatarUrl} name={post.author.name} size="xs" />
            <span>{post.author.name}</span>
          </Link>
          <span aria-hidden="true">·</span>
          <time dateTime={post.createdAt} className="tabular-nums">
            {publishedDate}
          </time>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{post.readingTime} min read</span>
        </div>

        <h3 className="mt-2.5 text-xl font-bold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
          <Link to={`/post/${post.slug}`}>{post.title}</Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
          {post.excerpt}
        </p>

        {post.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {post.tags.map((tag) => (
              <TagLink key={tag} tag={tag} onClick={onTagSelect} />
            ))}
          </div>
        )}
      </div>

      {post.coverImage && (
        <div className="sm:col-span-4">
          <Link to={`/post/${post.slug}`} className="block">
            <CoverImage src={post.coverImage} title={post.title} className="aspect-[16/10] w-full" />
          </Link>
        </div>
      )}
    </article>
  );
}

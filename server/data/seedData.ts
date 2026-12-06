import type { SocialLinks } from '../utils/postHelpers';
import { calculateReadingTime, generateExcerpt } from '../utils/postHelpers';

export interface StoredUser {
  id: string;
  name: string;
  username: string;
  email: string;
  passwordHash: string;
  bio: string;
  avatarUrl: string;
  socialLinks: SocialLinks;
  createdAt: string;
  updatedAt: string;
}

export interface StoredPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  coverImage: string;
  tags: string[];
  status: 'draft' | 'published';
  authorId: string;
  readingTime: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSnapshot {
  users: StoredUser[];
  posts: StoredPost[];
}

const AUTHOR_MAYA_ID = '66f100000000000000000001';
const AUTHOR_ARJUN_ID = '66f100000000000000000002';
const AUTHOR_ELENA_ID = '66f100000000000000000003';

// Seeded showcase authors use locked non-loginable marker hashes; visitors register their own account with bcryptjs.
const LOCKED_SEED_HASH = '!seed-author-account-locked!';

const POST_1_CONTENT = `## Why Feed Queries Slow Down First

When a developer blogging platform grows past a few thousand posts, the public feed is almost always the first endpoint to feel query latency. Filtering by \`status: "published"\`, narrowing by \`tags\`, and sorting newest-first without a matching compound index forces MongoDB to perform an in-memory sort over every scanned document.

### Designing the ESR Index Order

MongoDB's **Equality, Sort, Range (ESR)** guideline gives us a clear blueprint for our \`Post\` collection:

\`\`\`javascript
// server/models/Post.js
postSchema.index({ status: 1, createdAt: -1 });
postSchema.index({ status: 1, tags: 1, createdAt: -1 });

// Compound text index for keyword search without external engines
postSchema.index(
  { title: 'text', content: 'text', tags: 'text' },
  { weights: { title: 10, tags: 5, content: 2 } }
);
\`\`\`

Because \`tags\` is an array of lowercase strings, MongoDB automatically builds a **multikey index**. When a reader clicks \`#mongodb\` on the feed, the query planner satisfies equality on \`status\` and \`tags\` directly from the B-Tree and walks the index entries in reverse \`createdAt\` order—eliminating the blocking \`SORT\` stage completely.

### Verifying with \`explain("executionStats")\`

Before shipping any schema change, verify that \`totalDocsExamined\` closely tracks \`nReturned\`:

\`\`\`javascript
const stats = await Post.find({ status: 'published', tags: 'mongodb' })
  .sort({ createdAt: -1 })
  .limit(10)
  .explain('executionStats');

console.log({
  stage: stats.executionStats.executionStages.stage,
  docsExamined: stats.executionStats.totalDocsExamined,
  returned: stats.executionStats.nReturned,
});
\`\`\`

### Key Takeaways

- Always keep \`status\` first in feed compound indexes so draft articles are excluded at the index boundary.
- Normalize tags to lowercase before saving to prevent case-fragmented multikey entries.
- Weight \`title\` higher than \`content\` in your text index so exact headline matches rank above passing mentions.`;

const POST_2_CONTENT = `## Keeping Global Auth State Predictable

A clean authentication architecture separates **transport mechanics** from **UI state**. Instead of scattering \`Authorization\` headers across every component, centralize token handling inside a single Axios client paired with a focused \`AuthContext\`.

### Request & Response Interceptors

An Axios instance ensures every protected API request carries credentials automatically while gracefully catching expired sessions on \`401 Unauthorized\`:

\`\`\`typescript
import axios from 'axios';

export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getInMemoryToken();
  if (token) {
    config.headers.Authorization = \`Bearer \${token}\`;
  }
  return config;
});
\`\`\`

### Hydrating Session State on Mount

Rather than trusting client-side flags, call \`GET /api/auth/me\` once when the application boots. While that check is in flight, \`ProtectedRoute\` renders a calm loading state so logged-in users refreshing \`/dashboard\` never get bounced to \`/login\`:

\`\`\`tsx
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
\`\`\`

### Why This Scales

By keeping per-page data (feed results, draft lists, editor state) local to the route that owns it and reserving Context strictly for authentication, typing inside the Markdown editor never triggers unrelated re-renders across the navigation tree.`;

const POST_3_CONTENT = `## Beyond Basic \`authMiddleware\`

Verifying a JSON Web Token tells you **who** sent the request—authentication. It does not tell you whether that user is allowed to modify a given resource—**authorization**.

### Enforcing Ownership on the Server

Hiding the "Edit" or "Delete" button in React is a UX convenience, never a security boundary. Any user can craft a direct \`PUT /api/posts/:id\` request with their own valid JWT. Always compare \`post.author\` against \`req.user.id\` inside the service layer:

\`\`\`typescript
export async function updatePost(userId: string, postId: string, payload: PostInput) {
  const post = await PostModel.findById(postId);
  if (!post) {
    throw new AppError('Article not found', 404);
  }

  if (post.author.toString() !== userId) {
    throw new AppError('You do not have permission to edit this article', 403);
  }

  Object.assign(post, payload);
  await post.save();
  return post;
}
\`\`\`

### Handling Draft Visibility Safely

Drafts deserve the same server-side boundary. On \`GET /api/posts/:slug\`, inspect an optional JWT:

1. If the article is \`published\`, return it to any visitor.
2. If the article is \`draft\`, return it **only** when \`req.user?.id === post.author.toString()\`.
3. Otherwise return \`404 Not Found\` so draft slugs cannot be enumerated by outsiders.

### Hardening Password Storage

Always hash passwords with \`bcryptjs\` using at least 10 salt rounds before persistence, and strip \`passwordHash\` from every serialized user projection—including registration, login, and public author profiles.`;

const POST_4_CONTENT = `## Building Ergonomic Split-Pane Writing Tools

Developers think in Markdown because it stays out of the way while writing code-heavy documentation. The best publishing workflows combine a fast, distraction-free editor with immediate visual feedback.

### Safe Rendering Without Raw HTML Injection

When pairing \`react-markdown\` with \`react-syntax-highlighter\`, resist enabling raw HTML plugins unless you also wire a strict sanitizer. By default, \`react-markdown\` renders Markdown into safe React elements and escapes raw \`<script>\` tags automatically.

\`\`\`tsx
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

export function MarkdownPreview({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        code({ className, children, ...props }) {
          const match = /language-(\\w+)/.exec(className || '');
          if (match) {
            return (
              <SyntaxHighlighter language={match[1]} style={oneDark} PreTag="div">
                {String(children).replace(/\\n$/, '')}
              </SyntaxHighlighter>
            );
          }
          return <code className="inline-code" {...props}>{children}</code>;
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
\`\`\`

### Reading Time & Slug Collisions

Two small details make a blogging engine feel finished:

- **Reading time**: strip Markdown fences and compute \`Math.max(1, Math.ceil(words / 200))\` so short guides read \`1 min read\` while deep dives set accurate expectations.
- **Slug uniqueness**: if two authors both publish *"Getting Started with Express"*, keep the first slug clean and append a short random suffix like \`-a4f9c2\` on collision instead of throwing a raw database duplicate-key error.`;

const POST_5_CONTENT = `## Controlling Backpressure in Node.js APIs

Node.js excels at I/O-bound workloads, but reading large payloads into memory before forwarding them can quickly exhaust container RAM under concurrent load. Streams let you process data in bounded chunks while respecting downstream consumer speed.

### Using \`stream/promises\` Pipeline

Always prefer \`pipeline\` over manual \`.pipe()\` chains. Manual piping silently drops errors on intermediate streams and leaks file descriptors when a client disconnects mid-response:

\`\`\`javascript
import { pipeline } from 'node:stream/promises';
import { createReadStream } from 'node:fs';
import { createGzip } from 'node:zlib';

export async function streamCompressedExport(filePath, res) {
  res.setHeader('Content-Encoding', 'gzip');
  res.setHeader('Content-Type', 'application/json');

  await pipeline(
    createReadStream(filePath, { highWaterMark: 16 * 1024 }),
    createGzip({ level: 6 }),
    res
  );
}
\`\`\`

### Why \`highWaterMark\` Matters

The \`highWaterMark\` sets the internal buffer threshold (16 KB by default for byte streams). When the writable destination's buffer fills up, \`stream.write()\` returns \`false\`, pausing the upstream readable until a \`drain\` event fires.

### Practical Checklist

- Use \`pipeline()\` with an \`AbortController\` signal tied to \`req.on('close')\` for cancellable HTTP streams.
- Avoid \`JSON.parse()\` on multi-megabyte request bodies—set explicit \`express.json({ limit: '1mb' })\` bounds.
- Measure memory RSS under load with realistic chunk sizes before tuning buffer thresholds.`;

export function createSeedData(): StoreSnapshot {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const users: StoredUser[] = [
    {
      id: AUTHOR_MAYA_ID,
      name: 'Maya Chen',
      username: 'mayachen',
      email: 'maya@hashnode.dev',
      passwordHash: LOCKED_SEED_HASH,
      bio: 'Staff backend engineer writing about MongoDB internals, query planners, and resilient Node.js systems.',
      avatarUrl: '/avatars/maya.svg',
      socialLinks: {
        github: 'https://github.com/mayachen',
        twitter: 'https://x.com/mayachen_dev',
        linkedin: 'https://linkedin.com/in/mayachen',
      },
      createdAt: new Date(now - 45 * day).toISOString(),
      updatedAt: new Date(now - 10 * day).toISOString(),
    },
    {
      id: AUTHOR_ARJUN_ID,
      name: 'Arjun Patel',
      username: 'arjunpatel',
      email: 'arjun@hashnode.dev',
      passwordHash: LOCKED_SEED_HASH,
      bio: 'Frontend architect focused on React performance, design systems, and developer publishing tools.',
      avatarUrl: '/avatars/arjun.svg',
      socialLinks: {
        github: 'https://github.com/arjunpatel',
        twitter: 'https://x.com/arjun_builds',
        linkedin: 'https://linkedin.com/in/arjunpatel',
      },
      createdAt: new Date(now - 38 * day).toISOString(),
      updatedAt: new Date(now - 7 * day).toISOString(),
    },
    {
      id: AUTHOR_ELENA_ID,
      name: 'Elena Rostova',
      username: 'elenarostova',
      email: 'elena@hashnode.dev',
      passwordHash: LOCKED_SEED_HASH,
      bio: 'Application security engineer building API gateways, zero-trust auth flows, and clean Express services.',
      avatarUrl: '/avatars/elena.svg',
      socialLinks: {
        github: 'https://github.com/elenarostova',
        twitter: 'https://x.com/elena_sec',
        linkedin: 'https://linkedin.com/in/elenarostova',
      },
      createdAt: new Date(now - 30 * day).toISOString(),
      updatedAt: new Date(now - 4 * day).toISOString(),
    },
  ];

  const posts: StoredPost[] = [
    {
      id: '66f200000000000000000001',
      title: 'Designing MongoDB Compound & Text Indexes for Sub-10ms Developer Feeds',
      slug: 'designing-mongodb-compound-and-text-indexes-for-developer-feeds',
      content: POST_1_CONTENT,
      excerpt: generateExcerpt(POST_1_CONTENT),
      coverImage: '/covers/mongodb-indexing.svg',
      tags: ['mongodb', 'mongoose', 'backend', 'performance'],
      status: 'published',
      authorId: AUTHOR_MAYA_ID,
      readingTime: calculateReadingTime(POST_1_CONTENT),
      createdAt: new Date(now - 1 * day).toISOString(),
      updatedAt: new Date(now - 1 * day).toISOString(),
    },
    {
      id: '66f200000000000000000002',
      title: 'Predictable React Authentication with Axios Interceptors and Context API',
      slug: 'predictable-react-authentication-with-axios-interceptors-and-context',
      content: POST_2_CONTENT,
      excerpt: generateExcerpt(POST_2_CONTENT),
      coverImage: '/covers/react-rendering.svg',
      tags: ['react', 'axios', 'typescript', 'architecture'],
      status: 'published',
      authorId: AUTHOR_ARJUN_ID,
      readingTime: calculateReadingTime(POST_2_CONTENT),
      createdAt: new Date(now - 3 * day).toISOString(),
      updatedAt: new Date(now - 2 * day).toISOString(),
    },
    {
      id: '66f200000000000000000003',
      title: 'Server-Side Ownership Checks and Hardened JWT Middleware in Express',
      slug: 'server-side-ownership-checks-and-hardened-jwt-middleware-in-express',
      content: POST_3_CONTENT,
      excerpt: generateExcerpt(POST_3_CONTENT),
      coverImage: '/covers/jwt-auth.svg',
      tags: ['express', 'security', 'nodejs', 'jwt'],
      status: 'published',
      authorId: AUTHOR_ELENA_ID,
      readingTime: calculateReadingTime(POST_3_CONTENT),
      createdAt: new Date(now - 5 * day).toISOString(),
      updatedAt: new Date(now - 5 * day).toISOString(),
    },
    {
      id: '66f200000000000000000004',
      title: 'Crafting a Split-Pane Markdown Editor with Safe Syntax Highlighting',
      slug: 'crafting-a-split-pane-markdown-editor-with-safe-syntax-highlighting',
      content: POST_4_CONTENT,
      excerpt: generateExcerpt(POST_4_CONTENT),
      coverImage: '/covers/markdown-ast.svg',
      tags: ['react', 'markdown', 'frontend', 'ux'],
      status: 'published',
      authorId: AUTHOR_ARJUN_ID,
      readingTime: calculateReadingTime(POST_4_CONTENT),
      createdAt: new Date(now - 8 * day).toISOString(),
      updatedAt: new Date(now - 7 * day).toISOString(),
    },
    {
      id: '66f200000000000000000005',
      title: 'Backpressure and Stream Pipelines in Production Node.js Services',
      slug: 'backpressure-and-stream-pipelines-in-production-nodejs-services',
      content: POST_5_CONTENT,
      excerpt: generateExcerpt(POST_5_CONTENT),
      coverImage: '/covers/node-streams.svg',
      tags: ['nodejs', 'backend', 'performance', 'javascript'],
      status: 'published',
      authorId: AUTHOR_MAYA_ID,
      readingTime: calculateReadingTime(POST_5_CONTENT),
      createdAt: new Date(now - 11 * day).toISOString(),
      updatedAt: new Date(now - 11 * day).toISOString(),
    },
    {
      id: '66f200000000000000000006',
      title: 'Unpublished Draft: Notes on Distributed Rate Limiting',
      slug: 'unpublished-draft-notes-on-distributed-rate-limiting',
      content: '## Work in Progress\n\nThis draft must never appear in the public feed, tag pages, or public profile responses.',
      excerpt: 'Work in progress draft verifying strict visibility boundaries.',
      coverImage: '',
      tags: ['security', 'nodejs'],
      status: 'draft',
      authorId: AUTHOR_ELENA_ID,
      readingTime: 1,
      createdAt: new Date(now - 2 * day).toISOString(),
      updatedAt: new Date(now - 2 * day).toISOString(),
    },
  ];

  return { users, posts };
}

import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApiRouter } from './app';
import { LocalDocumentStore, setLocalStoreForTesting } from './data/localStore';

interface JsonResponse {
  status: number;
  body: Record<string, unknown>;
}

async function requestJson(
  baseUrl: string,
  path: string,
  options?: { method?: string; token?: string; body?: unknown }
): Promise<JsonResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (options?.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method: options?.method || 'GET',
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}

test('Full MERN REST API lifecycle: auth, draft isolation, CRUD, ownership checks, search, and profiles', async () => {
  const testStore = new LocalDocumentStore({ filePath: null, seed: true });
  setLocalStoreForTesting(testStore);

  const app = createApiRouter();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // 1. Public feed excludes seeded draft posts
    const initialFeed = await requestJson(baseUrl, '/api/posts');
    assert.equal(initialFeed.status, 200);
    const initialPosts = initialFeed.body.posts as Array<{ status: string; title: string }>;
    assert.equal(initialPosts.length, 5);
    assert.ok(initialPosts.every((p) => p.status === 'published'));

    // 2. Protected route rejects anonymous access
    const unauthMe = await requestJson(baseUrl, '/api/auth/me');
    assert.equal(unauthMe.status, 401);

    // 3. Register User A & verify bcrypt hash is stored and never returned
    const regA = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alice Nguyen',
        username: 'alicenguyen',
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      },
    });
    assert.equal(regA.status, 201);
    const tokenA = String(regA.body.token);
    const userA = regA.body.user as Record<string, unknown>;
    assert.equal(userA.username, 'alicenguyen');
    assert.equal('passwordHash' in userA, false);
    assert.equal('password' in userA, false);

    const storedAlice = testStore.findUserByEmail('alice@example.com');
    assert.ok(storedAlice && storedAlice.passwordHash.startsWith('$2'));

    // 4. Register User B
    const regB = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Bob Rivera',
        username: 'bobrivera',
        email: 'bob@example.com',
        password: 'AnotherPassword123!',
      },
    });
    assert.equal(regB.status, 201);
    const tokenB = String(regB.body.token);

    // 5. User A creates a draft post
    const draftRes = await requestJson(baseUrl, '/api/posts', {
      method: 'POST',
      token: tokenA,
      body: {
        title: 'Mastering GraphQL Federation',
        content: '## Intro\n\nBuilding federated GraphQL schemas in Node.js with clean subgraph boundaries.',
        tags: ['GraphQL', 'NodeJS'],
        status: 'draft',
      },
    });
    assert.equal(draftRes.status, 201);
    const draftPost = draftRes.body.post as { id: string; slug: string; status: string; tags: string[] };
    assert.equal(draftPost.status, 'draft');
    assert.deepEqual(draftPost.tags, ['graphql', 'nodejs']);

    // Draft must NOT appear in public feed or public user profile or to User B
    const feedWithDraft = await requestJson(baseUrl, '/api/posts?search=Federation');
    assert.equal((feedWithDraft.body.posts as unknown[]).length, 0);

    const draftByOther = await requestJson(baseUrl, `/api/posts/${draftPost.slug}`, { token: tokenB });
    assert.equal(draftByOther.status, 404);

    // Draft IS accessible to author via /api/posts/:slug and /api/posts/me/drafts
    const draftByAuthor = await requestJson(baseUrl, `/api/posts/${draftPost.slug}`, { token: tokenA });
    assert.equal(draftByAuthor.status, 200);

    const myDrafts = await requestJson(baseUrl, '/api/posts/me/drafts', { token: tokenA });
    assert.equal((myDrafts.body.posts as unknown[]).length, 1);

    // 6. Ownership check: User B cannot edit or delete User A's post
    const forbiddenEdit = await requestJson(baseUrl, `/api/posts/${draftPost.id}`, {
      method: 'PUT',
      token: tokenB,
      body: {
        title: 'Hijacked Title',
        content: 'Attempting unauthorized modification of another author post.',
        status: 'published',
      },
    });
    assert.equal(forbiddenEdit.status, 403);

    const forbiddenDelete = await requestJson(baseUrl, `/api/posts/${draftPost.id}`, {
      method: 'DELETE',
      token: tokenB,
    });
    assert.equal(forbiddenDelete.status, 403);

    // 7. User A publishes their draft -> now visible in feed & tag filter & search
    const publishRes = await requestJson(baseUrl, `/api/posts/${draftPost.id}`, {
      method: 'PUT',
      token: tokenA,
      body: {
        title: 'Mastering GraphQL Federation',
        content: '## Intro\n\nBuilding federated GraphQL schemas in Node.js with clean subgraph boundaries.',
        tags: ['graphql', 'nodejs'],
        status: 'published',
      },
    });
    assert.equal(publishRes.status, 200);

    const searchAfterPublish = await requestJson(baseUrl, '/api/posts?search=Federation&tag=graphql');
    assert.equal((searchAfterPublish.body.posts as unknown[]).length, 1);

    // 8. Slug collision handling on duplicate title
    const dupRes = await requestJson(baseUrl, '/api/posts', {
      method: 'POST',
      token: tokenB,
      body: {
        title: 'Mastering GraphQL Federation',
        content: 'Second article sharing the same title to verify collision-free unique slugs.',
        tags: ['graphql'],
        status: 'published',
      },
    });
    assert.equal(dupRes.status, 201);
    const dupPost = dupRes.body.post as { slug: string };
    assert.notEqual(dupPost.slug, draftPost.slug);
    assert.ok(dupPost.slug.startsWith('mastering-graphql-federation-'));

    // 9. Profile update & public profile check
    const profileUpdate = await requestJson(baseUrl, '/api/users/profile', {
      method: 'PUT',
      token: tokenA,
      body: {
        bio: 'Distributed systems architect.',
        socialLinks: { github: 'https://github.com/alicenguyen' },
      },
    });
    assert.equal(profileUpdate.status, 200);

    const publicProfile = await requestJson(baseUrl, '/api/users/alicenguyen');
    assert.equal(publicProfile.status, 200);
    const pubUser = publicProfile.body.user as Record<string, unknown>;
    assert.equal(pubUser.bio, 'Distributed systems architect.');
    assert.equal('email' in pubUser, false);
    assert.equal((publicProfile.body.posts as unknown[]).length, 1);

    // 10. Author deletes own post
    const delRes = await requestJson(baseUrl, `/api/posts/${draftPost.id}`, {
      method: 'DELETE',
      token: tokenA,
    });
    assert.equal(delRes.status, 200);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

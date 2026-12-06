import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateReadingTime,
  ensureUniqueSlug,
  generateBaseSlug,
  generateExcerpt,
  normalizeTags,
  sanitizeUrl,
  validatePostInput,
  validateProfileInput,
  validateRegistrationInput,
} from './postHelpers';

test('calculateReadingTime estimates 200 words per minute with 1 min minimum', () => {
  assert.equal(calculateReadingTime(''), 1);
  assert.equal(calculateReadingTime('Short post with ten words total in this sentence here.'), 1);
  const fourFiftyWords = Array.from({ length: 450 }, () => 'typescript').join(' ');
  assert.equal(calculateReadingTime(fourFiftyWords), 3);
});

test('generateBaseSlug and ensureUniqueSlug handle collisions cleanly', () => {
  assert.equal(generateBaseSlug('Building REST APIs with Express & MongoDB!'), 'building-rest-apis-with-express-mongodb');
  const existing = new Set(['react-hooks-guide']);
  const first = ensureUniqueSlug('React Hooks Guide', (s) => existing.has(s), () => 'a1b2c3');
  assert.equal(first, 'react-hooks-guide-a1b2c3');

  const unique = ensureUniqueSlug('Fresh Title', (s) => existing.has(s), () => 'zzz');
  assert.equal(unique, 'fresh-title');
});

test('generateExcerpt strips Markdown syntax and omits heading lines when prose exists', () => {
  const md = '# Heading Title\n\nThis is **bold** with a [link](https://example.com) and `inline code`.\n\n```js\nconst x = 1;\n```';
  const excerpt = generateExcerpt(md, 100);
  assert.ok(!excerpt.includes('```'));
  assert.ok(!excerpt.includes('**'));
  assert.ok(!excerpt.includes('Heading Title'));
  assert.equal(excerpt, 'This is bold with a link and inline code.');
});

test('normalizeTags lowercases, strips hashes, deduplicates, and caps at 6', () => {
  const tags = normalizeTags(['#React', 'react', 'MongoDB', '  Node.js ', 'a', 'b', 'c', 'd']);
  assert.deepEqual(tags, ['react', 'mongodb', 'node.js', 'a', 'b', 'c']);
});

test('sanitizeUrl blocks javascript: and data: schemes while allowing https and local covers', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeUrl('https://github.com/hashnode'), 'https://github.com/hashnode');
  assert.equal(sanitizeUrl('/covers/react-rendering.svg'), '/covers/react-rendering.svg');
});

test('validators reject NoSQL operator objects and malformed inputs', () => {
  const badReg = validateRegistrationInput({
    name: 'Dev',
    email: { $gt: '' },
    password: 'password123',
  });
  assert.equal(badReg.ok, false);

  const shortPass = validateRegistrationInput({
    name: 'Dev User',
    email: 'dev@example.com',
    password: 'short',
  });
  assert.equal(shortPass.ok, false);

  const badPost = validatePostInput({
    title: 'Valid Post Title',
    content: 'This is a valid technical article body with enough words.',
    coverImage: 'javascript:alert(1)',
    status: 'published',
  });
  assert.equal(badPost.ok, false);

  const badProfile = validateProfileInput({
    socialLinks: { github: 'javascript:void(0)' },
  });
  assert.equal(badProfile.ok, false);
});

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createSeedData, type StoreSnapshot, type StoredPost, type StoredUser } from './seedData';

const DEFAULT_STORE_PATH = path.resolve(process.cwd(), 'server', 'data', 'store.json');

export class LocalDocumentStore {
  private filePath: string | null;
  private data: StoreSnapshot;

  constructor(options?: { filePath?: string | null; seed?: boolean }) {
    this.filePath = options?.filePath === undefined ? DEFAULT_STORE_PATH : options.filePath;
    this.data = this.loadInitial(options?.seed ?? true);
  }

  private loadInitial(seed: boolean): StoreSnapshot {
    if (this.filePath && fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as StoreSnapshot;
        if (Array.isArray(parsed.users) && Array.isArray(parsed.posts)) {
          return parsed;
        }
      } catch {
        // Fall through to fresh seed if file is corrupted
      }
    }

    const fresh = seed ? createSeedData() : { users: [], posts: [] };
    this.persist(fresh);
    return fresh;
  }

  private persist(snapshot: StoreSnapshot = this.data): void {
    if (!this.filePath) {
      return;
    }
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(snapshot, null, 2), 'utf8');
    fs.renameSync(tempPath, this.filePath);
  }

  public newObjectId(): string {
    return crypto.randomBytes(12).toString('hex');
  }

  public getUsers(): StoredUser[] {
    return this.data.users;
  }

  public getPosts(): StoredPost[] {
    return this.data.posts;
  }

  public findUserById(id: string): StoredUser | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  public findUserByEmail(email: string): StoredUser | undefined {
    const target = email.toLowerCase();
    return this.data.users.find((u) => u.email.toLowerCase() === target);
  }

  public findUserByUsername(username: string): StoredUser | undefined {
    const target = username.toLowerCase().replace(/^@/, '');
    return this.data.users.find((u) => u.username.toLowerCase() === target);
  }

  public insertUser(user: StoredUser): StoredUser {
    this.data.users.push(user);
    this.persist();
    return user;
  }

  public updateUser(id: string, patch: Partial<StoredUser>): StoredUser | undefined {
    const index = this.data.users.findIndex((u) => u.id === id);
    if (index === -1) {
      return undefined;
    }
    const updated: StoredUser = {
      ...this.data.users[index],
      ...patch,
      socialLinks: patch.socialLinks
        ? { ...this.data.users[index].socialLinks, ...patch.socialLinks }
        : this.data.users[index].socialLinks,
      updatedAt: new Date().toISOString(),
    };
    this.data.users[index] = updated;
    this.persist();
    return updated;
  }

  public findPostById(id: string): StoredPost | undefined {
    return this.data.posts.find((p) => p.id === id);
  }

  public findPostBySlug(slug: string): StoredPost | undefined {
    const target = slug.toLowerCase();
    return this.data.posts.find((p) => p.slug.toLowerCase() === target);
  }

  public insertPost(post: StoredPost): StoredPost {
    this.data.posts.unshift(post);
    this.persist();
    return post;
  }

  public updatePost(id: string, patch: Partial<StoredPost>): StoredPost | undefined {
    const index = this.data.posts.findIndex((p) => p.id === id);
    if (index === -1) {
      return undefined;
    }
    const updated: StoredPost = {
      ...this.data.posts[index],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.data.posts[index] = updated;
    this.persist();
    return updated;
  }

  public deletePost(id: string): boolean {
    const before = this.data.posts.length;
    this.data.posts = this.data.posts.filter((p) => p.id !== id);
    if (this.data.posts.length !== before) {
      this.persist();
      return true;
    }
    return false;
  }

  public reset(snapshot?: StoreSnapshot): void {
    this.data = snapshot ?? createSeedData();
    this.persist();
  }
}

let activeStore = new LocalDocumentStore();

export function getLocalStore(): LocalDocumentStore {
  return activeStore;
}

export function setLocalStoreForTesting(store: LocalDocumentStore): void {
  activeStore = store;
}

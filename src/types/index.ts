export interface SocialLinks {
  github: string;
  twitter: string;
  linkedin: string;
}

export interface PublicUser {
  id: string;
  name: string;
  username: string;
  bio: string;
  avatarUrl: string;
  socialLinks: SocialLinks;
  createdAt: string;
}

export interface AuthUser extends PublicUser {
  email: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  coverImage: string;
  tags: string[];
  status: 'draft' | 'published';
  readingTime: number;
  createdAt: string;
  updatedAt: string;
  author: PublicUser;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedPostsResponse {
  posts: Post[];
  pagination: PaginationMeta;
}

export interface TagCount {
  name: string;
  slug: string;
  postCount: number;
}

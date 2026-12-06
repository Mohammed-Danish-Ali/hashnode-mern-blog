import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IPost extends Document {
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  coverImage: string;
  tags: string[];
  status: 'draft' | 'published';
  author: Types.ObjectId;
  readingTime: number;
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<IPost>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
    },
    excerpt: {
      type: String,
      maxlength: 250,
      default: '',
    },
    coverImage: {
      type: String,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    readingTime: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  { timestamps: true }
);

// Compound text index powering fast keyword searches across title, content, and tags
postSchema.index(
  { title: 'text', content: 'text', tags: 'text' },
  { weights: { title: 10, tags: 5, content: 2 }, name: 'post_text_search_idx' }
);

// Compound index for fast newest-first public feed and tag filtering
postSchema.index({ status: 1, createdAt: -1 });
postSchema.index({ status: 1, tags: 1, createdAt: -1 });

export const PostModel = mongoose.models.Post || mongoose.model<IPost>('Post', postSchema);

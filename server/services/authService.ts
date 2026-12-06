import bcrypt from 'bcryptjs';
import { isMongoConnected } from '../config/db';
import { getLocalStore } from '../data/localStore';
import type { StoredUser } from '../data/seedData';
import { AppError } from '../middleware/errorMiddleware';
import { UserModel, type IUser } from '../models/User';
import { generateToken } from '../utils/generateToken';
import { ensureUniqueSlug, type SocialLinks, validateLoginInput, validateRegistrationInput } from '../utils/postHelpers';

export interface PublicUserDTO {
  id: string;
  name: string;
  username: string;
  bio: string;
  avatarUrl: string;
  socialLinks: SocialLinks;
  createdAt: string;
}

export interface AuthUserDTO extends PublicUserDTO {
  email: string;
}

export function serializePublicUser(user: StoredUser | IUser): PublicUserDTO {
  const id = 'id' in user && typeof user.id === 'string' ? user.id : String((user as IUser)._id);
  const createdAt =
    user.createdAt instanceof Date ? user.createdAt.toISOString() : String(user.createdAt);

  return {
    id,
    name: user.name,
    username: user.username,
    bio: user.bio || '',
    avatarUrl: user.avatarUrl || '',
    socialLinks: {
      github: user.socialLinks?.github || '',
      twitter: user.socialLinks?.twitter || '',
      linkedin: user.socialLinks?.linkedin || '',
    },
    createdAt,
  };
}

export function serializeAuthUser(user: StoredUser | IUser): AuthUserDTO {
  return {
    ...serializePublicUser(user),
    email: user.email,
  };
}

export async function registerUser(
  body: Record<string, unknown>
): Promise<{ user: AuthUserDTO; token: string }> {
  const validation = validateRegistrationInput(body);
  if (!validation.ok || !validation.data) {
    throw new AppError(validation.error || 'Invalid registration data.', 400);
  }

  const { name, email, password } = validation.data;
  let { username } = validation.data;

  const passwordHash = await bcrypt.hash(password, 10);

  if (isMongoConnected()) {
    const existingEmail = await UserModel.findOne({ email }).lean();
    if (existingEmail) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const existingUsername = await UserModel.findOne({ username }).lean();
    if (existingUsername) {
      if (body.username) {
        throw new AppError('That username is already taken.', 409);
      }
      const existingNames = new Set(
        (await UserModel.find({ username: new RegExp(`^${username}`) }).select('username').lean()).map(
          (u) => String(u.username)
        )
      );
      username = ensureUniqueSlug(username, (cand) => existingNames.has(cand));
    }

    const created = await UserModel.create({
      name,
      username,
      email,
      passwordHash,
      bio: '',
      avatarUrl: '',
      socialLinks: { github: '', twitter: '', linkedin: '' },
    });

    const userDto = serializeAuthUser(created);
    const token = generateToken({ id: userDto.id, username: userDto.username, email: userDto.email });
    return { user: userDto, token };
  }

  const store = getLocalStore();
  if (store.findUserByEmail(email)) {
    throw new AppError('An account with this email already exists.', 409);
  }

  if (store.findUserByUsername(username)) {
    if (body.username) {
      throw new AppError('That username is already taken.', 409);
    }
    username = ensureUniqueSlug(username, (cand) => Boolean(store.findUserByUsername(cand)));
  }

  const now = new Date().toISOString();
  const created: StoredUser = {
    id: store.newObjectId(),
    name,
    username,
    email,
    passwordHash,
    bio: '',
    avatarUrl: '',
    socialLinks: { github: '', twitter: '', linkedin: '' },
    createdAt: now,
    updatedAt: now,
  };

  store.insertUser(created);
  const userDto = serializeAuthUser(created);
  const token = generateToken({ id: userDto.id, username: userDto.username, email: userDto.email });
  return { user: userDto, token };
}

export async function loginUser(
  body: Record<string, unknown>
): Promise<{ user: AuthUserDTO; token: string }> {
  const validation = validateLoginInput(body);
  if (!validation.ok || !validation.data) {
    throw new AppError(validation.error || 'Invalid login credentials.', 400);
  }

  const { email, password } = validation.data;

  if (isMongoConnected()) {
    const user = await UserModel.findOne({ email });
    if (!user || !user.passwordHash.startsWith('$2')) {
      throw new AppError('Invalid email or password.', 401);
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password.', 401);
    }
    const userDto = serializeAuthUser(user);
    const token = generateToken({ id: userDto.id, username: userDto.username, email: userDto.email });
    return { user: userDto, token };
  }

  const store = getLocalStore();
  const user = store.findUserByEmail(email);
  if (!user || !user.passwordHash.startsWith('$2')) {
    throw new AppError('Invalid email or password.', 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userDto = serializeAuthUser(user);
  const token = generateToken({ id: userDto.id, username: userDto.username, email: userDto.email });
  return { user: userDto, token };
}

export async function getCurrentUserById(userId: string): Promise<AuthUserDTO> {
  if (isMongoConnected()) {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new AppError('User account not found.', 401);
    }
    return serializeAuthUser(user);
  }

  const store = getLocalStore();
  const user = store.findUserById(userId);
  if (!user) {
    throw new AppError('User account not found.', 401);
  }
  return serializeAuthUser(user);
}

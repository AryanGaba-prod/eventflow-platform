import slugify from 'slugify';
import crypto from 'crypto';
import Event from '../models/Event.js';

export const generateUniqueSlug = async (title) => {
  const base = slugify(title, { lower: true, strict: true, trim: true }) || 'event';
  let slug = base;
  let exists = await Event.exists({ slug });

  while (exists) {
    const suffix = crypto.randomBytes(2).toString('hex');
    slug = `${base}-${suffix}`;
    exists = await Event.exists({ slug });
  }

  return slug;
};
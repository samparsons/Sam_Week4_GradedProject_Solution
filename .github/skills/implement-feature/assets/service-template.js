import ResourceName from '../models/ResourceName.js';
import { createAppError } from '../utils/createAppError.js';

export const getAllResourceNamesService = async () => {
  const items = await ResourceName.find().populate('author', 'name');
  return items;
};

export const getResourceNameByIdService = async (id) => {
  const item = await ResourceName.findById(id).populate('author', 'name');
  if (!item) throw createAppError('ResourceName not found', 404);
  return item;
};

export const createResourceNameService = async (fields, authorId) => {
  const item = await ResourceName.create({ ...fields, author: authorId });
  return item.populate('author', 'name');
};

export const updateResourceNameService = async (id, updates, loggedInUser) => {
  const item = await ResourceName.findById(id);
  if (!item) throw createAppError('ResourceName not found', 404);
  if (String(item.author) !== String(loggedInUser.id) && !loggedInUser.isAdmin) {
    throw createAppError('Not authorized', 403);
  }
  Object.assign(item, updates);
  await item.save();
  return item;
};

export const deleteResourceNameService = async (id, loggedInUser) => {
  const item = await ResourceName.findById(id);
  if (!item) throw createAppError('ResourceName not found', 404);
  if (String(item.author) !== String(loggedInUser.id) && !loggedInUser.isAdmin) {
    throw createAppError('Not authorized', 403);
  }
  await item.deleteOne();
};

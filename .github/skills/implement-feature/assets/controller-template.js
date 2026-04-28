import {
  getAllResourceNamesService,
  getResourceNameByIdService,
  createResourceNameService,
  updateResourceNameService,
  deleteResourceNameService,
} from '../services/resourceNameService.js';

export const getAllResourceNames = async (req, res) => {
  const data = await getAllResourceNamesService();
  res.status(200).json({ success: true, message: 'ResourceNames retrieved', data });
};

export const getResourceNameById = async (req, res) => {
  const data = await getResourceNameByIdService(req.params.id);
  res.status(200).json({ success: true, message: 'ResourceName retrieved', data });
};

export const createResourceName = async (req, res) => {
  const data = await createResourceNameService(req.body, req.user.id);
  res.status(201).json({ success: true, message: 'ResourceName created', data });
};

export const updateResourceName = async (req, res) => {
  const data = await updateResourceNameService(req.params.id, req.body, req.user);
  res.status(200).json({ success: true, message: 'ResourceName updated', data });
};

export const deleteResourceName = async (req, res) => {
  await deleteResourceNameService(req.params.id, req.user);
  res.status(200).json({ success: true, message: 'ResourceName deleted' });
};

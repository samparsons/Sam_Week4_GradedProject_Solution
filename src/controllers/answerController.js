import {
  getAnswersByQuestionIdService,
  createAnswerService,
  updateAnswerService,
  deleteAnswerService,
  upvoteAnswerService,
  downvoteAnswerService,
} from '../services/answerService.js';

export const getAnswersByQuestionId = async (req, res) => {
  const answers = await getAnswersByQuestionIdService(req.params.questionId);
  res.status(200).json({ success: true, message: 'Answers fetched successfully', data: answers });
};

export const createAnswer = async (req, res) => {
  const { answerText } = req.body;
  const answer = await createAnswerService(req.params.questionId, answerText, req.user.id);
  res.status(201).json({ success: true, message: 'Answer created successfully', data: answer });
};

export const updateAnswer = async (req, res) => {
  const { answerText } = req.body;
  const answer = await updateAnswerService(req.params.answerId, answerText, req.user);
  res.status(200).json({ success: true, message: 'Answer updated successfully', data: answer });
};

export const deleteAnswer = async (req, res) => {
  await deleteAnswerService(req.params.answerId, req.user);
  res.status(200).json({ success: true, message: 'Answer deleted successfully' });
};

export const upvoteAnswer = async (req, res) => {
  const answer = await upvoteAnswerService(req.params.answerId, req.user.id);
  res.status(200).json({ success: true, message: 'Answer upvoted successfully', data: answer });
};

export const downvoteAnswer = async (req, res) => {
  const answer = await downvoteAnswerService(req.params.answerId, req.user.id);
  res.status(200).json({ success: true, message: 'Answer downvoted successfully', data: answer });
};
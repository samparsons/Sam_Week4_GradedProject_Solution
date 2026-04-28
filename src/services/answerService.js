import Answer from '../models/Answer.js';
import Question from '../models/Question.js';
import { handleVote } from './voteService.js';
import { createAppError } from '../utils/createAppError.js';

export const getAnswersByQuestionIdService = async (questionId) => {
  const question = await Question.findById(questionId);
  if (!question) throw createAppError('Question not found', 404);

  const answers = await Answer.find({ questionId }).populate('author', 'name');
  if (!answers || answers.length === 0) throw createAppError('No answers found for this question', 404);
  return answers;
};

export const createAnswerService = async (questionId, answerText, authorId) => {
  const question = await Question.findById(questionId);
  if (!question) throw createAppError('Question not found', 404);

  const answer = await Answer.create({ questionId, answerText, author: authorId });
  return answer.populate('author', 'name');
};

export const updateAnswerService = async (answerId, answerText, loggedInUser) => {
  const answer = await Answer.findById(answerId);
  if (!answer) throw createAppError('Answer not found', 404);

  if (String(answer.author) !== String(loggedInUser.id) && !loggedInUser.isAdmin) {
    throw createAppError('Not authorized', 403);
  }

  answer.answerText = answerText;
  await answer.save();
  return answer.populate('author', 'name');
};

export const deleteAnswerService = async (answerId, loggedInUser) => {
  const answer = await Answer.findById(answerId);
  if (!answer) throw createAppError('Answer not found', 404);

  if (String(answer.author) !== String(loggedInUser.id) && !loggedInUser.isAdmin) {
    throw createAppError('Not authorized', 403);
  }

  await answer.deleteOne();
};

export const upvoteAnswerService = async (answerId, userId) => {
  const result = await handleVote(Answer, answerId, userId, 'upvote');
  if (!result) throw createAppError('Vote failed', 400);
  return result;
};

export const downvoteAnswerService = async (answerId, userId) => {
  const result = await handleVote(Answer, answerId, userId, 'downvote');
  if (!result) throw createAppError('Vote failed', 400);
  return result;
};
import Question from '../models/Question.js';
import Answer from '../models/Answer.js';
import Tag from '../models/Tag.js';
import { handleVote } from './voteService.js';
import { createAppError } from '../utils/createAppError.js';

const resolveTagIds = async (tagsString) => {
  const tagNames = tagsString.split(',').map((t) => t.trim()).filter(Boolean);
  const tagDocs = await Promise.all(
    tagNames.map((name) =>
      Tag.findOneAndUpdate({ name }, { name }, { upsert: true, new: true })
    )
  );
  return tagDocs.map((t) => t._id);
};

export const getAllQuestionsService = async () => {
  const questions = await Question.find()
    .populate('author', 'name')
    .populate('tags')
    .sort({ createdAt: -1 });

  if (!questions || questions.length === 0) throw createAppError('No questions found', 404);

  const questionsWithCount = await Promise.all(
    questions.map(async (q) => {
      const answerCount = await Answer.countDocuments({ questionId: q._id });
      return { ...q.toObject(), answerCount };
    })
  );

  return questionsWithCount;
};

export const getQuestionByIdService = async (id) => {
  const question = await Question.findById(id)
    .populate('author', 'name')
    .populate('tags');

  if (!question) throw createAppError('Question not found', 404);

  question.views += 1;
  await question.save();

  const answers = await Answer.find({ questionId: question._id }).populate('author', 'name');
  return { ...question.toObject(), answers };
};

export const createQuestionService = async (title, description, tags, authorId) => {
  const tagIds = await resolveTagIds(tags);
  const question = await Question.create({ title, description, tags: tagIds, author: authorId });
  return question.populate(['author', 'tags']);
};

export const updateQuestionService = async (id, title, description, tags, loggedInUser) => {
  const question = await Question.findById(id);
  if (!question) throw createAppError('Question not found', 404);

  if (String(question.author) !== String(loggedInUser.id) && !loggedInUser.isAdmin) {
    throw createAppError('Not authorized', 403);
  }

  if (title) question.title = title;
  if (description) question.description = description;
  if (tags) question.tags = await resolveTagIds(tags);

  await question.save();
  return question.populate(['author', 'tags']);
};

export const deleteQuestionService = async (id, loggedInUser) => {
  const question = await Question.findById(id);
  if (!question) throw createAppError('Question not found', 404);

  if (String(question.author) !== String(loggedInUser.id) && !loggedInUser.isAdmin) {
    throw createAppError('Not authorized', 403);
  }

  await Answer.deleteMany({ questionId: id });
  await question.deleteOne();
};

export const upvoteQuestionService = async (questionId, userId) => {
  const result = await handleVote(Question, questionId, userId, 'upvote');
  if (!result) throw createAppError('Vote failed', 400);
  return result;
};

export const downvoteQuestionService = async (questionId, userId) => {
  const result = await handleVote(Question, questionId, userId, 'downvote');
  if (!result) throw createAppError('Vote failed', 400);
  return result;
};
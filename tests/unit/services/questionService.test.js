import { describe, it, expect, vi, beforeEach } from 'vitest';

// All vi.mock calls must appear before any imports of the modules under test.
vi.mock('../../../src/models/Question.js', () => ({
  default: {
    find: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    countDocuments: vi.fn(),
  },
}));

vi.mock('../../../src/models/Answer.js', () => ({
  default: {
    find: vi.fn(),
    countDocuments: vi.fn(),
    deleteMany: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock('../../../src/models/Tag.js', () => ({
  default: {
    findOneAndUpdate: vi.fn(),
  },
}));

vi.mock('../../../src/services/voteService.js', () => ({
  handleVote: vi.fn(),
}));

import Question from '../../../src/models/Question.js';
import Answer from '../../../src/models/Answer.js';
import Tag from '../../../src/models/Tag.js';
import { handleVote } from '../../../src/services/voteService.js';
import {
  getAllQuestionsService,
  getQuestionByIdService,
  createQuestionService,
  updateQuestionService,
  deleteQuestionService,
  upvoteQuestionService,
  downvoteQuestionService,
} from '../../../src/services/questionService.js';

beforeEach(() => {
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// getAllQuestionsService
// ---------------------------------------------------------------------------
describe('getAllQuestionsService', () => {
  it('should return questions with answerCount when questions exist', async () => {
    const mockQuestions = [
      { _id: 'q1', title: 'Test Q1', toObject: () => ({ _id: 'q1', title: 'Test Q1' }) },
      { _id: 'q2', title: 'Test Q2', toObject: () => ({ _id: 'q2', title: 'Test Q2' }) },
    ];

    Question.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockResolvedValue(mockQuestions),
    });
    Answer.countDocuments.mockResolvedValue(3);

    const result = await getAllQuestionsService();

    expect(result).toHaveLength(2);
    expect(result[0].answerCount).toBe(3);
    expect(result[1].answerCount).toBe(3);
    expect(Answer.countDocuments).toHaveBeenCalledTimes(2);
  });

  it('should throw 404 if the questions array is empty', async () => {
    Question.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockResolvedValue([]),
    });

    await expect(getAllQuestionsService()).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should throw 404 if find resolves to null', async () => {
    Question.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockResolvedValue(null),
    });

    await expect(getAllQuestionsService()).rejects.toMatchObject({ statusCode: 404 });
  });
});

// ---------------------------------------------------------------------------
// getQuestionByIdService
// ---------------------------------------------------------------------------
describe('getQuestionByIdService', () => {
  it('should return the question merged with answers and increment views', async () => {
    const mockQuestion = {
      _id: 'q1',
      title: 'Test Question',
      views: 0,
      save: vi.fn().mockResolvedValue(true),
      toObject: () => ({ _id: 'q1', title: 'Test Question', views: 1 }),
    };
    const mockAnswers = [{ _id: 'a1', answerText: 'Some answer' }];

    Question.findById.mockReturnValue({
      populate: vi.fn().mockReturnValueOnce({
        populate: vi.fn().mockResolvedValue(mockQuestion),
      }),
    });
    Answer.find.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockAnswers),
    });

    const result = await getQuestionByIdService('q1');

    expect(mockQuestion.save).toHaveBeenCalledOnce();
    expect(result._id).toBe('q1');
    expect(result.answers).toEqual(mockAnswers);
  });

  it('should throw 404 if the question is not found', async () => {
    Question.findById.mockReturnValue({
      populate: vi.fn().mockReturnValueOnce({
        populate: vi.fn().mockResolvedValue(null),
      }),
    });

    await expect(getQuestionByIdService('nonexistent')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should include an answers property even when no answers exist', async () => {
    const mockQuestion = {
      _id: 'q2',
      title: 'Another Q',
      views: 2,
      save: vi.fn().mockResolvedValue(true),
      toObject: () => ({ _id: 'q2', title: 'Another Q', views: 3 }),
    };

    Question.findById.mockReturnValue({
      populate: vi.fn().mockReturnValueOnce({
        populate: vi.fn().mockResolvedValue(mockQuestion),
      }),
    });
    Answer.find.mockReturnValue({
      populate: vi.fn().mockResolvedValue([]),
    });

    const result = await getQuestionByIdService('q2');

    expect(result).toHaveProperty('answers');
    expect(result.answers).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// createQuestionService
// ---------------------------------------------------------------------------
describe('createQuestionService', () => {
  it('should resolve tags, create the question, and return it populated', async () => {
    Tag.findOneAndUpdate.mockResolvedValue({ _id: 'tagId1', name: 'javascript' });
    const mockCreated = {
      _id: 'newQId',
      title: 'New Question',
      populate: vi.fn().mockResolvedValue({
        _id: 'newQId',
        title: 'New Question',
        author: { name: 'Test Author' },
      }),
    };
    Question.create.mockResolvedValue(mockCreated);

    const result = await createQuestionService(
      'New Question',
      'Some description',
      'javascript',
      'authorId'
    );

    expect(Tag.findOneAndUpdate).toHaveBeenCalledWith(
      { name: 'javascript' },
      { name: 'javascript' },
      { upsert: true, new: true }
    );
    expect(Question.create).toHaveBeenCalledWith({
      title: 'New Question',
      description: 'Some description',
      tags: ['tagId1'],
      author: 'authorId',
    });
    expect(result.title).toBe('New Question');
  });

  it('should resolve multiple comma-separated tags to their ids', async () => {
    Tag.findOneAndUpdate
      .mockResolvedValueOnce({ _id: 'tagId1', name: 'javascript' })
      .mockResolvedValueOnce({ _id: 'tagId2', name: 'nodejs' });

    const mockCreated = {
      _id: 'newQId',
      populate: vi.fn().mockResolvedValue({ _id: 'newQId', title: 'Test' }),
    };
    Question.create.mockResolvedValue(mockCreated);

    await createQuestionService('Test', 'Description', 'javascript,nodejs', 'authorId');

    expect(Tag.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(Question.create).toHaveBeenCalledWith(
      expect.objectContaining({ tags: ['tagId1', 'tagId2'] })
    );
  });

  it('should propagate errors thrown by Question.create', async () => {
    Tag.findOneAndUpdate.mockResolvedValue({ _id: 'tagId1', name: 'test' });
    Question.create.mockRejectedValue(new Error('Validation failed'));

    await expect(
      createQuestionService('Title', 'Description', 'test', 'authorId')
    ).rejects.toThrow('Validation failed');
  });
});

// ---------------------------------------------------------------------------
// updateQuestionService
// ---------------------------------------------------------------------------
describe('updateQuestionService', () => {
  const ownerId = 'user123';
  const loggedInOwner = { id: ownerId, isAdmin: false };
  const loggedInOther = { id: 'otherUser456', isAdmin: false };
  const loggedInAdmin = { id: 'adminId', isAdmin: true };

  it('should update and return the question for the owner', async () => {
    const mockQuestion = {
      _id: 'q1',
      title: 'Old Title',
      description: 'Old desc',
      author: ownerId,
      save: vi.fn().mockResolvedValue(true),
      populate: vi.fn().mockResolvedValue({ _id: 'q1', title: 'New Title' }),
    };
    Question.findById.mockResolvedValue(mockQuestion);

    const result = await updateQuestionService(
      'q1',
      'New Title',
      undefined,
      undefined,
      loggedInOwner
    );

    expect(mockQuestion.save).toHaveBeenCalledOnce();
    expect(mockQuestion.title).toBe('New Title');
    expect(result.title).toBe('New Title');
  });

  it('should throw 404 if the question does not exist', async () => {
    Question.findById.mockResolvedValue(null);

    await expect(
      updateQuestionService('nonexistent', 'Title', undefined, undefined, loggedInOwner)
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should throw 403 if the user is not the owner and not an admin', async () => {
    const mockQuestion = {
      _id: 'q1',
      title: 'Question',
      author: ownerId,
      save: vi.fn(),
      populate: vi.fn(),
    };
    Question.findById.mockResolvedValue(mockQuestion);

    await expect(
      updateQuestionService('q1', 'New Title', undefined, undefined, loggedInOther)
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('should allow an admin to update any question', async () => {
    const mockQuestion = {
      _id: 'q1',
      title: 'Old Title',
      author: ownerId,
      save: vi.fn().mockResolvedValue(true),
      populate: vi.fn().mockResolvedValue({ _id: 'q1', title: 'Admin Updated' }),
    };
    Question.findById.mockResolvedValue(mockQuestion);

    const result = await updateQuestionService(
      'q1',
      'Admin Updated',
      undefined,
      undefined,
      loggedInAdmin
    );

    expect(mockQuestion.save).toHaveBeenCalledOnce();
    expect(result.title).toBe('Admin Updated');
  });
});

// ---------------------------------------------------------------------------
// deleteQuestionService
// ---------------------------------------------------------------------------
describe('deleteQuestionService', () => {
  const ownerId = 'user123';
  const loggedInOwner = { id: ownerId, isAdmin: false };
  const loggedInOther = { id: 'otherUser456', isAdmin: false };
  const loggedInAdmin = { id: 'adminId', isAdmin: true };

  it('should delete the question and all its answers for the owner', async () => {
    const mockQuestion = {
      _id: 'q1',
      author: ownerId,
      deleteOne: vi.fn().mockResolvedValue(true),
    };
    Question.findById.mockResolvedValue(mockQuestion);
    Answer.deleteMany.mockResolvedValue({ deletedCount: 2 });

    await deleteQuestionService('q1', loggedInOwner);

    expect(Answer.deleteMany).toHaveBeenCalledWith({ questionId: 'q1' });
    expect(mockQuestion.deleteOne).toHaveBeenCalledOnce();
  });

  it('should throw 404 if the question does not exist', async () => {
    Question.findById.mockResolvedValue(null);

    await expect(
      deleteQuestionService('nonexistent', loggedInOwner)
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should throw 403 if the user is not the owner and not an admin', async () => {
    const mockQuestion = {
      _id: 'q1',
      author: ownerId,
      deleteOne: vi.fn(),
    };
    Question.findById.mockResolvedValue(mockQuestion);

    await expect(
      deleteQuestionService('q1', loggedInOther)
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('should allow an admin to delete any question', async () => {
    const mockQuestion = {
      _id: 'q1',
      author: ownerId,
      deleteOne: vi.fn().mockResolvedValue(true),
    };
    Question.findById.mockResolvedValue(mockQuestion);
    Answer.deleteMany.mockResolvedValue({ deletedCount: 0 });

    await deleteQuestionService('q1', loggedInAdmin);

    expect(mockQuestion.deleteOne).toHaveBeenCalledOnce();
    expect(Answer.deleteMany).toHaveBeenCalledWith({ questionId: 'q1' });
  });
});

// ---------------------------------------------------------------------------
// upvoteQuestionService
// ---------------------------------------------------------------------------
describe('upvoteQuestionService', () => {
  it('should call handleVote with "upvote" and return the result', async () => {
    const mockResult = { _id: 'q1', upvotes: ['userId'], voteCount: 1 };
    handleVote.mockResolvedValue(mockResult);

    const result = await upvoteQuestionService('q1', 'userId');

    expect(handleVote).toHaveBeenCalledWith(Question, 'q1', 'userId', 'upvote');
    expect(result).toEqual(mockResult);
  });

  it('should throw 400 if handleVote returns a falsy value', async () => {
    handleVote.mockResolvedValue(null);

    await expect(upvoteQuestionService('q1', 'userId')).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('should propagate errors thrown by handleVote', async () => {
    handleVote.mockRejectedValue(new Error('Document not found'));

    await expect(upvoteQuestionService('q1', 'userId')).rejects.toThrow('Document not found');
  });
});

// ---------------------------------------------------------------------------
// downvoteQuestionService
// ---------------------------------------------------------------------------
describe('downvoteQuestionService', () => {
  it('should call handleVote with "downvote" and return the result', async () => {
    const mockResult = { _id: 'q1', downvotes: ['userId'], voteCount: -1 };
    handleVote.mockResolvedValue(mockResult);

    const result = await downvoteQuestionService('q1', 'userId');

    expect(handleVote).toHaveBeenCalledWith(Question, 'q1', 'userId', 'downvote');
    expect(result).toEqual(mockResult);
  });

  it('should throw 400 if handleVote returns a falsy value', async () => {
    handleVote.mockResolvedValue(null);

    await expect(downvoteQuestionService('q1', 'userId')).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('should propagate errors thrown by handleVote', async () => {
    handleVote.mockRejectedValue(new Error('Document not found'));

    await expect(downvoteQuestionService('q1', 'userId')).rejects.toThrow('Document not found');
  });
});

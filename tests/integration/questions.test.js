import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';

let token;
let token2;
let questionId;

beforeAll(async () => {
  // Register and login user 1 (question owner)
  await request(app).post('/api/auth/register').send({
    name: 'Question Tester',
    email: 'qtester@example.com',
    password: 'password123',
  });

  const login1 = await request(app).post('/api/auth/login').send({
    email: 'qtester@example.com',
    password: 'password123',
  });
  token = login1.body.data.token;

  // Register and login user 2 (for 403 ownership tests)
  await request(app).post('/api/auth/register').send({
    name: 'Other Tester',
    email: 'othertester@example.com',
    password: 'password123',
  });

  const login2 = await request(app).post('/api/auth/login').send({
    email: 'othertester@example.com',
    password: 'password123',
  });
  token2 = login2.body.data.token;

  // Create the primary test question
  const qRes = await request(app)
    .post('/api/questions')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'How does JavaScript closures work?',
      description: 'I want to understand closures in JavaScript in depth.',
      tags: 'javascript,closures',
    });

  questionId = qRes.body.data._id;
}, 60000);

// ---------------------------------------------------------------------------
// GET /api/questions
// ---------------------------------------------------------------------------
describe('GET /api/questions', () => {
  it('should return 200 and an array of questions', async () => {
    const res = await request(app).get('/api/questions');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBeDefined();
    expect(Array.isArray(res.body.data)).toBe(true);
  }, 60000);

  it('should include answerCount on each question', async () => {
    const res = await request(app).get('/api/questions');
    expect(res.status).toBe(200);
    expect(res.body.data[0]).toHaveProperty('answerCount');
  }, 60000);

  it('should return questions with a populated author name', async () => {
    const res = await request(app).get('/api/questions');
    expect(res.status).toBe(200);
    expect(res.body.data[0].author).toHaveProperty('name');
  }, 60000);
});

// ---------------------------------------------------------------------------
// GET /api/questions/:id
// ---------------------------------------------------------------------------
describe('GET /api/questions/:id', () => {
  it('should return 200 and the question for a valid id', async () => {
    const res = await request(app).get(`/api/questions/${questionId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBeDefined();
    expect(res.body.data._id).toBe(questionId);
  }, 60000);

  it('should include an answers array in the response', async () => {
    const res = await request(app).get(`/api/questions/${questionId}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('answers');
    expect(Array.isArray(res.body.data.answers)).toBe(true);
  }, 60000);

  it('should return 404 for a non-existent id', async () => {
    const res = await request(app).get('/api/questions/000000000000000000000000');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  }, 60000);
});

// ---------------------------------------------------------------------------
// POST /api/questions
// ---------------------------------------------------------------------------
describe('POST /api/questions', () => {
  it('should create a question and return 201', async () => {
    const res = await request(app)
      .post('/api/questions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'What is Node.js event loop?',
        description: 'Explain how the event loop works in Node.js.',
        tags: 'nodejs,eventloop',
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBeDefined();
    expect(res.body.data).toHaveProperty('_id');
    expect(res.body.data.title).toBe('What is Node.js event loop?');
  }, 60000);

  it('should return 401 if no token is provided', async () => {
    const res = await request(app).post('/api/questions').send({
      title: 'Unauthorized question',
      description: 'Should not be created.',
      tags: 'test',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should return an error when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/questions')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body.success).toBe(false);
  }, 60000);
});

// ---------------------------------------------------------------------------
// PUT /api/questions/:id
// ---------------------------------------------------------------------------
describe('PUT /api/questions/:id', () => {
  it('should update the question title and return 200', async () => {
    const res = await request(app)
      .put(`/api/questions/${questionId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated: How does JavaScript closures work?' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBeDefined();
    expect(res.body.data.title).toBe('Updated: How does JavaScript closures work?');
  }, 60000);

  it('should return 401 if no token is provided', async () => {
    const res = await request(app)
      .put(`/api/questions/${questionId}`)
      .send({ title: 'Should not update' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should return 403 if user is not the owner', async () => {
    const res = await request(app)
      .put(`/api/questions/${questionId}`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ title: 'Unauthorized update' });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should return 404 for a non-existent question id', async () => {
    const res = await request(app)
      .put('/api/questions/000000000000000000000000')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Non-existent' });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  }, 60000);
});

// ---------------------------------------------------------------------------
// DELETE /api/questions/:id
// ---------------------------------------------------------------------------
describe('DELETE /api/questions/:id', () => {
  let deleteQuestionId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/questions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Question to be deleted',
        description: 'This question exists only to be deleted.',
        tags: 'delete,test',
      });
    deleteQuestionId = res.body.data._id;
  }, 60000);

  it('should return 401 if no token is provided', async () => {
    const res = await request(app).delete(`/api/questions/${deleteQuestionId}`);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should return 403 if user is not the owner', async () => {
    const res = await request(app)
      .delete(`/api/questions/${deleteQuestionId}`)
      .set('Authorization', `Bearer ${token2}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should delete the question and return 200 with no data field', async () => {
    const res = await request(app)
      .delete(`/api/questions/${deleteQuestionId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBeDefined();
    expect(res.body.data).toBeUndefined();
  }, 60000);

  it('should return 404 for a non-existent question id', async () => {
    const res = await request(app)
      .delete('/api/questions/000000000000000000000000')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  }, 60000);
});

// ---------------------------------------------------------------------------
// POST /api/questions/:id/upvote
// ---------------------------------------------------------------------------
describe('POST /api/questions/:id/upvote', () => {
  it('should upvote a question and return 200', async () => {
    const res = await request(app)
      .post(`/api/questions/${questionId}/upvote`)
      .set('Authorization', `Bearer ${token2}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBeDefined();
    expect(res.body.data).toBeDefined();
  }, 60000);

  it('should return 401 if no token is provided', async () => {
    const res = await request(app).post(`/api/questions/${questionId}/upvote`);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should return an error for a non-existent question id', async () => {
    const res = await request(app)
      .post('/api/questions/000000000000000000000000/upvote')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body.success).toBe(false);
  }, 60000);
});

// ---------------------------------------------------------------------------
// POST /api/questions/:id/downvote
// ---------------------------------------------------------------------------
describe('POST /api/questions/:id/downvote', () => {
  it('should downvote a question and return 200', async () => {
    const res = await request(app)
      .post(`/api/questions/${questionId}/downvote`)
      .set('Authorization', `Bearer ${token2}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBeDefined();
    expect(res.body.data).toBeDefined();
  }, 60000);

  it('should return 401 if no token is provided', async () => {
    const res = await request(app).post(`/api/questions/${questionId}/downvote`);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should return an error for a non-existent question id', async () => {
    const res = await request(app)
      .post('/api/questions/000000000000000000000000/downvote')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body.success).toBe(false);
  }, 60000);
});

// ---------------------------------------------------------------------------
// GET /api/questions/:questionId/answers
// Note: This describe block intentionally runs before POST answers so that
// the "no answers yet" 404 case is exercised first.
// ---------------------------------------------------------------------------
describe('GET /api/questions/:questionId/answers', () => {
  it('should return 404 if no answers exist for the question', async () => {
    const res = await request(app).get(`/api/questions/${questionId}/answers`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should return 200 with answers after one is created', async () => {
    await request(app)
      .post(`/api/questions/${questionId}/answers`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answerText: 'Closures let inner functions access outer scope variables.' });

    const res = await request(app).get(`/api/questions/${questionId}/answers`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  }, 60000);

  it('should return 404 for a non-existent question id', async () => {
    const res = await request(app).get('/api/questions/000000000000000000000000/answers');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  }, 60000);
});

// ---------------------------------------------------------------------------
// POST /api/questions/:questionId/answers
// ---------------------------------------------------------------------------
describe('POST /api/questions/:questionId/answers', () => {
  it('should create an answer and return 201', async () => {
    const res = await request(app)
      .post(`/api/questions/${questionId}/answers`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answerText: 'Closures capture variables by reference in their enclosing scope.' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBeDefined();
    expect(res.body.data).toHaveProperty('_id');
    expect(res.body.data.answerText).toBe(
      'Closures capture variables by reference in their enclosing scope.'
    );
  }, 60000);

  it('should return 401 if no token is provided', async () => {
    const res = await request(app)
      .post(`/api/questions/${questionId}/answers`)
      .send({ answerText: 'Unauthorized answer.' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  }, 60000);

  it('should return 404 if the question does not exist', async () => {
    const res = await request(app)
      .post('/api/questions/000000000000000000000000/answers')
      .set('Authorization', `Bearer ${token}`)
      .send({ answerText: 'Answer for non-existent question.' });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  }, 60000);
});

---
description: >
  Use when implementing or reviewing the Question or Answer service, controller,
  or routes. Covers required function signatures, API contract, and wiring steps.
applyTo: "src/{services/questionService,services/answerService,controllers/questionController,controllers/answerController,routes/questions,routes/answers}.js"
---

# Implementing Questions & Answers

The services, controllers, and routes for questions and answers are **stubs** (`//Your Code Here`).
Follow the patterns established by the completed `auth` and `tags` features.
See [AGENTS.md](../../AGENTS.md) for the core architecture, error-handling, and response-shape conventions.

---

## Question Service (`src/services/questionService.js`)

Required exports and their behaviour:

| Export | Description |
|--------|-------------|
| `getAllQuestionsService()` | Return all questions populated with `author` (name only) and `tags`; attach `answerCount` per question via `Answer.countDocuments({ questionId: q._id })` |
| `getQuestionByIdService(id)` | Same population as above; throw 404 if not found; increment `views` field |
| `createQuestionService(title, description, tags, authorId)` | Resolve `tags` string → `_id` array (upsert); create and return question |
| `updateQuestionService(id, updates, loggedInUser)` | Ownership check → 403; apply updates; return updated document |
| `deleteQuestionService(id, loggedInUser)` | Ownership check → 403; `Answer.deleteMany({ questionId: id })`; delete question |
| `voteQuestionService(id, userId, voteType)` | Delegate to `voteService.handleVote(Question, id, userId, voteType)`; throw 400 if falsy |

**Tag resolution pattern** (reuse across create/update):
```js
const tagNames = tags.split(',').map(t => t.trim()).filter(Boolean);
const tagDocs = await Promise.all(
  tagNames.map(name =>
    Tag.findOneAndUpdate({ name }, { name }, { upsert: true, new: true })
  )
);
const tagIds = tagDocs.map(t => t._id);
```

---

## Answer Service (`src/services/answerService.js`)

| Export | Description |
|--------|-------------|
| `getAnswersByQuestionService(questionId)` | Return all answers for a question populated with `author` (name only); throw 404 if question doesn't exist |
| `createAnswerService(questionId, answerText, authorId)` | Verify question exists (404); create answer; return populated answer |
| `updateAnswerService(id, answerText, loggedInUser)` | Ownership check → 403; update `answerText`; return updated document |
| `deleteAnswerService(id, loggedInUser)` | Ownership check → 403; delete answer |
| `voteAnswerService(id, userId, voteType)` | Delegate to `voteService.handleVote(Answer, id, userId, voteType)`; throw 400 if falsy |

---

## Question Controller (`src/controllers/questionController.js`)

```
getAllQuestions    GET  /api/questions             public       → 200
getQuestionById   GET  /api/questions/:id          public       → 200
createQuestion    POST /api/questions              protected    → 201
updateQuestion    PUT  /api/questions/:id          protected    → 200
deleteQuestion    DELETE /api/questions/:id        protected    → 200  (no data field)
voteQuestion      POST /api/questions/:id/vote     protected    → 200
```

No try/catch. Pass `req.user` from `authenticate` middleware to service ownership checks.
`voteType` comes from `req.body.voteType`.

---

## Answer Controller (`src/controllers/answerController.js`)

```
getAnswersByQuestion  GET    /api/answers/question/:questionId  public    → 200
createAnswer          POST   /api/answers                       protected → 201
updateAnswer          PUT    /api/answers/:id                   protected → 200
deleteAnswer          DELETE /api/answers/:id                   protected → 200 (no data field)
voteAnswer            POST   /api/answers/:id/vote              protected → 200
```

---

## Wiring Routes

After creating the route files, register them in `src/routes/index.js`:
```js
import questionRouter from './questions.js';
import answerRouter from './answers.js';

router.use('/questions', questionRouter);
router.use('/answers', answerRouter);
```

Route files follow the same pattern as `src/routes/tags.js`:
```js
import { authenticate } from '../middleware/authHandler.js';
import { createQuestion, ... } from '../controllers/questionController.js';

router.get('/', getAllQuestions);
router.post('/', authenticate, createQuestion);
router.post('/:id/vote', authenticate, voteQuestion);
// etc.
```

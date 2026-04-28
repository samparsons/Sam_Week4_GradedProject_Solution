# DevAnswers Backend – Agent Instructions

## Project Overview

DevAnswers is a Q&A platform for developers. This is a Node.js/Express REST API backed by MongoDB (Mongoose). Authentication is JWT-based. The project uses a **service → controller → router** architecture.

## Tech Stack

- **Runtime**: Node.js (ESM – `"type": "module"` in package.json, use `import`/`export` everywhere)
- **Framework**: Express 5
- **ODM**: Mongoose 8
- **Auth**: JWT (`jsonwebtoken`) + `bcryptjs` for password hashing
- **Security**: `helmet`, `express-rate-limit`, `cors`
- **Testing**: Vitest + `supertest` + `mongodb-memory-server`

## Build & Test Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server with nodemon (port 3000)
npm start            # Start production server
npm run populate     # Seed database with sample data
npm test             # Run all tests (vitest run)
npm run lint         # Lint src/ with ESLint (eslint.config.js)
```

## Architecture

```
main.js              # Entry point – connects DB then starts server
server.js            # Express listen/close lifecycle
db.js                # Mongoose connect/disconnect
src/
  app.js             # Express app setup (helmet, rate-limit, cors, routes)
  models/            # Mongoose schemas: User, Question, Answer, Tag
  services/          # Business logic – all DB operations live here
  controllers/       # Read req, call service, send response – no try/catch
  routes/            # Express routers mounted under /api
  middleware/
    authHandler.js   # JWT Bearer token verification → sets req.user
    errorHandler.js  # Centralized error handler (last middleware)
  utils/
    createAppError.js # Factory: createAppError(message, statusCode)
```

## Key Conventions

### ESM Imports
Always use ES module syntax with explicit `.js` extensions:
```js
import { createAppError } from '../utils/createAppError.js';
```

### Error Handling
- **Never** use try/catch in controllers. Let errors propagate to `errorHandler.js`.
- Throw structured errors using `createAppError`:
  ```js
  throw createAppError('Question not found', 404);
  throw createAppError('Not authorized', 403);
  throw createAppError('Vote failed', 400);
  ```
- Standard error codes: `400` bad request, `401` unauthenticated, `403` forbidden, `404` not found.

### Controller Response Shape
All successful responses must use this exact structure:
```json
{
  "success": true,
  "message": "Descriptive success message",
  "data": {}
}
```
- Use `res.status(201).json(...)` for resource creation (POST that creates).
- `deleteAnswer` and `deleteQuestion` omit the `data` field.

### Authentication
- `authenticate` middleware (from `authHandler.js`) sets `req.user = { id, isAdmin }`.
- Protected routes import and apply `authenticate` as middleware before the controller.
- Ownership check pattern: `String(resource.author) !== String(loggedInUser.id) && !loggedInUser.isAdmin` → throw 403.

### Service Layer Rules
- All DB operations belong in services, never in controllers.
- Return plain Mongoose documents (or `.lean()` when appropriate).
- Populate author as `'author', 'name'` (select name only).
- Tags are accepted as comma-separated strings (`'javascript,nodejs'`); resolve to Tag `_id`s, creating tags that don't exist via `Tag.findOneAndUpdate({ name }, { name }, { upsert: true, new: true })`.

### Voting
Use the shared `voteService.handleVote(Model, id, userId, voteType)` where `voteType` is `'upvote'` or `'downvote'`. Throw a `400` AppError if the result is falsy.

### Mongoose Best Practices
- Always `await` queries; never mix callbacks and promises.
- Use `.populate('author', 'name')` and `.populate('tags')` on questions.
- `answerCount` on questions is a computed field: attach via `await Answer.countDocuments({ questionId: q._id })` or aggregate.
- On question delete, also delete all answers: `await Answer.deleteMany({ questionId: id })`.

### Routes Structure
```
/api/auth         → src/routes/auth.js
/api/questions    → src/routes/questions.js
/api/answers      → src/routes/answers.js
/api/tags         → src/routes/tags.js
```
All routers are registered in `src/routes/index.js`. When adding a new route file, import and mount it there.

### Environment Variables
Required in `.env`:
```
PORT=3000
NODE_ENV=development
MONGODB_URI=<mongodb-atlas-or-local-uri>
JWT_SECRET=<long-random-hex-string>
JWT_EXPIRATION=7d
```

## Implementation Status

| Component | Status |
|-----------|--------|
| Auth (register/login) | ✅ Complete |
| Tag routes & service | ✅ Complete |
| Vote service | ✅ Complete |
| Question service | ⚠️ Stub — `//Your Code Here` |
| Answer service | ⚠️ Stub — `//Your Code Here` |
| Question controller | ⚠️ Stub — `//Your Code Here` |
| Answer controller | ⚠️ Stub — `//Your Code Here` |
| Question routes | ⚠️ Stub — empty router |
| Answer routes | ⚠️ Stub — empty router |

See [`.github/instructions/implement-questions-answers.instructions.md`](.github/instructions/implement-questions-answers.instructions.md) for implementation patterns.

## Testing Conventions

- Test files: `tests/integration/**/*.test.js` and `tests/unit/**/*.test.js`
- `tests/setup.js` spins up `MongoMemoryServer` — import it via `setupFiles` or `globalSetup` (see `vitest.config.js`).
- `fileParallelism: false` — tests run serially to avoid MongoDB conflicts.
- Timeouts are set to `60000ms` for both hooks and tests.
- Use `supertest` for integration tests; import the `app` directly (not `main.js`).
- For unit tests, mock Mongoose models with `vi.spyOn` or `vi.mock`.
- Minimum 3 test cases per endpoint/service function (success + error cases).
- Custom testing agent: `.github/agents/backend-testing-agent.agent.md`

## Agent Customizations

| File | Purpose |
|------|---------|
| [`.github/agents/backend-testing-agent.agent.md`](.github/agents/backend-testing-agent.agent.md) | Generates Vitest unit + integration tests |
| [`.github/instructions/implement-questions-answers.instructions.md`](.github/instructions/implement-questions-answers.instructions.md) | Auto-loaded when editing Q&A stubs — signatures, API contract, wiring |
| [`.github/skills/implement-feature/SKILL.md`](.github/skills/implement-feature/SKILL.md) | `/implement-feature` — scaffolds a full new resource end-to-end |
| [`.github/prompts/populate-db.prompt.md`](.github/prompts/populate-db.prompt.md) | `/populate-db` — seeds or resets + reseeds the database |
| [`.github/hooks/lint-on-save.json`](.github/hooks/lint-on-save.json) | Runs ESLint on every `src/` file the agent edits; injects errors as feedback |

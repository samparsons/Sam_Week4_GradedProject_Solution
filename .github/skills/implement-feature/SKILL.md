---
name: implement-feature
description: >
  Use when scaffolding a new full-stack feature (model, service, controller, routes, tests)
  for the DevAnswers backend. Invoke with the singular resource name, e.g. /implement-feature Comment.
  Generates all files following the project's service → controller → router architecture.
argument-hint: "ResourceName — singular PascalCase, e.g. Comment"
---

# Implement Feature

Scaffolds a complete new resource for the DevAnswers backend following the
`service → controller → router` architecture.

See [AGENTS.md](../../AGENTS.md) for core conventions (ESM imports, error handling, response shape, auth).

## Inputs

- **ResourceName**: Singular PascalCase name of the new resource (e.g. `Comment`)
- Derive: `resourceName` (camelCase), `resourceNames` (plural camelCase), `route` (kebab-case plural)

---

## Step 1 — Mongoose Model (`src/models/<ResourceName>.js`)

Use [assets/model-template.js](./assets/model-template.js) as a starting point.

Key decisions before writing:
- What fields does this resource need? (`text`, `author`, `parentId`, etc.)
- Which fields reference other models? (add `ref` and populate in service)
- Does it need `upvotes`/`downvotes` arrays like Question/Answer?
- Always add `timestamps: true`.

---

## Step 2 — Service (`src/services/<resourceName>Service.js`)

Use [assets/service-template.js](./assets/service-template.js) as a starting point.

Required exports at minimum:
- `getAll<ResourceName>sService()`
- `get<ResourceName>ByIdService(id)`
- `create<ResourceName>Service(...fields, authorId)`
- `update<ResourceName>Service(id, updates, loggedInUser)`
- `delete<ResourceName>Service(id, loggedInUser)`

Rules:
- All DB operations here; never in controller.
- Throw `createAppError('Not found', 404)` when document missing.
- Ownership check: `String(doc.author) !== String(loggedInUser.id) && !loggedInUser.isAdmin` → throw 403.
- Populate `author` with name only: `.populate('author', 'name')`.

---

## Step 3 — Controller (`src/controllers/<resourceName>Controller.js`)

Use [assets/controller-template.js](./assets/controller-template.js) as a starting point.

- No try/catch — let errors bubble to `errorHandler.js`.
- Response shape:
  ```js
  res.status(200).json({ success: true, message: '...', data: result });   // GET / PUT
  res.status(201).json({ success: true, message: '...', data: result });   // POST create
  res.status(200).json({ success: true, message: '...' });                 // DELETE
  ```

---

## Step 4 — Routes (`src/routes/<resourceNames>.js`)

Use [assets/routes-template.js](./assets/routes-template.js) as a starting point.

- Import `{ authenticate }` from `'../middleware/authHandler.js'`.
- Public routes: GET all, GET by id.
- Protected routes: POST, PUT, DELETE — apply `authenticate` before the controller.

---

## Step 5 — Register in `src/routes/index.js`

Add two lines:
```js
import <resourceName>Router from './<resourceNames>.js';
router.use('/<resourceNames>', <resourceName>Router);
```

---

## Step 6 — Tests

After scaffolding, invoke the `backend-testing-agent` to generate:
- `tests/integration/<resourceNames>.test.js` — full CRUD + auth coverage
- `tests/unit/services/<resourceName>Service.test.js` — mock-based unit tests

Minimum 3 test cases per endpoint per the testing conventions in [AGENTS.md](../../AGENTS.md).

---

## Checklist

- [ ] `src/models/<ResourceName>.js` created
- [ ] `src/services/<resourceName>Service.js` created
- [ ] `src/controllers/<resourceName>Controller.js` created
- [ ] `src/routes/<resourceNames>.js` created
- [ ] `src/routes/index.js` updated
- [ ] `npm run lint` passes (0 errors)
- [ ] Tests generated and `npm test` passes

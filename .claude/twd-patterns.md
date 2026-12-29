# TWD Project Patterns

## Project Configuration

- **Framework**: Vue 3 (Composition API, `<script setup>`)
- **Vite base path**: `/`
- **Dev server port**: `5173`
- **App URL**: `http://localhost:5173`
- **Dev command**: `npm run dev` (`npm run serve:dev` also starts json-server, to use the app by hand)
- **Default branch**: `main`
- **Entry point**: `src/main.ts` (contains no TWD code — the `twd()` Vite plugin handles it)
- **Public folder**: `public/`
- **Test file pattern**: `/**/*.twd.test.ts` (set in `vite.config.ts`)
- **Closing run**: full suite

### Runner Commands

twd-cli drives its own headless browser and starts the Vite dev server from `webServer` in `twd.config.json`. json-server is not needed: the tests mock every request.

```bash
# Run all tests
npm run test:ci

# Run specific tests by name (matches "suite > test", case-insensitive; repeatable)
npx twd-cli run --test "should render the list"
npx twd-cli run --test "should create" --test "should show the error"

# Only the tests this branch added or changed
npx twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
npx twd-cli run --record --test "should render the list"

# Lint TWD tests (no dev server needed)
npm run lint:twd
```

Every run writes `.twd/report/`: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

## Standard Imports

```typescript
import { twd, userEvent, screenDom, expect } from "twd-js";
import { describe, it, beforeEach, afterEach } from "twd-js/runner";
```

For component tests, add:

```typescript
import { render, screen, cleanup } from "@testing-library/vue";
import { componentHost, restorePage } from "../support/componentHost";
```

## Visit Paths

Base path is `/`, so no prefix is needed:

```typescript
await twd.visit("/");
await twd.visit("/todos");
```

Declared routes: `/`, `/about`, `/todos`.

## Standard beforeEach / afterEach

```typescript
beforeEach(() => {
  twd.clearRequestMockRules();
  twd.clearComponentMocks();
});

afterEach(() => {
  twd.clearRequestMockRules();
});
```

No client store reset and no server-state cache reset are needed. This project has
no Pinia/Zustand store and no TanStack Query/SWR/Apollo cache: views hold state in
local `ref`s and fetch with axios on mount, and every `twd.visit()`, even to the
current path, creates the view again, so its state resets and it refetches.

The Todos view loads the list again after a create or a delete, but not after an edit,
which uses the `PATCH` response. Before a create or a delete, mock
`GET /api/todos` with the new list, and query the result with
`findBy*` or `findAllBy*`, never `getAllBy*`.

## API Service Types

Service/API types are located in: `src/api/`

`src/api/todos.ts` is an axios instance with `baseURL: 'http://localhost:3001/api'`
(json-server, started by `npm run serve:dev`). It answers a POST with 201.

Mock rules match on the **path only**, not the full origin:

```typescript
await twd.mockRequest("getTodoList", {
  method: "GET",
  url: "/api/todos",   // not http://localhost:3001/api/todos
  response: todoListMock,
  status: 200,
});
```

## Contract Validation

`twd.config.json` validates mocks under `/api` against `contracts/todos-3.0.json` in
strict `error` mode: a mock response that does not match the spec fails the run.

## Coverage

`.vue` files need their extension in both `vite.config.ts` (`istanbul`) and
`package.json` (`nyc`). Without the second, the report silently omits them.

## Component Tests

Flow tests and component tests live side by side. Component tests render one
component with `@testing-library/vue` instead of driving the app:

```typescript
import { afterEach, describe, it } from "twd-js/runner";
import { twd } from "twd-js";
import { render, screen, cleanup } from "@testing-library/vue";
import HomeView from "../../views/HomeView.vue";
import { componentHost, restorePage } from "../support/componentHost";

describe("HomeView component", () => {
  afterEach(() => {
    cleanup();
    restorePage();
  });

  it("renders the title", async () => {
    render(HomeView, { container: componentHost() });

    const title = await screen.findByText("Welcome to TWD");
    twd.should(title, "be.visible");
  });
});
```

Rules for component tests in this repo:

- **Render into `componentHost()`** (`src/twd-tests/support/componentHost.ts`). It
  detaches `#app` and prepends a blank div, so the component lands at the top of an
  empty page. Without it the app's own DOM is still on the page and `screen` matches
  its elements too. Never substitute `app.innerHTML = ''`: that pulls the DOM out
  from under Vue while its vnodes still point at those nodes, and the app does not
  come back.
- **`cleanup()` and `restorePage()` go in `afterEach`**, not `beforeEach`. The runner
  executes after-hooks in a `finally`, so they run on failing tests too, and the flow
  tests need the app back.
- **Query with `screen`, not `screenDom`.** `render()` mounts outside the app root
  that `screenDom` scopes to, and while a component test runs that root is not even
  in the document. `screenDomGlobal` also works if queries are specific.
- **Mock the network, not the module.** `twd.mockRequest` still applies; the
  component, its `ref` state, `v-model` bindings and axios all run for real. See
  `src/twd-tests/compontents/Todos.twd.test.ts`.
- Component tests are `.ts` in this project (Vue SFCs, not JSX), so the existing
  `testFilePattern` already matches them.

Reference: https://twd.dev/component-testing

## Portals and Dialogs

Use `screenDomGlobal` instead of `screenDom` for elements rendered through
`<Teleport>` (modals, dropdowns, tooltips), which land on `document.body`:

```typescript
import { screenDomGlobal, within } from "twd-js";
const dialog = within(await screenDomGlobal.findByRole("dialog", { name: "Edit todo" }));
```

## Existing Tests

| File | Kind |
|---|---|
| `src/twd-tests/helloWorld.twd.test.ts` | flow |
| `src/twd-tests/todoList.twd.test.ts` | flow (mocked API: list, create, delete, errors) |
| `src/twd-tests/editTodo.twd.test.ts` | flow (teleported dialog, mocked API) |
| `src/twd-tests/compontents/Home.twd.test.ts` | component |
| `src/twd-tests/compontents/Todos.twd.test.ts` | component (mocked API) |

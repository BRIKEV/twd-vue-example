# TWD + Vue: a mini tutorial

A small todo app built with [Vue 3](https://vuejs.org/) and Vite, tested with [TWD (Test While Developing)](https://twd.dev/). TWD runs your tests in the browser, next to the app, while you write the code. This page shows what that gives you, one step at a time.

![TWD sidebar next to a Vue 3 todo app: one test edits a todo in a dialog, changing its title, date, priority and tags, then Run All goes through every page and component test](docs/twd-sidebar.gif)

Those are real tests, clicking through the real app in the browser. No backend is running: TWD mocks every request.

| Step | What you get |
|---|---|
| [1. Watch tests in the browser](#1-watch-tests-in-the-browser) | A sidebar next to your app that runs tests while you code |
| [2. Read a test](#2-read-a-test) | Mock the API, use the page, check the result |
| [3. What is particular to Vue](#3-what-is-particular-to-vue) | Router, `<Teleport>`, component tests and coverage of `.vue` files |
| [4. Run them headlessly](#4-run-them-headlessly) | The same tests in the terminal, ready for CI |
| [5. Contract testing](#5-contract-testing) | Mocks that cannot drift from your OpenAPI spec |
| [6. Code coverage](#6-code-coverage) | Which lines your tests never reach |
| [7. Video of a test](#7-video-of-a-test) | A clip for whoever reviews your pull request |
| [8. All of it in CI](#8-all-of-it-in-ci) | Two short GitHub Actions workflows |

## Start

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. The TWD sidebar is on the left.

You don't need an API to run the tests. To use the app by hand, run `npm run serve:dev` instead: it also starts a JSON Server on port 3001.

## 1. Watch tests in the browser

In the sidebar:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`src/twd-tests/todoList.twd.test.ts`](src/twd-tests/todoList.twd.test.ts) and save. The page reloads with your change, ready to run again.

All it takes is one plugin in [`vite.config.ts`](vite.config.ts), and it only runs in the dev server. `src/main.ts` has no TWD code:

```ts
import { twd } from 'twd-js/vite-plugin';

twd({
  testFilePattern: '/**/*.twd.test.ts',
  search: true, // filter box
  pace: true, // speed selector
}),
```

## 2. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `todoList.twd.test.ts`:

```ts
it("should delete a todo", async () => {
  // 1. Mock the API, always before the visit
  await twd.mockRequest("getTodoList", {
    method: "GET",
    url: "/api/todos",
    response: todoListMock,
    status: 200,
  });
  await twd.mockRequest("deleteTodo", {
    method: "DELETE",
    url: "/api/todos/1",
    response: null,
    status: 204,
  });

  // 2. Use the page as a person would
  await twd.visit("/todos");
  const deleteButtons = await screenDom.findAllByRole("button", { name: "Delete" });
  await userEvent.click(deleteButtons[0]!);

  // 3. Check what happened
  await twd.waitForRequest("deleteTodo");
});
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 3. What is particular to Vue

**Vue Router.** `twd.visit("/todos")` navigates without reloading the page. Visiting the path you are already on also works: the view is created again, so its `ref`s go back to their initial values and it loads its data again. This app keeps all its state in the views, so the tests only need to clear the mocks in `beforeEach`. State that lives outside a component, such as a global store, would survive the visit and need its own reset.

**After a request, wait with `findBy`.** Vue updates the page after the response arrives, so use `await screenDom.findByRole(...)` rather than `getByRole(...)` for anything that depends on it. `v-model` needs nothing special: `userEvent.type` fires the events it listens to.

**Teleported dialogs.** The edit dialog uses `<Teleport to="body">`, so it is rendered outside the app and `screenDom` does not find it. Use `screenDomGlobal`, which searches the whole page, and `within` to stay inside the dialog. From [`editTodo.twd.test.ts`](src/twd-tests/editTodo.twd.test.ts):

```ts
await userEvent.click(await screenDom.findByRole("button", { name: "Edit Learn TWD" }));

const dialog = within(await screenDomGlobal.findByRole("dialog", { name: "Edit todo" }));
await userEvent.click(dialog.getByRole("radio", { name: "high" }));
```

![Edit dialog of a Vue 3 todo app driven by a TWD test: the title, date, priority and tags change, and after saving the todo card in the list shows the new values](docs/edit-todo.gif)

**Component tests.** You can also render one `.vue` file, without the app around it, using `@testing-library/vue`. From [`Home.twd.test.ts`](src/twd-tests/compontents/Home.twd.test.ts):

```ts
describe('HomeView component', () => {
  afterEach(() => {
    cleanup()
    restorePage()
  })

  it('increments the counter on click', async () => {
    render(HomeView, { container: componentHost() })

    const button = await screen.findByTestId('counter-button')
    twd.should(button, 'contain.text', 'Count is 0')

    await userEvent.click(button)
    twd.should(button, 'contain.text', 'Count is 1')
  })
})
```

`componentHost()` and `restorePage()` are two helpers in [`componentHost.ts`](src/twd-tests/support/componentHost.ts). They take the app out of the page during the test and put it back afterwards. Here `screen` comes from `@testing-library/vue`, because `screenDom` only looks inside the app.

More: [component testing](https://twd.dev/component-testing).

**Coverage of `.vue` files.** Both tools that handle coverage need to know the extension: `vite-plugin-istanbul` (`extension` in `vite.config.ts`) and `nyc` (`extension` in `package.json`). Without the second one, the report leaves out every `.vue` file and says nothing about it.

## 4. Run them headlessly

```sh
npm run test:ci
```

[`twd-cli`](https://twd.dev/ci-execution) starts the dev server, runs the tests in headless Chrome and stops the server. It writes a report to `.twd/report/index.html`.

Some useful options:

```sh
# Only the tests whose name matches
npx twd-cli run --test "create a todo"

# Look for flaky tests: slow down the CPU and repeat
npx twd-cli run --cpu-throttle 6 --repeat 5
```

Lint the tests in seconds, without a browser. It catches, for example, a missing `await`:

```sh
npm run lint:twd
```

## 5. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against [`contracts/todos-3.0.json`](contracts/todos-3.0.json), the OpenAPI spec of the API.

Try it. In [`src/twd-tests/mocks/todoList.json`](src/twd-tests/mocks/todoList.json), add a field to the first todo that the API does not have:

```diff
  "id": "1",
+ "rocket": true,
  "title": "Learn TWD",
```

Run `npm run test:ci` again. The tests still pass, but the run now fails:

```
MOCK ✗ GET /todos (200) — mock "getTodoList" — in "Todo List Page > should display the todo list"
  → response[0].rocket: unexpected property "rocket"
```

The setup is in [`twd.config.json`](twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/todos-3.0.json",
    "baseUrl": "/api",
    "mode": "error",
    "strict": true
  }
]
```

You will also see warnings (⚠) for responses the spec does not describe, such as a 204 with no content or the 500 of an error test. They don't fail the run.

More: [contract testing](https://twd.dev/contract-testing).

## 6. Code coverage

`npm run test:ci` also collects coverage. Print it, or open it as a page:

```sh
npm run collect:coverage:text
npm run collect:coverage:html   # then open coverage/index.html
```

If `npm run dev` is still running, stop it first. `twd-cli` would use that server, which has no coverage turned on.

Look at the uncovered lines rather than the total. In `TodosView.vue` they show that no test covers a delete that fails: a good first one to write yourself.

More: [coverage](https://twd.dev/coverage).

## 7. Video of a test

```sh
npx twd-cli run --record --test "create a todo"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar.

In a pull request, add the `record` label. The recording workflow then records the tests the branch added and comments a link to the videos. See it in [#8](https://github.com/BRIKEV/twd-vue-example/pull/8).

The size and speed of the clips are under `record` in `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 8. All of it in CI

| Workflow | When it runs | What it does |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | Pushes and pull requests to `main` | Lints and runs the tests, comments the contract report on the pull request and prints the coverage |
| [`record.yml`](.github/workflows/record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos |

The other workflows (`agent.yml`, `refine.yml` and `explain.yml`) are a separate demo: an AI agent that works on issues and uses these tests to check itself. [Its README](.claude/skills/develop/README.md) explains how it is set up.

## Project structure

```
contracts/               # OpenAPI spec the mocks are checked against
design/                  # Design guide: colors, type and components
src/
├── api/                 # API client
├── router/              # Vue Router routes
├── components/          # Edit dialog and tag input
├── views/               # Home, About and Todos views
├── App.vue              # Header, navigation and the current view
├── index.css            # Tailwind CSS and the color tokens
└── twd-tests/           # TWD tests and their mocks
    ├── compontents/     # Component tests
    └── support/         # Helpers to render one component
twd.config.json          # twd-cli: dev server, contracts, coverage and recording
```

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds for production, without TWD or its service worker |
| `npm run preview` | Serves the production build |
| `npm run type-check` | Type-checks the project, `.vue` files included, with `vue-tsc` |
| `npm test` | Runs the Vitest unit tests in jsdom |
| `npm run serve` | Starts only the JSON Server |

For VS Code, install [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar).

## Learn more

- [TWD documentation](https://twd.dev/)
- [Vue documentation](https://vuejs.org/)
- The same idea in other frameworks: [Solid](https://github.com/BRIKEV/twd-solid-example), [Angular](https://github.com/BRIKEV/twd-angular-example), [VanJS](https://github.com/BRIKEV/twd-vanjs-example), [Hybrids](https://github.com/BRIKEV/twd-hybrids-example) and [Gea](https://github.com/BRIKEV/twd-gea-example)

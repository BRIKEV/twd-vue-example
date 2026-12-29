import { twd, expect, userEvent, screenDom } from "twd-js";
import { describe, it, beforeEach } from "twd-js/runner";
import todoListMock from "./mocks/todoList.json";

const mockTodoList = (response: typeof todoListMock) =>
  twd.mockRequest("getTodoList", {
    method: "GET",
    url: "/api/todos",
    response,
    status: 200,
  });

describe("Todo List Page", () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
  });

  it("should display the todo list", async () => {
    await mockTodoList(todoListMock);
    await twd.visit("/todos");

    const todos = await screenDom.findAllByRole("listitem");
    expect(todos).to.have.length(2);
    twd.should(todos[0]!, "contain.text", "Learn TWD");
    twd.should(todos[0]!, "contain.text", "Understand how to use TWD for testing web applications");
    twd.should(todos[0]!, "contain.text", "Date: 2024-12-20");
    twd.should(todos[1]!, "contain.text", "Build Todo App");
    twd.should(todos[1]!, "contain.text", "Date: 2024-12-25");
  });

  it("should create a todo", async () => {
    const createdTodo = {
      id: "3",
      title: "Test Todo",
      description: "Test Description",
      date: "2024-12-20",
    };
    await twd.mockRequest("createTodo", {
      method: "POST",
      url: "/api/todos",
      response: createdTodo,
      status: 201,
    });
    await mockTodoList([]);
    await twd.visit("/todos");

    const emptyMessage = await screenDom.findByText("No todos yet. Create your first one!");
    twd.should(emptyMessage, "be.visible");

    // The view loads the list again after the POST.
    await mockTodoList([createdTodo]);

    await userEvent.type(screenDom.getByLabelText("Title"), "Test Todo");
    await userEvent.type(screenDom.getByLabelText("Description"), "Test Description");
    await userEvent.type(screenDom.getByLabelText("Date"), "2024-12-20");
    await userEvent.click(screenDom.getByRole("button", { name: "Create Todo" }));

    const rule = await twd.waitForRequest("createTodo");
    expect(rule.request).to.deep.equal({
      title: "Test Todo",
      description: "Test Description",
      date: "2024-12-20",
    });

    const newTodo = await screenDom.findByRole("heading", { name: "Test Todo" });
    twd.should(newTodo, "be.visible");
    twd.should(screenDom.getByLabelText("Title"), "have.value", "");
  });

  it("should delete a todo", async () => {
    await twd.mockRequest("deleteTodo", {
      method: "DELETE",
      url: "/api/todos/1",
      response: null,
      status: 204,
    });
    await mockTodoList(todoListMock);
    await twd.visit("/todos");

    const deleteButtons = await screenDom.findAllByRole("button", { name: "Delete" });
    await mockTodoList(todoListMock.filter((todo) => todo.id !== "1"));
    await userEvent.click(deleteButtons[0]!);
    await twd.waitForRequest("deleteTodo");
    await twd.waitForRequest("getTodoList");

    const todos = await screenDom.findAllByRole("listitem");
    expect(todos).to.have.length(1);
    twd.should(todos[0]!, "contain.text", "Build Todo App");
  });

  it("should keep the form values when a todo cannot be created", async () => {
    await twd.mockRequest("createTodo", {
      method: "POST",
      url: "/api/todos",
      response: {},
      status: 500,
    });
    await mockTodoList(todoListMock);
    await twd.visit("/todos");

    await userEvent.type(await screenDom.findByLabelText("Title"), "Test Todo");
    await userEvent.type(screenDom.getByLabelText("Description"), "Test Description");
    await userEvent.type(screenDom.getByLabelText("Date"), "2024-12-20");
    await userEvent.click(screenDom.getByRole("button", { name: "Create Todo" }));

    const alert = await screenDom.findByRole("alert");
    twd.should(alert, "have.text", "The todo could not be created. Try again.");
    twd.should(screenDom.getByLabelText("Title"), "have.value", "Test Todo");
  });

  it("should retry when the list fails to load", async () => {
    await twd.mockRequest("getTodoList", {
      method: "GET",
      url: "/api/todos",
      response: {},
      status: 500,
    });
    await twd.visit("/todos");

    const alert = await screenDom.findByRole("alert");
    twd.should(alert, "contain.text", "The todos could not be loaded.");

    await mockTodoList(todoListMock);
    await userEvent.click(screenDom.getByRole("button", { name: "Retry" }));

    const todos = await screenDom.findAllByRole("listitem");
    expect(todos).to.have.length(2);
  });
});

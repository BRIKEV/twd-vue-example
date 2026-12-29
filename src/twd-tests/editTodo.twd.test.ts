import { twd, expect, userEvent, screenDom, screenDomGlobal, within } from "twd-js";
import { describe, it, beforeEach } from "twd-js/runner";
import todoListMock from "./mocks/todoList.json";

// The dialog is teleported to <body>, outside the app root that screenDom searches.
const openEditor = async () => {
  await twd.visit("/todos");
  await userEvent.click(await screenDom.findByRole("button", { name: "Edit Learn TWD" }));
  return within(await screenDomGlobal.findByRole("dialog", { name: "Edit todo" }));
};

describe("Edit todo dialog", () => {
  beforeEach(async () => {
    twd.clearRequestMockRules();
    await twd.mockRequest("getTodoList", {
      method: "GET",
      url: "/api/todos",
      response: todoListMock,
      status: 200,
    });
  });

  it("should edit a todo and show the changes in the list", async () => {
    const changes = {
      title: "Learn Vue and TWD",
      description: "Understand how to use TWD for testing web applications",
      date: "2027-01-15",
      priority: "high",
      tags: ["testing", "vue"],
    };
    await twd.mockRequest("updateTodo", {
      method: "PATCH",
      url: "/api/todos/1",
      response: { id: "1", ...changes },
      status: 200,
    });
    const dialog = await openEditor();

    const save = dialog.getByRole("button", { name: "Save changes" });
    twd.should(save, "be.disabled");

    const title = dialog.getByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.type(title, "Learn Vue and TWD");
    const date = dialog.getByLabelText("Date");
    await userEvent.clear(date);
    await userEvent.type(date, "2027-01-15");
    await userEvent.click(dialog.getByRole("radio", { name: "high" }));
    await userEvent.type(dialog.getByLabelText("Tags"), "vue{Enter}");
    twd.should(dialog.getByRole("button", { name: "Remove tag vue" }), "be.visible");
    await userEvent.click(save);

    const rule = await twd.waitForRequest("updateTodo");
    expect(rule.request).to.deep.equal(changes);

    await screenDom.findByText('"Learn Vue and TWD" was updated.');
    await twd.notExists("[role=dialog]");
    const todos = await screenDom.findAllByRole("listitem");
    twd.should(todos[0]!, "contain.text", "Learn Vue and TWD");
    twd.should(todos[0]!, "contain.text", "high priority");
    twd.should(todos[0]!, "contain.text", "vue");
  });

  it("should validate the form while typing", async () => {
    const dialog = await openEditor();
    const save = dialog.getByRole("button", { name: "Save changes" });

    const title = dialog.getByLabelText("Title");
    await userEvent.clear(title);
    twd.should(await dialog.findByText("Enter a title."), "be.visible");
    twd.should(title, "have.attr", "aria-invalid", "true");
    twd.should(save, "be.disabled");

    await userEvent.type(title, "Learn testing");
    await twd.waitFor(() => twd.should(title, "have.attr", "aria-invalid", "false"));
    twd.should(save, "be.enabled");

    await userEvent.type(dialog.getByLabelText("Tags"), "testing{Enter}");
    twd.should(await dialog.findByText('"testing" is already on the list.'), "be.visible");
  });

  it("should ask before discarding unsaved changes", async () => {
    const dialog = await openEditor();
    const description = dialog.getByLabelText("Description");
    await userEvent.type(description, " in Vue");

    await userEvent.keyboard("{Escape}");
    twd.should(await dialog.findByText("Discard your changes?"), "be.visible");
    await userEvent.click(dialog.getByRole("button", { name: "Keep editing" }));
    twd.should(
      description,
      "have.value",
      "Understand how to use TWD for testing web applications in Vue",
    );

    await userEvent.click(await dialog.findByRole("button", { name: "Cancel" }));
    await userEvent.click(await dialog.findByRole("button", { name: "Discard" }));
    await twd.waitFor(() => twd.notExists("[role=dialog]"));

    const todos = await screenDom.findAllByRole("listitem");
    twd.should(todos[0]!, "not.contain.text", "in Vue");
    twd.should(screenDom.getByRole("button", { name: "Edit Learn TWD" }), "be.focused");
  });

  it("should keep the changes when saving fails, and save on retry", async () => {
    await twd.mockRequest("updateTodo", {
      method: "PATCH",
      url: "/api/todos/1",
      response: {},
      status: 500,
    });
    const dialog = await openEditor();
    await userEvent.click(dialog.getByRole("radio", { name: "high" }));
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    const alert = await dialog.findByRole("alert");
    twd.should(alert, "contain.text", "The changes could not be saved.");
    twd.should(dialog.getByRole("radio", { name: "high" }), "be.checked");

    await twd.mockRequest("updateTodo", {
      method: "PATCH",
      url: "/api/todos/1",
      response: { ...todoListMock[0], priority: "high" },
      status: 200,
    });
    await userEvent.click(await dialog.findByRole("button", { name: "Save changes" }));

    twd.should(await screenDom.findByText('"Learn TWD" was updated.'), "be.visible");
    twd.should(await screenDom.findByText("high priority"), "be.visible");
  });
});

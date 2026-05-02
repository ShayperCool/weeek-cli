import { describe, expect, test } from "bun:test";
import { createTaskSchema, moveTaskColumnSchema, taskAssigneesSchema, updateTaskSchema } from "../src/schemas.js";

describe("schemas", () => {
  test("accepts valid create task dates", () => {
    expect(
      createTaskSchema.parse({
        projectId: 1,
        title: "Task",
        dueDate: "2026-05-10"
      }).dueDate
    ).toBe("2026-05-10");
  });

  test("rejects mixing dueDate and dueDateTime", () => {
    expect(() =>
      createTaskSchema.parse({
        projectId: 1,
        title: "Task",
        dueDate: "2026-05-10",
        dueDateTime: "2026-05-10T10:00:00Z"
      })
    ).toThrow();
  });

  test("rejects invalid task IDs", () => {
    expect(() => moveTaskColumnSchema.parse({ id: 0, boardColumnId: 1 })).toThrow();
  });

  test("requires at least one assignee", () => {
    expect(() => taskAssigneesSchema.parse({ id: 1, assignees: [] })).toThrow();
  });

  test("rejects update date conflicts", () => {
    expect(() =>
      updateTaskSchema.parse({
        id: 1,
        startDate: "2026-05-10",
        dueDateTime: "2026-05-11T10:00:00Z"
      })
    ).toThrow();
  });
});

import { afterEach, describe, expect, test } from "bun:test";
import { createCli } from "../src/cli.js";

const originalFetch = globalThis.fetch;
const originalLog = console.log;

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.log = originalLog;
  process.exitCode = undefined;
});

describe("CLI", () => {
  test("maps board create args to Weeek payload", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];

    globalThis.fetch = (async (request: URL | RequestInfo, init?: RequestInit) => {
      requests.push({
        url: String(request),
        method: init?.method,
        body: init?.body ? JSON.parse(String(init.body)) : undefined
      });

      return new Response(JSON.stringify({ success: true, board: { id: 3 } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }) as unknown as typeof fetch;
    console.log = () => undefined;

    await createCli().parseAsync(
      ["--token", "test-token", "boards", "create", "--project-id", "1", "--name", "Sprint board"],
      { from: "user" }
    );

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/boards",
      method: "POST",
      body: {
        name: "Sprint board",
        projectId: 1
      }
    });
    expect(process.exitCode).toBeUndefined();
  });

  test("maps task create args to Weeek payloads", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];

    globalThis.fetch = (async (request: URL | RequestInfo, init?: RequestInit) => {
      requests.push({
        url: String(request),
        method: init?.method,
        body: init?.body ? JSON.parse(String(init.body)) : undefined
      });

      return new Response(JSON.stringify({ task: { id: 99 } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }) as unknown as typeof fetch;
    console.log = () => undefined;

    await createCli().parseAsync(
      [
        "--token",
        "test-token",
        "tasks",
        "create",
        "--project-id",
        "7",
        "--title",
        "Build CLI",
        "--description",
        "Details",
        "--board-id",
        "6",
        "--column-id",
        "8",
        "--assignee",
        "user-1",
        "--due-date",
        "2026-05-10"
      ],
      { from: "user" }
    );

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks",
      method: "POST",
      body: {
        title: "Build CLI",
        description: "Details",
        locations: [{ projectId: 7, boardColumnId: 8 }],
        type: "action",
        priority: null,
        dueDate: "2026-05-10"
      }
    });
    expect(requests[1]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/99/board",
      method: "POST",
      body: {
        boardId: 6
      }
    });
    expect(requests[2]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/99/board-column",
      method: "POST",
      body: {
        boardColumnId: 8
      }
    });
    expect(requests[3]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/99/assignees",
      method: "POST",
      body: {
        assignees: ["user-1"]
      }
    });
    expect(process.exitCode).toBeUndefined();
  });

  test("maps subtask-create args to parent task payload", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];

    globalThis.fetch = (async (request: URL | RequestInfo, init?: RequestInit) => {
      requests.push({
        url: String(request),
        method: init?.method,
        body: init?.body ? JSON.parse(String(init.body)) : undefined
      });

      return new Response(JSON.stringify({ task: { id: 100 } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }) as unknown as typeof fetch;
    console.log = () => undefined;

    await createCli().parseAsync(
      [
        "--token",
        "test-token",
        "tasks",
        "subtask-create",
        "--parent-id",
        "99",
        "--project-id",
        "7",
        "--title",
        "Write tests",
        "--column-id",
        "8"
      ],
      { from: "user" }
    );

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks",
      method: "POST",
      body: {
        title: "Write tests",
        description: null,
        parentId: 99,
        locations: [{ projectId: 7, boardColumnId: 8 }],
        type: "action",
        priority: null
      }
    });
    expect(requests[1]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/100/board-column",
      method: "POST",
      body: {
        boardColumnId: 8
      }
    });
    expect(process.exitCode).toBeUndefined();
  });

  test("maps task delete args to DELETE request", async () => {
    const requests: Array<{ url: string; method?: string }> = [];

    globalThis.fetch = (async (request: URL | RequestInfo, init?: RequestInit) => {
      requests.push({
        url: String(request),
        method: init?.method
      });

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }) as unknown as typeof fetch;
    console.log = () => undefined;

    await createCli().parseAsync(["--token", "test-token", "tasks", "delete", "--id", "12"], { from: "user" });

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/12",
      method: "DELETE"
    });
    expect(process.exitCode).toBeUndefined();
  });

  test("maps task move-project args to location requests", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];

    globalThis.fetch = (async (request: URL | RequestInfo, init?: RequestInit) => {
      requests.push({
        url: String(request),
        method: init?.method,
        body: init?.body ? JSON.parse(String(init.body)) : undefined
      });

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }) as unknown as typeof fetch;
    console.log = () => undefined;

    await createCli().parseAsync(
      [
        "--token",
        "test-token",
        "tasks",
        "move-project",
        "--id",
        "12",
        "--from-project-id",
        "1",
        "--to-project-id",
        "2",
        "--column-id",
        "5"
      ],
      { from: "user" }
    );

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/12/locations",
      method: "POST",
      body: {
        projectId: 2,
        boardColumnId: 5
      }
    });
    expect(requests[1]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/12/locations",
      method: "DELETE",
      body: {
        projectId: 1
      }
    });
    expect(process.exitCode).toBeUndefined();
  });

  test("maps task move-board args to board request", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];

    globalThis.fetch = (async (request: URL | RequestInfo, init?: RequestInit) => {
      requests.push({
        url: String(request),
        method: init?.method,
        body: init?.body ? JSON.parse(String(init.body)) : undefined
      });

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }) as unknown as typeof fetch;
    console.log = () => undefined;

    await createCli().parseAsync(["--token", "test-token", "tasks", "move-board", "--id", "12", "--board-id", "4"], {
      from: "user"
    });

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/12/board",
      method: "POST",
      body: {
        boardId: 4
      }
    });
    expect(process.exitCode).toBeUndefined();
  });
});

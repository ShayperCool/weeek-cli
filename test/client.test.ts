import { describe, expect, test } from "bun:test";
import { WeeekClient } from "../src/client.js";

describe("WeeekClient", () => {
  test("sends bearer auth header", async () => {
    const calls: RequestInit[] = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (_request, init) => {
        calls.push(init ?? {});
        return jsonResponse({ success: true });
      }
    });

    await client.listProjects();

    expect(new Headers(calls[0].headers).get("Authorization")).toBe("Bearer test-token");
  });

  test("serializes task query params", async () => {
    const urls: string[] = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (request) => {
        urls.push(String(request));
        return jsonResponse({ tasks: [] });
      }
    });

    await client.listTasks({
      projectId: 1,
      boardId: 2,
      boardColumnId: 3,
      completed: false,
      search: "release",
      perPage: 25,
      offset: 50
    });

    const url = new URL(urls[0]);
    expect(url.pathname).toBe("/public/v1/tm/tasks");
    expect(url.searchParams.get("projectId")).toBe("1");
    expect(url.searchParams.get("boardId")).toBe("2");
    expect(url.searchParams.get("boardColumnId")).toBe("3");
    expect(url.searchParams.get("completed")).toBe("0");
    expect(url.searchParams.get("search")).toBe("release");
    expect(url.searchParams.get("perPage")).toBe("25");
    expect(url.searchParams.get("offset")).toBe("50");
  });

  test("creates board in project", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (request, init) => {
        requests.push({
          url: String(request),
          method: init?.method,
          body: init?.body ? JSON.parse(String(init.body)) : undefined
        });
        return jsonResponse({ success: true, board: { id: 3 } });
      }
    });

    await client.createBoard({ projectId: 1, name: "Sprint board" });

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/boards",
      method: "POST",
      body: {
        name: "Sprint board",
        projectId: 1
      }
    });
  });

  test("maps create task input to Weeek payload", async () => {
    const bodies: unknown[] = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (_request, init) => {
        bodies.push(JSON.parse(String(init?.body)));
        return jsonResponse({ task: { id: 42 } });
      }
    });

    await client.createTask({
      projectId: 7,
      title: "Build CLI",
      description: "Details",
      boardId: 6,
      boardColumnId: 8,
      assignees: [],
      type: "action",
      dueDate: "2026-05-10"
    });

    expect(bodies[0]).toEqual({
      title: "Build CLI",
      description: "Details",
      locations: [{ projectId: 7, boardColumnId: 8 }],
      type: "action",
      priority: null,
      dueDate: "2026-05-10"
    });
    expect(bodies[1]).toEqual({
      boardId: 6
    });
    expect(bodies[2]).toEqual({
      boardColumnId: 8
    });
  });

  test("creates subtask using parent task project when projectId is omitted", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (request, init) => {
        requests.push({
          url: String(request),
          method: init?.method,
          body: init?.body ? JSON.parse(String(init.body)) : undefined
        });

        if (init?.method === "GET") {
          return jsonResponse({
            task: {
              id: 42,
              projectId: 7,
              boardColumnId: 8
            }
          });
        }

        return jsonResponse({ task: { id: 43 } });
      }
    });

    await client.createSubtask({
      parentId: 42,
      title: "Write tests",
      assignees: [],
      type: "action"
    });

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/42",
      method: "GET",
      body: undefined
    });
    expect(requests[1]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks",
      method: "POST",
      body: {
        title: "Write tests",
        description: null,
        parentId: 42,
        locations: [{ projectId: 7, boardColumnId: 8 }],
        type: "action",
        priority: null
      }
    });
    expect(requests[2]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/43/board-column",
      method: "POST",
      body: {
        boardColumnId: 8
      }
    });
  });

  test("maps update task input including description", async () => {
    const requests: Array<{ url: string; body: unknown }> = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (request, init) => {
        requests.push({
          url: String(request),
          body: JSON.parse(String(init?.body))
        });
        return jsonResponse({ success: true });
      }
    });

    await client.updateTask({
      id: 9,
      title: "New title",
      description: "New details",
      dueDate: "2026-05-11"
    });

    expect(new URL(requests[0].url).pathname).toBe("/public/v1/tm/tasks/9");
    expect(requests[0].body).toEqual({
      title: "New title",
      description: "New details",
      dueDate: "2026-05-11"
    });
  });

  test("deletes task by id", async () => {
    const requests: Array<{ url: string; method?: string }> = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (request, init) => {
        requests.push({
          url: String(request),
          method: init?.method
        });
        return jsonResponse({ success: true });
      }
    });

    await client.deleteTask(12);

    expect(new URL(requests[0].url).pathname).toBe("/public/v1/tm/tasks/12");
    expect(requests[0].method).toBe("DELETE");
  });

  test("moves task from one project to another", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (request, init) => {
        requests.push({
          url: String(request),
          method: init?.method,
          body: init?.body ? JSON.parse(String(init.body)) : undefined
        });
        return jsonResponse({ success: true });
      }
    });

    await client.moveTaskProject({
      id: 12,
      fromProjectId: 1,
      toProjectId: 2,
      boardColumnId: 5
    });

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
  });

  test("moves task to board", async () => {
    const requests: Array<{ url: string; method?: string; body: unknown }> = [];
    const client = new WeeekClient({
      token: "test-token",
      fetchImpl: async (request, init) => {
        requests.push({
          url: String(request),
          method: init?.method,
          body: init?.body ? JSON.parse(String(init.body)) : undefined
        });
        return jsonResponse({ success: true });
      }
    });

    await client.moveTaskBoard({ id: 12, boardId: 4 });

    expect(requests[0]).toEqual({
      url: "https://api.weeek.net/public/v1/tm/tasks/12/board",
      method: "POST",
      body: {
        boardId: 4
      }
    });
  });
});

function jsonResponse(value: unknown) {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
}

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
});

function jsonResponse(value: unknown) {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
}

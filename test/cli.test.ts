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
      url: "https://api.weeek.net/public/v1/tm/tasks/99/assignees",
      method: "POST",
      body: {
        assignees: ["user-1"]
      }
    });
    expect(process.exitCode).toBeUndefined();
  });
});

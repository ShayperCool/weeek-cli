import type {
  CreateBoardInput,
  CreateProjectInput,
  CreateSubtaskInput,
  CreateTaskInput,
  ListBoardColumnsInput,
  ListBoardsInput,
  ListTasksInput,
  MoveTaskBoardInput,
  MoveTaskColumnInput,
  MoveTaskProjectInput,
  TaskAssigneesInput,
  UpdateTaskInput
} from "./schemas.js";

export const WEEEK_BASE_URL = "https://api.weeek.net/public/v1";

export class WeeekApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload: unknown
  ) {
    super(message);
    this.name = "WeeekApiError";
  }
}

export interface WeeekClientOptions {
  token?: string;
  baseUrl?: string;
  fetchImpl?: FetchLike;
}

type QueryValue = string | number | boolean | Array<string | number | boolean> | undefined | null;
type Query = Record<string, QueryValue>;
type FetchLike = (input: URL | RequestInfo, init?: RequestInit) => Promise<Response>;

export class WeeekClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: FetchLike;

  constructor(options: WeeekClientOptions = {}) {
    const token = options.token ?? Bun.env.WEEEK_TOKEN;
    if (!token) {
      throw new Error("Missing Weeek API token. Set WEEEK_TOKEN or pass --token.");
    }

    this.token = token;
    this.baseUrl = options.baseUrl ?? WEEEK_BASE_URL;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  listProjects(): Promise<unknown> {
    return this.request("GET", "/tm/projects");
  }

  createProject(input: CreateProjectInput): Promise<unknown> {
    const body = {
      name: input.name,
      logo: input.logo ?? null,
      isPrivate: input.isPrivate,
      description: input.description ?? null,
      ...(input.portfolioId !== undefined ? { portfolioId: input.portfolioId } : {})
    };

    return this.request("POST", "/tm/projects", { body });
  }

  listMembers(): Promise<unknown> {
    return this.request("GET", "/ws/members");
  }

  listBoards(input: ListBoardsInput): Promise<unknown> {
    return this.request("GET", "/tm/boards", { query: { projectId: input.projectId } });
  }

  createBoard(input: CreateBoardInput): Promise<unknown> {
    return this.request("POST", "/tm/boards", {
      body: {
        name: input.name,
        projectId: input.projectId
      }
    });
  }

  listBoardColumns(input: ListBoardColumnsInput): Promise<unknown> {
    return this.request("GET", "/tm/board-columns", { query: { boardId: input.boardId } });
  }

  listTasks(input: ListTasksInput): Promise<unknown> {
    return this.request("GET", "/tm/tasks", {
      query: {
        projectId: input.projectId,
        boardId: input.boardId,
        boardColumnId: input.boardColumnId,
        completed: input.completed,
        search: input.search,
        perPage: input.perPage,
        offset: input.offset
      }
    });
  }

  getTask(id: number): Promise<unknown> {
    return this.request("GET", `/tm/tasks/${id}`);
  }

  deleteTask(id: number): Promise<unknown> {
    return this.request("DELETE", `/tm/tasks/${id}`);
  }

  async createTask(input: CreateTaskInput): Promise<unknown> {
    const body = {
      title: input.title,
      description: input.description ?? null,
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
      locations: [
        {
          projectId: input.projectId,
          boardColumnId: input.boardColumnId ?? null
        }
      ],
      type: input.type,
      priority: input.priority ?? null,
      ...(input.dueDate ? { dueDate: input.dueDate } : {}),
      ...(input.dueDateTime ? { dueDateTime: input.dueDateTime } : {}),
      ...(input.customFields ? { customFields: input.customFields } : {})
    };

    const created = await this.request("POST", "/tm/tasks", { body });
    const taskId = extractTaskId(created);

    if (taskId !== undefined && input.boardId !== undefined) {
      await this.moveTaskBoard({ id: taskId, boardId: input.boardId });
    }

    if (taskId !== undefined && input.boardColumnId !== undefined) {
      await this.moveTaskColumn({ id: taskId, boardColumnId: input.boardColumnId });
    }

    if (taskId !== undefined && input.assignees.length > 0) {
      await this.addTaskAssignees({ id: taskId, assignees: input.assignees });
    }

    return created;
  }

  async createSubtask(input: CreateSubtaskInput): Promise<unknown> {
    const parentLocation =
      input.projectId === undefined || input.boardColumnId === undefined
        ? extractTaskLocation(await this.getTask(input.parentId))
        : {};

    const projectId = input.projectId ?? parentLocation.projectId;
    if (projectId === undefined) {
      throw new Error("Cannot infer subtask projectId from parent task. Pass projectId explicitly.");
    }

    return this.createTask({
      parentId: input.parentId,
      projectId,
      title: input.title,
      description: input.description,
      boardId: input.boardId,
      boardColumnId: input.boardColumnId ?? parentLocation.boardColumnId,
      assignees: input.assignees,
      type: input.type,
      priority: input.priority,
      dueDate: input.dueDate,
      dueDateTime: input.dueDateTime,
      customFields: input.customFields
    });
  }

  updateTask(input: UpdateTaskInput): Promise<unknown> {
    const { id, ...fields } = input;
    return this.request("PUT", `/tm/tasks/${id}`, {
      body: stripUndefined(fields)
    });
  }

  moveTaskColumn(input: MoveTaskColumnInput): Promise<unknown> {
    return this.request("POST", `/tm/tasks/${input.id}/board-column`, {
      body: { boardColumnId: input.boardColumnId }
    });
  }

  async moveTaskProject(input: MoveTaskProjectInput): Promise<unknown> {
    const added = await this.request("POST", `/tm/tasks/${input.id}/locations`, {
      body: stripUndefined({
        projectId: input.toProjectId,
        boardColumnId: input.boardColumnId ?? null,
        after: input.after,
        before: input.before
      })
    });

    const removed =
      input.fromProjectId === input.toProjectId
        ? null
        : await this.request("DELETE", `/tm/tasks/${input.id}/locations`, {
            body: { projectId: input.fromProjectId }
          });

    return {
      success: true,
      added,
      removed
    };
  }

  moveTaskBoard(input: MoveTaskBoardInput): Promise<unknown> {
    return this.request("POST", `/tm/tasks/${input.id}/board`, {
      body: { boardId: input.boardId }
    });
  }

  addTaskAssignees(input: TaskAssigneesInput): Promise<unknown> {
    return this.request("POST", `/tm/tasks/${input.id}/assignees`, {
      body: { assignees: input.assignees }
    });
  }

  removeTaskAssignees(input: TaskAssigneesInput): Promise<unknown> {
    return this.request("DELETE", `/tm/tasks/${input.id}/assignees`, {
      body: { assignees: input.assignees }
    });
  }

  private async request(method: string, path: string, options: { query?: Query; body?: unknown } = {}) {
    const url = new URL(`${this.baseUrl}${path}`);
    appendQuery(url, options.query);

    const response = await this.fetchImpl(url, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: "application/json",
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {})
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });

    const payload = await readResponsePayload(response);
    if (!response.ok) {
      throw new WeeekApiError(`Weeek API request failed: ${response.status}`, response.status, payload);
    }

    return payload;
  }
}

function appendQuery(url: URL, query?: Query) {
  if (!query) return;

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      for (const item of value) url.searchParams.append(key, String(item));
    } else {
      url.searchParams.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
    }
  }
}

async function readResponsePayload(response: Response): Promise<unknown> {
  if (response.status === 204) return null;

  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function stripUndefined<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
}

function extractTaskId(payload: unknown): number | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const record = payload as Record<string, unknown>;
  const directId = record.id;
  const task = record.task;

  if (typeof directId === "number") return directId;
  if (task && typeof task === "object" && typeof (task as Record<string, unknown>).id === "number") {
    return (task as Record<string, number>).id;
  }

  return undefined;
}

function extractTaskLocation(payload: unknown): { projectId?: number; boardColumnId?: number } {
  if (!payload || typeof payload !== "object") return {};
  const record = payload as Record<string, unknown>;
  const task = record.task && typeof record.task === "object" ? (record.task as Record<string, unknown>) : record;

  const directProjectId = task.projectId;
  const directBoardColumnId = task.boardColumnId;
  if (typeof directProjectId === "number") {
    return {
      projectId: directProjectId,
      boardColumnId: typeof directBoardColumnId === "number" ? directBoardColumnId : undefined
    };
  }

  const locations = task.locations;
  if (!Array.isArray(locations)) return {};
  const firstLocation = locations.find((location) => {
    return location && typeof location === "object" && typeof (location as Record<string, unknown>).projectId === "number";
  }) as Record<string, unknown> | undefined;

  if (!firstLocation) return {};
  return {
    projectId: firstLocation.projectId as number,
    boardColumnId: typeof firstLocation.boardColumnId === "number" ? firstLocation.boardColumnId : undefined
  };
}

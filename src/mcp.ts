#!/usr/bin/env bun
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { WeeekClient } from "./client.js";
import {
  createBoardSchema,
  createProjectSchema,
  createSubtaskSchema,
  createTaskSchema,
  getTaskSchema,
  listBoardColumnsSchema,
  listBoardsSchema,
  listTasksSchema,
  moveTaskBoardSchema,
  moveTaskColumnSchema,
  moveTaskProjectSchema,
  taskAssigneesSchema,
  updateTaskSchema
} from "./schemas.js";

export function createMcpServer() {
  const server = new McpServer({
    name: "weeek",
    version: "0.1.0"
  });

  server.registerTool(
    "weeek_list_projects",
    {
      title: "List Weeek projects",
      description: "Get all Weeek task manager projects.",
      inputSchema: z.object({})
    },
    async () => toolResult(await client().listProjects())
  );

  server.registerTool(
    "weeek_create_project",
    {
      title: "Create Weeek project",
      description: "Create a new Weeek project.",
      inputSchema: createProjectSchema
    },
    async (input) => toolResult(await client().createProject(createProjectSchema.parse(input)))
  );

  server.registerTool(
    "weeek_list_members",
    {
      title: "List Weeek workspace members",
      description: "Get workspace members and their IDs for task assignment.",
      inputSchema: z.object({})
    },
    async () => toolResult(await client().listMembers())
  );

  server.registerTool(
    "weeek_list_boards",
    {
      title: "List Weeek boards",
      description: "Get project boards, optionally filtered by projectId.",
      inputSchema: listBoardsSchema
    },
    async (input) => toolResult(await client().listBoards(listBoardsSchema.parse(input)))
  );

  server.registerTool(
    "weeek_create_board",
    {
      title: "Create Weeek board",
      description: "Create a new board in a Weeek project.",
      inputSchema: createBoardSchema
    },
    async (input) => toolResult(await client().createBoard(createBoardSchema.parse(input)))
  );

  server.registerTool(
    "weeek_list_board_columns",
    {
      title: "List Weeek board columns",
      description: "Get board columns, optionally filtered by boardId.",
      inputSchema: listBoardColumnsSchema
    },
    async (input) => toolResult(await client().listBoardColumns(listBoardColumnsSchema.parse(input)))
  );

  server.registerTool(
    "weeek_list_project_tasks",
    {
      title: "List Weeek project tasks",
      description: "Get Weeek tasks. Use projectId to list tasks in a project.",
      inputSchema: listTasksSchema
    },
    async (input) => toolResult(await client().listTasks(listTasksSchema.parse(input)))
  );

  server.registerTool(
    "weeek_get_task",
    {
      title: "Get Weeek task",
      description: "Get one Weeek task by ID.",
      inputSchema: getTaskSchema
    },
    async (input) => {
      const parsed = getTaskSchema.parse(input);
      return toolResult(await client().getTask(parsed.id));
    }
  );

  server.registerTool(
    "weeek_delete_task",
    {
      title: "Delete Weeek task",
      description: "Delete one Weeek task by ID.",
      inputSchema: getTaskSchema
    },
    async (input) => {
      const parsed = getTaskSchema.parse(input);
      return toolResult(await client().deleteTask(parsed.id));
    }
  );

  server.registerTool(
    "weeek_create_task",
    {
      title: "Create Weeek task",
      description: "Create a new task in a Weeek project.",
      inputSchema: createTaskSchema
    },
    async (input) => toolResult(await client().createTask(createTaskSchema.parse(input)))
  );

  server.registerTool(
    "weeek_create_subtask",
    {
      title: "Create Weeek subtask",
      description: "Create a subtask under an existing task. If projectId is omitted, it is inferred from the parent task.",
      inputSchema: createSubtaskSchema
    },
    async (input) => toolResult(await client().createSubtask(createSubtaskSchema.parse(input)))
  );

  server.registerTool(
    "weeek_update_task",
    {
      title: "Update Weeek task",
      description: "Update task title, description, dates, duration, type, priority, tags, or custom fields.",
      inputSchema: updateTaskSchema
    },
    async (input) => toolResult(await client().updateTask(updateTaskSchema.parse(input)))
  );

  server.registerTool(
    "weeek_move_task_column",
    {
      title: "Move Weeek task column",
      description: "Move a task to another board column.",
      inputSchema: moveTaskColumnSchema
    },
    async (input) => toolResult(await client().moveTaskColumn(moveTaskColumnSchema.parse(input)))
  );

  server.registerTool(
    "weeek_move_task_board",
    {
      title: "Move Weeek task board",
      description: "Add or move a task to a project board.",
      inputSchema: moveTaskBoardSchema
    },
    async (input) => toolResult(await client().moveTaskBoard(moveTaskBoardSchema.parse(input)))
  );

  server.registerTool(
    "weeek_move_task_project",
    {
      title: "Move Weeek task project",
      description: "Move a task from one project to another. Optionally place it in a target board column.",
      inputSchema: moveTaskProjectSchema
    },
    async (input) => toolResult(await client().moveTaskProject(moveTaskProjectSchema.parse(input)))
  );

  server.registerTool(
    "weeek_add_task_assignees",
    {
      title: "Add Weeek task assignees",
      description: "Add one or more assignees to a task.",
      inputSchema: taskAssigneesSchema
    },
    async (input) => toolResult(await client().addTaskAssignees(taskAssigneesSchema.parse(input)))
  );

  server.registerTool(
    "weeek_remove_task_assignees",
    {
      title: "Remove Weeek task assignees",
      description: "Remove one or more assignees from a task.",
      inputSchema: taskAssigneesSchema
    },
    async (input) => toolResult(await client().removeTaskAssignees(taskAssigneesSchema.parse(input)))
  );

  return server;
}

function client() {
  return new WeeekClient();
}

function toolResult(value: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(value, null, 2)
      }
    ]
  };
}

if (import.meta.main) {
  const server = createMcpServer();
  await server.connect(new StdioServerTransport());
}

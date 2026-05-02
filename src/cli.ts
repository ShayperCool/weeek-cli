#!/usr/bin/env bun
import { Command, Option } from "commander";
import { z } from "zod";
import { WeeekApiError, WeeekClient } from "./client.js";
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

export function createCli() {
  const program = new Command();

  program
    .name("weeek")
    .description("Bun-powered CLI for Weeek Public API")
    .version("0.1.0")
    .option("--token <token>", "Weeek API token. Defaults to WEEEK_TOKEN.")
    .option("--pretty", "Print indented JSON output.");

  const projects = program.command("projects").description("Manage Weeek projects");
  projects
    .command("list")
    .description("List projects")
    .action(async () => run(program, (client) => client.listProjects()));

  projects
    .command("create")
    .description("Create a project")
    .requiredOption("--name <name>", "Project name")
    .option("--description <description>", "Project description")
    .addOption(new Option("--private <boolean>", "Whether the project is private").argParser(parseBoolean).default(false))
    .option("--portfolio-id <id>", "Portfolio ID", parseInteger)
    .option("--logo <path>", "Project logo path or URL")
    .action(async (options) =>
      run(program, (client) =>
        client.createProject(
          createProjectSchema.parse({
            name: options.name,
            description: options.description,
            isPrivate: options.private,
            portfolioId: options.portfolioId,
            logo: options.logo
          })
        )
      )
    );

  program
    .command("members")
    .description("Manage workspace members")
    .command("list")
    .description("List workspace members")
    .action(async () => run(program, (client) => client.listMembers()));

  const boards = program.command("boards").description("Manage project boards");

  boards
    .command("list")
    .description("List boards")
    .option("--project-id <id>", "Project ID", parseInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.listBoards(
          listBoardsSchema.parse({
            projectId: options.projectId
          })
        )
      )
    );

  boards
    .command("create")
    .description("Create a board in a project")
    .requiredOption("--project-id <id>", "Project ID", parseInteger)
    .requiredOption("--name <name>", "Board name")
    .action(async (options) =>
      run(program, (client) =>
        client.createBoard(
          createBoardSchema.parse({
            projectId: options.projectId,
            name: options.name
          })
        )
      )
    );

  program
    .command("columns")
    .description("Manage board columns")
    .command("list")
    .description("List board columns")
    .option("--board-id <id>", "Board ID", parseInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.listBoardColumns(
          listBoardColumnsSchema.parse({
            boardId: options.boardId
          })
        )
      )
    );

  const tasks = program.command("tasks").description("Manage Weeek tasks");
  tasks
    .command("list")
    .description("List tasks")
    .option("--project-id <id>", "Project ID", parseInteger)
    .option("--board-id <id>", "Board ID", parseInteger)
    .option("--column-id <id>", "Board column ID", parseInteger)
    .addOption(new Option("--completed <boolean>", "Filter completed tasks").argParser(parseBoolean))
    .option("--search <query>", "Search in task title and description")
    .option("--limit <count>", "Items per page", parseInteger)
    .option("--offset <count>", "Pagination offset", parseInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.listTasks(
          listTasksSchema.parse({
            projectId: options.projectId,
            boardId: options.boardId,
            boardColumnId: options.columnId,
            completed: options.completed,
            search: options.search,
            perPage: options.limit,
            offset: options.offset
          })
        )
      )
    );

  tasks
    .command("get")
    .description("Get one task")
    .requiredOption("--id <id>", "Task ID", parseInteger)
    .action(async (options) =>
      run(program, (client) => client.getTask(getTaskSchema.parse({ id: options.id }).id))
    );

  tasks
    .command("delete")
    .description("Delete a task")
    .requiredOption("--id <id>", "Task ID", parseInteger)
    .action(async (options) =>
      run(program, (client) => client.deleteTask(getTaskSchema.parse({ id: options.id }).id))
    );

  tasks
    .command("create")
    .description("Create a task in a project")
    .requiredOption("--project-id <id>", "Project ID", parseInteger)
    .requiredOption("--title <title>", "Task title")
    .option("--description <description>", "Task description")
    .option("--board-id <id>", "Board ID", parseInteger)
    .option("--column-id <id>", "Board column ID", parseInteger)
    .option("--assignee <uuid>", "Assignee UUID. Can be repeated.", collectValues, [])
    .option("--due-date <date>", "Due date in YYYY-MM-DD")
    .option("--due-datetime <datetime>", "Due datetime in ISO 8601")
    .option("--type <type>", "Task type: action, meet, call", "action")
    .option("--priority <priority>", "Priority: 0, 1, 2, 3", parseNullableInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.createTask(
          createTaskSchema.parse({
            projectId: options.projectId,
            title: options.title,
            description: options.description,
            boardId: options.boardId,
            boardColumnId: options.columnId,
            assignees: options.assignee,
            dueDate: options.dueDate,
            dueDateTime: options.dueDatetime,
            type: options.type,
            priority: options.priority
          })
        )
      )
    );

  tasks
    .command("subtask-create")
    .description("Create a subtask under an existing task")
    .requiredOption("--parent-id <id>", "Parent task ID", parseInteger)
    .requiredOption("--title <title>", "Subtask title")
    .option("--project-id <id>", "Project ID. Defaults to parent task project.", parseInteger)
    .option("--description <description>", "Subtask description")
    .option("--board-id <id>", "Board ID", parseInteger)
    .option("--column-id <id>", "Board column ID. Defaults to parent task column when available.", parseInteger)
    .option("--assignee <uuid>", "Assignee UUID. Can be repeated.", collectValues, [])
    .option("--due-date <date>", "Due date in YYYY-MM-DD")
    .option("--due-datetime <datetime>", "Due datetime in ISO 8601")
    .option("--type <type>", "Task type: action, meet, call", "action")
    .option("--priority <priority>", "Priority: 0, 1, 2, 3", parseNullableInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.createSubtask(
          createSubtaskSchema.parse({
            parentId: options.parentId,
            projectId: options.projectId,
            title: options.title,
            description: options.description,
            boardId: options.boardId,
            boardColumnId: options.columnId,
            assignees: options.assignee,
            dueDate: options.dueDate,
            dueDateTime: options.dueDatetime,
            type: options.type,
            priority: options.priority
          })
        )
      )
    );

  tasks
    .command("update")
    .description("Update a task")
    .requiredOption("--id <id>", "Task ID", parseInteger)
    .option("--title <title>", "Task title")
    .option("--description <description>", "Task description")
    .option("--priority <priority>", "Priority: 0, 1, 2, 3, or null", parseNullableInteger)
    .option("--type <type>", "Task type: action, meet, call, or null", parseNullableString)
    .option("--start-date <date>", "Start date in YYYY-MM-DD")
    .option("--due-date <date>", "Due date in YYYY-MM-DD")
    .option("--start-datetime <datetime>", "Start datetime in ISO 8601")
    .option("--due-datetime <datetime>", "Due datetime in ISO 8601")
    .option("--duration <minutes>", "Estimate in minutes, or null", parseNullableInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.updateTask(
          updateTaskSchema.parse({
            id: options.id,
            title: options.title,
            description: options.description,
            priority: options.priority,
            type: options.type,
            startDate: options.startDate,
            dueDate: options.dueDate,
            startDateTime: options.startDatetime,
            dueDateTime: options.dueDatetime,
            duration: options.duration
          })
        )
      )
    );

  tasks
    .command("move")
    .description("Move a task to another board column")
    .requiredOption("--id <id>", "Task ID", parseInteger)
    .requiredOption("--column-id <id>", "Target board column ID", parseInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.moveTaskColumn(
          moveTaskColumnSchema.parse({
            id: options.id,
            boardColumnId: options.columnId
          })
        )
      )
    );

  tasks
    .command("move-board")
    .description("Add or move a task to a project board")
    .requiredOption("--id <id>", "Task ID", parseInteger)
    .requiredOption("--board-id <id>", "Target board ID", parseInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.moveTaskBoard(
          moveTaskBoardSchema.parse({
            id: options.id,
            boardId: options.boardId
          })
        )
      )
    );

  tasks
    .command("move-project")
    .description("Move a task from one project to another")
    .requiredOption("--id <id>", "Task ID", parseInteger)
    .requiredOption("--from-project-id <id>", "Source project ID", parseInteger)
    .requiredOption("--to-project-id <id>", "Target project ID", parseInteger)
    .option("--column-id <id>", "Target board column ID", parseInteger)
    .option("--after <task-id>", "Place after task ID in target project/column", parseInteger)
    .option("--before <task-id>", "Place before task ID in target project/column", parseInteger)
    .action(async (options) =>
      run(program, (client) =>
        client.moveTaskProject(
          moveTaskProjectSchema.parse({
            id: options.id,
            fromProjectId: options.fromProjectId,
            toProjectId: options.toProjectId,
            boardColumnId: options.columnId,
            after: options.after,
            before: options.before
          })
        )
      )
    );

  const assignees = tasks.command("assignees").description("Manage task assignees");
  assignees
    .command("add")
    .description("Add assignees to a task")
    .requiredOption("--id <id>", "Task ID", parseInteger)
    .requiredOption("--assignee <uuid>", "Assignee UUID. Can be repeated.", collectValues, [])
    .action(async (options) =>
      run(program, (client) =>
        client.addTaskAssignees(
          taskAssigneesSchema.parse({
            id: options.id,
            assignees: options.assignee
          })
        )
      )
    );

  assignees
    .command("remove")
    .description("Remove assignees from a task")
    .requiredOption("--id <id>", "Task ID", parseInteger)
    .requiredOption("--assignee <uuid>", "Assignee UUID. Can be repeated.", collectValues, [])
    .action(async (options) =>
      run(program, (client) =>
        client.removeTaskAssignees(
          taskAssigneesSchema.parse({
            id: options.id,
            assignees: options.assignee
          })
        )
      )
    );

  return program;
}

async function run(program: Command, action: (client: WeeekClient) => Promise<unknown>) {
  try {
    const output = await action(new WeeekClient({ token: program.opts().token }));
    printJson(output, Boolean(program.opts().pretty));
  } catch (error) {
    printError(error);
    process.exitCode = 1;
  }
}

function printJson(value: unknown, pretty: boolean) {
  console.log(JSON.stringify(value, null, pretty ? 2 : 0));
}

function printError(error: unknown) {
  if (error instanceof WeeekApiError) {
    console.error(JSON.stringify({ error: error.message, status: error.status, payload: error.payload }, null, 2));
    return;
  }

  if (error instanceof z.ZodError) {
    console.error(JSON.stringify({ error: "Invalid input", issues: error.issues }, null, 2));
    return;
  }

  console.error(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }, null, 2));
}

function parseInteger(value: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) throw new Error(`Expected integer, got ${value}`);
  return parsed;
}

function parseNullableInteger(value: string): number | null {
  if (value === "null") return null;
  return parseInteger(value);
}

function parseNullableString(value: string): string | null {
  return value === "null" ? null : value;
}

function parseBoolean(value: string): boolean {
  if (["1", "true", "yes"].includes(value.toLowerCase())) return true;
  if (["0", "false", "no"].includes(value.toLowerCase())) return false;
  throw new Error(`Expected boolean, got ${value}`);
}

function collectValues(value: string, previous: string[]): string[] {
  return [...previous, value];
}

if (import.meta.main) {
  await createCli().parseAsync(Bun.argv);
}

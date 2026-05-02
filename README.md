# Weeek CLI + MCP Server

TypeScript CLI and stdio MCP server for the Weeek Public API, designed to run with Bun.

## Setup

```sh
bun install
export WEEEK_TOKEN="your-weeek-api-token"
bun run build
```

The token can also be passed to CLI calls with `--token`, but using `WEEEK_TOKEN` is preferred.

## CLI

```sh
bun run weeek projects list --pretty
bun run weeek projects create --name "New project" --description "Project notes" --private false
bun run weeek members list
bun run weeek boards list --project-id 123
bun run weeek boards create --project-id 123 --name "Sprint board"
bun run weeek columns list --board-id 456
bun run weeek tasks list --project-id 123 --pretty
bun run weeek tasks create --project-id 123 --board-id 456 --column-id 789 --title "Ship feature" --description "Details" --assignee user-uuid --due-date 2026-05-10
bun run weeek tasks subtask-create --parent-id 789 --title "Write tests"
bun run weeek tasks update --id 789 --title "Updated title" --description "Updated details"
bun run weeek tasks delete --id 789
bun run weeek tasks move --id 789 --column-id 457
bun run weeek tasks move-board --id 789 --board-id 456
bun run weeek tasks move-project --id 789 --from-project-id 123 --to-project-id 124 --column-id 790
bun run weeek tasks assignees add --id 789 --assignee user-uuid
bun run weeek tasks assignees remove --id 789 --assignee user-uuid
```

After `bun run build`, installed bins are `weeek` and `weeek-mcp`.

## MCP

Run the stdio MCP server:

```sh
WEEEK_TOKEN="your-weeek-api-token" bun run weeek-mcp
```

The server exposes project, member, board, column, task, move, update, and assignee tools.

## Development

```sh
bun run typecheck
bun test
bun run build
```

import { z } from "zod";

export const taskTypeSchema = z.enum(["action", "meet", "call"]);
export const prioritySchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

export const intIdSchema = z.coerce.number().int().positive();
export const optionalIntIdSchema = z.coerce.number().int().positive().optional();

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date");

export const isoDateTimeSchema = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Expected ISO 8601 datetime");

export const createProjectSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  isPrivate: z.boolean().default(false),
  portfolioId: optionalIntIdSchema,
  logo: z.string().nullable().optional()
});

export const listBoardsSchema = z.object({
  projectId: optionalIntIdSchema
});

export const createBoardSchema = z.object({
  name: z.string().min(1),
  projectId: intIdSchema
});

export const listBoardColumnsSchema = z.object({
  boardId: optionalIntIdSchema
});

export const listTasksSchema = z.object({
  projectId: optionalIntIdSchema,
  boardId: optionalIntIdSchema,
  boardColumnId: optionalIntIdSchema,
  completed: z.boolean().optional(),
  search: z.string().min(1).optional(),
  perPage: z.coerce.number().int().positive().optional(),
  offset: z.coerce.number().int().nonnegative().optional()
});

export const getTaskSchema = z.object({
  id: intIdSchema
});

export const createTaskSchema = z
  .object({
    projectId: intIdSchema,
    parentId: optionalIntIdSchema,
    title: z.string().min(1),
    description: z.string().nullable().optional(),
    boardId: optionalIntIdSchema,
    boardColumnId: optionalIntIdSchema,
    assignees: z.array(z.string().min(1)).default([]),
    type: taskTypeSchema.default("action"),
    priority: prioritySchema.nullable().optional(),
    dueDate: dateSchema.optional(),
    dueDateTime: isoDateTimeSchema.optional(),
    customFields: z.record(z.string(), z.unknown()).optional()
  })
  .refine((value) => !(value.dueDate && value.dueDateTime), {
    message: "dueDate cannot be combined with dueDateTime",
    path: ["dueDateTime"]
  });

export const createSubtaskSchema = z
  .object({
    parentId: intIdSchema,
    projectId: optionalIntIdSchema,
    title: z.string().min(1),
    description: z.string().nullable().optional(),
    boardId: optionalIntIdSchema,
    boardColumnId: optionalIntIdSchema,
    assignees: z.array(z.string().min(1)).default([]),
    type: taskTypeSchema.default("action"),
    priority: prioritySchema.nullable().optional(),
    dueDate: dateSchema.optional(),
    dueDateTime: isoDateTimeSchema.optional(),
    customFields: z.record(z.string(), z.unknown()).optional()
  })
  .refine((value) => !(value.dueDate && value.dueDateTime), {
    message: "dueDate cannot be combined with dueDateTime",
    path: ["dueDateTime"]
  });

export const updateTaskSchema = z
  .object({
    id: intIdSchema,
    title: z.string().min(1).nullable().optional(),
    description: z.string().nullable().optional(),
    priority: prioritySchema.nullable().optional(),
    type: taskTypeSchema.nullable().optional(),
    startDate: dateSchema.optional(),
    dueDate: dateSchema.optional(),
    startDateTime: isoDateTimeSchema.optional(),
    dueDateTime: isoDateTimeSchema.optional(),
    duration: z.coerce.number().int().positive().nullable().optional(),
    tags: z.array(z.coerce.number().int().positive()).optional(),
    customFields: z.record(z.string(), z.unknown()).optional()
  })
  .refine((value) => !(value.startDate && value.startDateTime), {
    message: "startDate cannot be combined with startDateTime",
    path: ["startDateTime"]
  })
  .refine((value) => !(value.dueDate && value.dueDateTime), {
    message: "dueDate cannot be combined with dueDateTime",
    path: ["dueDateTime"]
  })
  .refine((value) => !(value.startDate && value.dueDateTime), {
    message: "startDate cannot be combined with dueDateTime",
    path: ["dueDateTime"]
  })
  .refine((value) => !(value.dueDate && value.startDateTime), {
    message: "dueDate cannot be combined with startDateTime",
    path: ["startDateTime"]
  });

export const moveTaskColumnSchema = z.object({
  id: intIdSchema,
  boardColumnId: intIdSchema
});

export const moveTaskBoardSchema = z.object({
  id: intIdSchema,
  boardId: intIdSchema
});

export const moveTaskProjectSchema = z.object({
  id: intIdSchema,
  fromProjectId: intIdSchema,
  toProjectId: intIdSchema,
  boardColumnId: optionalIntIdSchema,
  after: optionalIntIdSchema,
  before: optionalIntIdSchema
});

export const taskAssigneesSchema = z.object({
  id: intIdSchema,
  assignees: z.array(z.string().min(1)).min(1)
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type ListBoardsInput = z.infer<typeof listBoardsSchema>;
export type CreateBoardInput = z.infer<typeof createBoardSchema>;
export type ListBoardColumnsInput = z.infer<typeof listBoardColumnsSchema>;
export type ListTasksInput = z.infer<typeof listTasksSchema>;
export type GetTaskInput = z.infer<typeof getTaskSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type CreateSubtaskInput = z.infer<typeof createSubtaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskColumnInput = z.infer<typeof moveTaskColumnSchema>;
export type MoveTaskBoardInput = z.infer<typeof moveTaskBoardSchema>;
export type MoveTaskProjectInput = z.infer<typeof moveTaskProjectSchema>;
export type TaskAssigneesInput = z.infer<typeof taskAssigneesSchema>;

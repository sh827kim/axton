import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { and, asc, desc, eq } from "drizzle-orm";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { ulid } from "ulid";
import type {
  CreateTaskInput,
  CreateWorkspaceInput,
  Task,
  TaskStatus,
  TaskUpdate,
  UpdateSource,
  UpdateTaskInput,
  Workspace,
  WorkspaceWithSummary,
} from "@axton/shared-types";
import { taskUpdates, tasks, workspaces } from "./schema";

export * from "./schema";

export type AxtonDatabase = BetterSQLite3Database<{
  taskUpdates: typeof taskUpdates;
  tasks: typeof tasks;
  workspaces: typeof workspaces;
}>;

export interface DatabaseContext {
  db: AxtonDatabase;
  dbPath: string;
  sqlite: Database.Database;
}

export interface ResolveDatabasePathOptions {
  dbPath?: string;
  homeDir?: string;
}

export function resolveDatabasePath(
  options: ResolveDatabasePathOptions = {},
): string {
  if (options.dbPath) {
    return options.dbPath;
  }

  if (process.env.AXTON_DB_PATH) {
    return process.env.AXTON_DB_PATH;
  }

  const homeDir = options.homeDir ?? os.homedir();
  return path.join(homeDir, ".axton", "data.db");
}

export function createDatabase(
  options: ResolveDatabasePathOptions = {},
): DatabaseContext {
  const dbPath = resolveDatabasePath(options);
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const sqlite = new Database(dbPath);
  bootstrapDatabase(sqlite);

  return {
    sqlite,
    dbPath,
    db: drizzle(sqlite, {
      schema: {
        taskUpdates,
        tasks,
        workspaces,
      },
    }),
  };
}

export function bootstrapDatabase(sqlite: Database.Database): void {
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS workspaces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL,
      priority TEXT NOT NULL,
      goal TEXT,
      progress INTEGER NOT NULL DEFAULT 0,
      assignee TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS tasks_workspace_status_sort_idx
      ON tasks(workspace_id, status, sort_order);

    CREATE TABLE IF NOT EXISTS task_updates (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      field TEXT NOT NULL,
      old_value TEXT,
      new_value TEXT,
      source TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS task_updates_task_created_at_idx
      ON task_updates(task_id, created_at);
  `);
}

export function closeDatabase(context: DatabaseContext): void {
  context.sqlite.close();
}

export function listWorkspaces(context: DatabaseContext): WorkspaceWithSummary[] {
  return context.db
    .select()
    .from(workspaces)
    .orderBy(asc(workspaces.name))
    .all()
    .map((workspaceRow) => {
      const taskRows = context.db
        .select({
          progress: tasks.progress,
          status: tasks.status,
        })
        .from(tasks)
        .where(eq(tasks.workspaceId, workspaceRow.id))
        .all();

      const summary = buildWorkspaceSummary(taskRows);
      return {
        ...mapWorkspace(workspaceRow),
        ...summary,
      };
    });
}

export function createWorkspace(
  context: DatabaseContext,
  input: CreateWorkspaceInput,
): Workspace {
  const now = new Date().toISOString();
  const id = ulid();

  context.db
    .insert(workspaces)
    .values({
      id,
      name: input.name,
      description: input.description ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  const created = context.db
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, id))
    .get();

  if (!created) {
    throw new Error("워크스페이스 생성 후 조회에 실패했습니다.");
  }

  return mapWorkspace(created);
}

export function findWorkspaceByName(
  context: DatabaseContext,
  name: string,
): Workspace | null {
  const workspace = context.db
    .select()
    .from(workspaces)
    .where(eq(workspaces.name, name))
    .get();

  return workspace ? mapWorkspace(workspace) : null;
}

export function listTasksByWorkspace(
  context: DatabaseContext,
  workspaceId: string,
): Task[] {
  return context.db
    .select()
    .from(tasks)
    .where(eq(tasks.workspaceId, workspaceId))
    .orderBy(asc(tasks.status), asc(tasks.sortOrder), asc(tasks.createdAt))
    .all()
    .map(mapTask);
}

export function createTask(
  context: DatabaseContext,
  workspaceId: string,
  input: CreateTaskInput,
  source: UpdateSource = "api",
): Task {
  const workspace = context.db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get();

  if (!workspace) {
    throw new Error("존재하지 않는 워크스페이스입니다.");
  }

  const now = new Date().toISOString();
  const id = ulid();
  const sortOrder = getNextSortOrder(context, workspaceId, input.status);

  context.db
    .insert(tasks)
    .values({
      id,
      workspaceId,
      title: input.title,
      description: input.description ?? null,
      status: input.status,
      priority: input.priority,
      goal: input.goal ?? null,
      progress: 0,
      assignee: input.assignee ?? null,
      sortOrder,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  const created = context.db
    .select()
    .from(tasks)
    .where(eq(tasks.id, id))
    .get();

  if (!created) {
    throw new Error("작업 생성 후 조회에 실패했습니다.");
  }

  insertTaskUpdates(context, id, now, source, [
    ["title", null, input.title],
    ["status", null, input.status],
    ["priority", null, input.priority],
  ]);

  return mapTask(created);
}

export function updateTask(
  context: DatabaseContext,
  taskId: string,
  input: UpdateTaskInput,
  source: UpdateSource = "api",
): Task | null {
  const existing = context.db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .get();

  if (!existing) {
    return null;
  }

  const nextStatus = input.status ?? existing.status;
  const now = new Date().toISOString();
  const nextSortOrder =
    input.status && input.status !== existing.status
      ? getNextSortOrder(context, existing.workspaceId, input.status)
      : existing.sortOrder;

  const nextTask = {
    title: input.title ?? existing.title,
    description:
      input.description === undefined ? existing.description : input.description,
    status: nextStatus,
    priority: input.priority ?? existing.priority,
    goal: input.goal === undefined ? existing.goal : input.goal,
    progress: input.progress ?? existing.progress,
    assignee: input.assignee === undefined ? existing.assignee : input.assignee,
    sortOrder: nextSortOrder,
    updatedAt: now,
  };

  context.db
    .update(tasks)
    .set(nextTask)
    .where(eq(tasks.id, taskId))
    .run();

  const changedFields = collectChangedFields(existing, nextTask);
  if (changedFields.length > 0) {
    insertTaskUpdates(context, taskId, now, source, changedFields);
  }

  const updated = context.db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .get();

  return updated ? mapTask(updated) : null;
}

export function listTaskUpdates(
  context: DatabaseContext,
  taskId: string,
): TaskUpdate[] {
  return context.db
    .select()
    .from(taskUpdates)
    .where(eq(taskUpdates.taskId, taskId))
    .orderBy(desc(taskUpdates.createdAt))
    .all()
    .map((row) => ({
      id: row.id,
      taskId: row.taskId,
      field: row.field,
      oldValue: row.oldValue,
      newValue: row.newValue,
      source: row.source as UpdateSource,
      createdAt: row.createdAt,
    }));
}

export function buildWorkspaceSummary(
  taskRows: Array<{ progress: number; status: string }>,
): Pick<WorkspaceWithSummary, "taskCount" | "completedCount" | "overallProgress"> {
  const taskCount = taskRows.length;
  const completedCount = taskRows.filter((task) => task.status === "done").length;
  const totalProgress = taskRows.reduce((sum, task) => sum + task.progress, 0);

  return {
    taskCount,
    completedCount,
    overallProgress: taskCount === 0 ? 0 : Math.round(totalProgress / taskCount),
  };
}

function getNextSortOrder(
  context: DatabaseContext,
  workspaceId: string,
  status: string,
): number {
  const lastTask = context.db
    .select({ sortOrder: tasks.sortOrder })
    .from(tasks)
    .where(and(eq(tasks.workspaceId, workspaceId), eq(tasks.status, status)))
    .orderBy(desc(tasks.sortOrder))
    .limit(1)
    .get();

  return lastTask ? lastTask.sortOrder + 1 : 0;
}

function collectChangedFields(
  existing: typeof tasks.$inferSelect,
  nextTask: {
    assignee: string | null;
    description: string | null;
    goal: string | null;
    priority: string;
    progress: number;
    sortOrder: number;
    status: string;
    title: string;
    updatedAt: string;
  },
): Array<[string, string | null, string | null]> {
  const pairs: Array<[string, string | null, string | null]> = [];
  const candidates: Array<keyof typeof nextTask> = [
    "title",
    "description",
    "status",
    "priority",
    "goal",
    "progress",
    "assignee",
    "sortOrder",
  ];

  for (const field of candidates) {
    const before = normalizeValue(existing[field as keyof typeof existing]);
    const after = normalizeValue(nextTask[field]);

    if (before !== after) {
      pairs.push([String(field), before, after]);
    }
  }

  return pairs;
}

function insertTaskUpdates(
  context: DatabaseContext,
  taskId: string,
  createdAt: string,
  source: UpdateSource,
  changes: Array<[string, string | null, string | null]>,
): void {
  if (changes.length === 0) {
    return;
  }

  context.db
    .insert(taskUpdates)
    .values(
      changes.map(([field, oldValue, newValue]) => ({
        id: ulid(),
        taskId,
        field,
        oldValue,
        newValue,
        source,
        createdAt,
      })),
    )
    .run();
}

function normalizeValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  return String(value);
}

function mapWorkspace(row: typeof workspaces.$inferSelect): Workspace {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapTask(row: typeof tasks.$inferSelect): Task {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    description: row.description,
    status: row.status as TaskStatus,
    priority: row.priority as Task["priority"],
    goal: row.goal,
    progress: row.progress,
    assignee: row.assignee,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

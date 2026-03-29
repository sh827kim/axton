import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status").notNull(),
    priority: text("priority").notNull(),
    goal: text("goal"),
    progress: integer("progress").notNull().default(0),
    assignee: text("assignee"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    workspaceStatusSortIdx: index("tasks_workspace_status_sort_idx").on(
      table.workspaceId,
      table.status,
      table.sortOrder,
    ),
  }),
);

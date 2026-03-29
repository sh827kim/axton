import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const taskUpdates = sqliteTable(
  "task_updates",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id").notNull(),
    field: text("field").notNull(),
    oldValue: text("old_value"),
    newValue: text("new_value"),
    source: text("source").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    taskCreatedAtIdx: index("task_updates_task_created_at_idx").on(
      table.taskId,
      table.createdAt,
    ),
  }),
);

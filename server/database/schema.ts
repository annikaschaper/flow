import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const todos = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  taskType: text("task_type", {
    enum: ["small", "big"],
  })
    .notNull()
    .default("small"),
  notes: text("notes", { mode: "json" }).$type<string[]>(),
  status: text("status", {
    enum: ["pending", "in_progress", "completed", "rescheduled"],
  })
    .notNull()
    .default("pending"),
  estimatedMinutes: integer("estimated_minutes"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  scheduledDate: text("scheduled_date").notNull(),
});

export const subtasks = sqliteTable("subtasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  todoId: integer("todo_id")
    .notNull()
    .references(() => todos.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  order: integer("order").notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull(),
  status: text("status", {
    enum: ["pending", "in_progress", "completed", "rescheduled"],
  })
    .notNull()
    .default("pending"),
  rescheduleReason: text("reschedule_reason", {
    enum: ["low_motivation", "not_able_to_complete"],
  }),
  rescheduledTo: text("rescheduled_to"),
});

export const deletedTodos = sqliteTable("deleted_todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  originalTodoId: integer("original_todo_id").notNull(),
  title: text("title").notNull(),
  taskType: text("task_type", {
    enum: ["small", "big"],
  })
    .notNull()
    .default("small"),
  notes: text("notes", { mode: "json" }).$type<string[]>(),
  estimatedMinutes: integer("estimated_minutes"),
  scheduledDate: text("scheduled_date").notNull(),
  deletedAt: integer("deleted_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const deletedSubtasks = sqliteTable("deleted_subtasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  deletedTodoId: integer("deleted_todo_id")
    .notNull()
    .references(() => deletedTodos.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  order: integer("order").notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull(),
  status: text("status", {
    enum: ["pending", "in_progress", "completed", "rescheduled"],
  })
    .notNull()
    .default("pending"),
});

export const fixedBlocks = sqliteTable("fixed_blocks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  label: text("label").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  days: text("days", { mode: "json" }).notNull().$type<string[]>(),
});

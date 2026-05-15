import { db } from "../database";
import { todos, subtasks } from "../database/schema";
import { eq, or } from "drizzle-orm";

export default defineEventHandler(async () => {
  await db
    .update(subtasks)
    .set({ status: "pending" })
    .where(eq(subtasks.status, "in_progress"));

  const allTodos = await db
    .select()
    .from(todos)
    .where(or(eq(todos.status, "pending"), eq(todos.status, "in_progress")));

  const result = await Promise.all(
    allTodos.map(async (todo) => {
      const todoSubtasks = await db
        .select()
        .from(subtasks)
        .where(eq(subtasks.todoId, todo.id))
        .orderBy(subtasks.order);
      return { ...todo, subtasks: todoSubtasks };
    })
  );

  return result;
});

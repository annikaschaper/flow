import { db } from "../../database";
import { todos, subtasks, deletedTodos, deletedSubtasks } from "../../database/schema";
import { eq, and, not, exists, inArray, or, lt } from "drizzle-orm";

export default defineEventHandler(async () => {
  const doneTodos = await db
    .select({ id: todos.id })
    .from(todos)
    .where(
      and(
        exists(
          db.select({ id: subtasks.id }).from(subtasks).where(eq(subtasks.todoId, todos.id))
        ),
        not(
          exists(
            db
              .select({ id: subtasks.id })
              .from(subtasks)
              .where(
                and(
                  eq(subtasks.todoId, todos.id),
                  not(or(eq(subtasks.status, "completed"), eq(subtasks.status, "rescheduled")))
                )
              )
          )
        )
      )
    );

  const ids = doneTodos.map((t) => t.id);

  if (ids.length === 0) {
    return { success: true, deleted: 0 };
  }

  for (const todoId of ids) {
    const [todo] = await db.select().from(todos).where(eq(todos.id, todoId));
    if (!todo) continue;

    const todoSubtasks = await db
      .select()
      .from(subtasks)
      .where(eq(subtasks.todoId, todoId));

    const deletedTodo = await db
      .insert(deletedTodos)
      .values({
        originalTodoId: todo.id,
        title: todo.title,
        taskType: todo.taskType,
        notes: todo.notes,
        estimatedMinutes: todo.estimatedMinutes,
        scheduledDate: todo.scheduledDate,
      })
      .returning();

    if (todoSubtasks.length > 0 && deletedTodo[0]) {
      await db.insert(deletedSubtasks).values(
        todoSubtasks.map((s) => ({
          deletedTodoId: deletedTodo[0]!.id,
          title: s.title,
          order: s.order,
          estimatedMinutes: s.estimatedMinutes,
          status: s.status,
        }))
      );
    }
  }

  await db.delete(subtasks).where(inArray(subtasks.todoId, ids));
  await db.delete(todos).where(inArray(todos.id, ids));

  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  const cutoff = Math.floor(threeDaysAgo.getTime() / 1000);
  await db.delete(deletedTodos).where(lt(deletedTodos.deletedAt, new Date(cutoff * 1000)));

  return { success: true, deleted: ids.length };
});

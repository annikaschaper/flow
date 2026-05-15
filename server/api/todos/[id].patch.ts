import { db } from "../../database";
import { todos } from "../../database/schema";
import { eq } from "drizzle-orm";

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, "id"));
  const body = await readBody(event);

  const updates: Record<string, unknown> = {};

  if (body.status) updates.status = body.status;
  if (body.scheduledDate) updates.scheduledDate = body.scheduledDate;

  const [updated] = await db
    .update(todos)
    .set(updates)
    .where(eq(todos.id, id))
    .returning();

  return updated;
});

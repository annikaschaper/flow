import { db } from "../../database";
import { subtasks } from "../../database/schema";
import { eq } from "drizzle-orm";

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, "id"));
  const body = await readBody(event);

  const updates: Record<string, unknown> = {};

  if (body.status) updates.status = body.status;
  if (body.rescheduleReason) updates.rescheduleReason = body.rescheduleReason;
  if (body.rescheduledTo) updates.rescheduledTo = body.rescheduledTo;

  const [updated] = await db
    .update(subtasks)
    .set(updates)
    .where(eq(subtasks.id, id))
    .returning();

  return updated;
});

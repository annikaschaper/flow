import { db } from "../database";
import { fixedBlocks } from "../database/schema";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  const [block] = await db
    .insert(fixedBlocks)
    .values({
      label: body.label,
      startTime: body.startTime,
      endTime: body.endTime,
      days: body.days,
    })
    .returning();

  return block;
});

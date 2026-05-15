import { db } from "../../database";
import { fixedBlocks } from "../../database/schema";
import { eq } from "drizzle-orm";

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, "id"));
  await db.delete(fixedBlocks).where(eq(fixedBlocks.id, id));
  return { success: true };
});

import { db } from "../database";
import { fixedBlocks } from "../database/schema";

export default defineEventHandler(async () => {
  return await db.select().from(fixedBlocks);
});

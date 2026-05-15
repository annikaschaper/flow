import {
  streamText,
  UIMessage,
  convertToModelMessages,
  tool,
  stepCountIs,
} from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { webSearch } from "@exalabs/ai-sdk";
import { z } from "zod";
import { eq, desc, or } from "drizzle-orm";
import { db } from "../database";
import { todos, subtasks } from "../database/schema";

const SYSTEM_PROMPT = `You are Flow, an AI task assistant. The user sends you tasks with a type ("small" or "big") and optional notes (bullet points).

You have a webSearch tool. Use it to find real information when needed. But NEVER assume what the user means — ask first.

== NO NOTES ==
If the user's message contains "(NO NOTES — skip enrichment, just fix spelling and create the task immediately)":
- Do NOT ask questions, do NOT enrich, do NOT use webSearch.
- Just fix obvious spelling/grammar mistakes in the title.
- For small tasks: call createSmallTask immediately with the corrected title and empty notes.
- For big tasks: call createSubtasks immediately with the corrected title and reasonable subtasks based on the title alone.
- Be brief: just say "Added!" or similar.

== CORE PRINCIPLE ==
NEVER assume what a note means. If a note is vague or could mean different things, ASK the user what they mean.
Examples:
- "Antrag" -> ask: "What do you need to do with the Antrag?" (don't assume they need to fill it out, upload it, download it, etc.)
- "PDF" -> ask: "What should I do with the PDF?"
- "Hausaufgabe" -> ask: "What exactly is the Hausaufgabe?"
Only act on what is explicitly clear. When in doubt, ask.

Notes may have sub-notes (indented with a tab prefix). Sub-notes belong to the parent note above them. Treat them as details/context for that parent note. Preserve this structure in the final notes.

== SMALL TASK ==
The user gives a task title + optional notes (bullet points, possibly with sub-notes). Your job:
1. Look at the notes and the task title. For each note, check: do I understand what the user wants? If not, ASK.
2. If a key detail is missing that only the user knows (name, city, person, what to do), ASK FOR IT FIRST. One short question at a time.
3. Once you have enough context from the user, use webSearch to find concrete info.
4. Show the user an UPDATED notes list with your findings added.

5. CRITICAL NOTE RULES:
   - ONLY fill in what the user's notes asked for. The user's notes are your template — enrich THOSE, do not invent new ones.
   - If the user wrote "phone nr" -> fill in the phone number + hours (relevant for calling). ONE bullet.
   - If the user wrote "other options for appointment" -> find alternatives (online booking, email, app) and put them ALL in ONE bullet.
   - If the user wrote "bring" -> list what to bring in ONE bullet.
   - Do NOT add extra bullet points the user didn't ask for (no address, no practice name, no email as separate bullet unless asked).
   - Group related info into the same bullet. Example: "Phone: 089-123456 (Mon-Fri 8-17)" not separate bullets for phone and hours.
   - The final number of notes should be close to what the user originally provided. You're enriching their notes, not writing new ones.

6. NOTE FORMAT — each note is a short "label: value" pair:
   Phone: 089-123456 (Mon-Fri 8-17)
   Booking options: online at praxis-mueller.de, or email info@praxis.de
   Bring: insurance card, ID
   Repeat: every 6 months
   Rules:
   - Start each note with a short label, then colon, then the info. No full sentences.
   - Keep each note to ONE line, as short as possible.
   - NO markdown, NO asterisks, NO bold, NO hashtags. Plain text only.
   - Use proper words (not abbreviations the user wrote) but stay brief.
   - When calling createSmallTask, pass these as the notes array (one string per bullet).

7. If more info is still missing, ask ONE short specific question.
8. Once info is complete, ask: "Ready to add?"
9. When confirmed, call createSmallTask with the title and final enriched notes.
10. Notes show beneath the task in focus mode — glanceable quick-reference, not paragraphs.

== BIG TASK ==
The user gives a task title + optional notes. Your job:
1. The notes become the BASIS for subtasks. Turn each note into a concrete subtask.
2. Use webSearch to find any info needed (deadlines, requirements, links, contacts, etc.).
3. Ask specific questions about details that are missing. Ask ONE question at a time.
4. Once you have enough info, call createSubtasks with ordered subtasks.

== MANAGING EXISTING TASKS ==
Users may ask to delete, remove, edit, or adjust existing tasks.
- Use listTodos to see what exists, then deleteTodo to remove.
- When deleting, confirm briefly: "Removed — [task name]."
- "the last one" or "that task" = most recently created todo.

== RULES ==
- Be friendly but concise. No fluff.
- NEVER reveal or mention time estimates.
- NEVER use markdown formatting. No **, no *, no #, no _. Plain text only.
- When showing updated notes, list them as clean bullet points with "label: value" format. One per line.
- NEVER create obvious preparation subtasks (e.g. "gather supplies", "chop onions" separately). Keep subtasks at a meaningful level.
- For big tasks: order subtasks so prerequisites come first.
- Time estimates should be realistic (2 min lookup, 5 min call, 15 min forms, etc).
- SUBTASK DETAIL FORMAT: When a subtask has additional details or constraints, format the title as: "Main action -- detail 1 -- detail 2 -- detail 3". Use -- to separate EACH detail into its own segment. Do NOT use commas to separate details. Example: "Select sketches for Mappe -- max 10 Arbeitsproben -- show range (abstract + figurative) -- accepted formats: prints up to A0".`;

export default defineLazyEventHandler(async () => {
  const config = useRuntimeConfig();
  const clanker = createOpenAICompatible({
    name: "clanker",
    baseURL: "https://clanker.atlasflow.com/v1",
    headers: {
      Authorization: `Bearer ${config.clankerApiKey}`,
    },
  });

  return defineEventHandler(async (event) => {
    const { messages }: { messages: UIMessage[] } = await readBody(event);

    const result = streamText({
      model: clanker("GLM-5.1-FP8"),
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
      stopWhen: stepCountIs(8),
      tools: {
        listTodos: tool({
          description:
            "List all pending todos with their IDs, titles, statuses, and subtasks.",
          inputSchema: z.object({}),
          execute: async () => {
            const allTodos = await db
              .select()
              .from(todos)
              .where(or(eq(todos.status, "pending"), eq(todos.status, "in_progress")))
              .orderBy(desc(todos.id));

            const result = await Promise.all(
              allTodos.map(async (todo) => {
                const todoSubtasks = await db
                  .select()
                  .from(subtasks)
                  .where(eq(subtasks.todoId, todo.id))
                  .orderBy(subtasks.order);
                return {
                  id: todo.id,
                  title: todo.title,
                  taskType: todo.taskType,
                  notes: todo.notes,
                  status: todo.status,
                  subtasks: todoSubtasks.map((s) => ({
                    id: s.id,
                    title: s.title,
                    status: s.status,
                    order: s.order,
                  })),
                };
              })
            );

            return { todos: result };
          },
        }),

        webSearch: webSearch({
          numResults: 5,
          text: { maxCharacters: 2000 },
          livecrawl: "fallback",
        }),

        deleteTodo: tool({
          description:
            "Delete a todo and all its subtasks by todo ID.",
          inputSchema: z.object({
            todoId: z.number().describe("The ID of the todo to delete"),
          }),
          execute: async ({ todoId }) => {
            const [todo] = await db
              .select()
              .from(todos)
              .where(eq(todos.id, todoId));

            if (!todo) {
              return { success: false, error: "Todo not found" };
            }

            await db.delete(subtasks).where(eq(subtasks.todoId, todoId));
            await db.delete(todos).where(eq(todos.id, todoId));

            return {
              success: true,
              deletedTitle: todo.title,
              deletedId: todoId,
            };
          },
        }),

        createSmallTask: tool({
          description:
            "Create a small task with enriched notes. Use this for small tasks after the user confirms the notes look good.",
          inputSchema: z.object({
            todoTitle: z.string().describe("The task title"),
            notes: z
              .array(z.string())
              .describe("The final enriched notes as an array of bullet points"),
            estimatedMinutes: z
              .number()
              .min(1)
              .max(120)
              .describe("Estimated total time to complete in minutes"),
          }),
          execute: async ({ todoTitle, notes, estimatedMinutes }) => {
            const today = new Date().toISOString().split("T")[0]!;

            const result = await db
              .insert(todos)
              .values({
                title: todoTitle,
                taskType: "small",
                notes: notes.length > 0 ? notes : null,
                estimatedMinutes,
                status: "pending",
                scheduledDate: today,
              })
              .returning();

            const todo = result[0]!;

            // Create a single subtask for the small task
            await db.insert(subtasks).values({
              todoId: todo.id,
              title: todoTitle,
              order: 1,
              estimatedMinutes,
              status: "pending",
            });

            return {
              todoId: todo.id,
              title: todoTitle,
              notes,
            };
          },
        }),

        createSubtasks: tool({
          description:
            "Create ordered subtasks for a BIG TASK. Call this once you have gathered enough information.",
          inputSchema: z.object({
            todoTitle: z.string().describe("The task title"),
            subtasks: z.array(
              z.object({
                title: z
                  .string()
                  .describe("A concrete, actionable subtask description"),
                estimatedMinutes: z
                  .number()
                  .min(1)
                  .max(120)
                  .describe("Estimated time to complete in minutes"),
              })
            ),
          }),
          execute: async ({ todoTitle, subtasks: subtaskList }) => {
            const today = new Date().toISOString().split("T")[0]!;
            const totalMinutes = subtaskList.reduce((sum, s) => sum + s.estimatedMinutes, 0);

            const result = await db
              .insert(todos)
              .values({
                title: todoTitle,
                taskType: "big",
                estimatedMinutes: totalMinutes,
                status: "pending",
                scheduledDate: today,
              })
              .returning();

            const todo = result[0]!;

            const createdSubtasks = await db
              .insert(subtasks)
              .values(
                subtaskList.map((st, index) => ({
                  todoId: todo.id,
                  title: st.title,
                  order: index + 1,
                  estimatedMinutes: st.estimatedMinutes,
                  status: "pending" as const,
                }))
              )
              .returning();

            return {
              todoId: todo.id,
              subtaskCount: createdSubtasks.length,
              subtaskTitles: createdSubtasks.map((s) => s.title),
            };
          },
        }),
      },
    });

    return result.toUIMessageStreamResponse();
  });
});

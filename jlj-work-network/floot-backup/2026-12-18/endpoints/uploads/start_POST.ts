import { z } from "zod";
import { upload } from "@floot/storage";
import { getServerUserSession } from "../../helpers/getServerUserSession";

const schema = z.object({ name: z.string().trim().min(1).max(160), type: z.string().min(1).max(120), size: z.number().int().positive().max(10 * 1024 * 1024) });
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(await request.json());
    const allowed = /^(image\/(jpeg|png|webp|gif)|application\/pdf|text\/plain|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet))$/i;
    if (!allowed.test(input.type)) return Response.json({ error: "Allowed files: JPG, PNG, WEBP, GIF, PDF, TXT, DOCX or XLSX." }, { status: 415 });
    const safeName = input.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
    const filename = `booking-chat/${user.id}/${crypto.randomUUID()}-${safeName}`;
    const result = await upload({ visibility: "private", filename, contentType: input.type, sizeBytes: input.size });
    if (!result.ok) return Response.json({ error: result.error.message }, { status: 400 });
    return Response.json({ ...result, storageFilename: filename });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Upload could not start." }, { status: 400 }); }
}

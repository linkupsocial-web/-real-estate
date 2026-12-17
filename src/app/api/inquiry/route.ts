import { appendFile, mkdir } from "node:fs/promises";

export async function POST(request: Request) {
  if (request.headers.get("content-type") !== "application/json")
    return new Response(null, {status:415});
  const body = await request.text();
  if (body.length > 16000) return new Response(null, {status:413});
  const fields = await new Response(body).json().catch(() => null);
  if (!fields || typeof fields !== "object" || Array.isArray(fields) ||
      !Object.values(fields).some(v => typeof v === "string" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)))
    return new Response(null, {status:400});
  await mkdir("data", {recursive:true});
  await appendFile("data/inquiries.jsonl", JSON.stringify({date:new Date(), fields})+"\n");
  return Response.json({saved:true});
}

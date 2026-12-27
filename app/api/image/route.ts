import { ApiError, GoogleGenAI } from "@google/genai";
import { PROMPT_MAX } from "@/lib/eyecatch";
import { fail, guard } from "@/lib/guard";

export const maxDuration = 30;

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  const body = await guard(request, apiKey);
  if (body instanceof Response) return body;
  const prompt = typeof body.prompt === "string" ? body.prompt : "";
  if (!prompt || prompt.length > PROMPT_MAX) return fail(400, "指示文が正しくありません。");

  try {
    const interaction = await new GoogleGenAI({ apiKey }).interactions.create(
      {
        model: process.env.IMAGE_MODEL || "gemini-nano-banana-3",
        input: `${prompt}\nNo text, letters, numbers, logos or watermarks in the image.`,
        // 1K の 16:9 は 1344x756
        response_format: { type: "image", aspect_ratio: "16:9", image_size: "1K", mime_type: "image/jpeg" },
      },
      { timeout: 25_000, maxRetries: 0 },
    );
    const image = interaction.output_image;
    if (!image?.data) return fail(502, "画像が返りませんでした。作り直してください。");
    return Response.json({ data: image.data, mimeType: image.mime_type ?? "image/jpeg" });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : (error as { status?: number })?.status;
    console.error("Gemini error", status ?? (error as Error).name);
    return fail(502, status === 429 ? "画像生成の上限に達しています。少し待ってください。" : "画像の生成に失敗しました。作り直してください。");
  }
}

import { createHash, timingSafeEqual } from "node:crypto";

export const fail = (status: number, message: string) => Response.json({ message }, { status });
const digest = (s: string) => createHash("sha256").update(s).digest();

// 合言葉を確認して本文を返す。問題があれば Response を返す。
export async function guard(request: Request, apiKey: string | undefined) {
  const passcode = process.env.APP_PASSCODE;
  if (!apiKey || (!passcode && process.env.NODE_ENV === "production")) {
    return fail(503, "サーバーの設定が終わっていません。");
  }
  const body = await request.json().catch(() => null);
  if (passcode && !timingSafeEqual(digest(String(body?.passcode ?? "")), digest(passcode))) {
    return fail(401, "合言葉が違います。");
  }
  return (body ?? {}) as Record<string, unknown>;
}

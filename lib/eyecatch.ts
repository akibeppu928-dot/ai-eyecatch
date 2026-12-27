export const TITLE_MAX = 100;
export const PROMPT_MAX = 2000;
export const IDEAS = 3;

export type Idea = { label: string; prompt: string };

export function parseTitle(value: unknown): string | null {
  const title = typeof value === "string" ? value.trim() : "";
  return title && title.length <= TITLE_MAX ? title : null;
}

export function parsePrompts(value: unknown): Idea[] | null {
  const ideas = (value as { ideas?: unknown })?.ideas;
  if (!Array.isArray(ideas) || ideas.length !== IDEAS) return null;
  const ok = ideas.every(
    (i) => typeof i?.label === "string" && i.label && typeof i.prompt === "string" && i.prompt && i.prompt.length <= PROMPT_MAX,
  );
  return ok ? (ideas as Idea[]) : null;
}

export const isUsableSize = (width: number, height: number) =>
  width >= 1280 && height >= 720 && Math.abs(width / height - 16 / 9) < 0.001;

"use client";

import { useRef, useState } from "react";
import { TITLE_MAX, isUsableSize, type Idea } from "@/lib/eyecatch";

type Card = Idea & { url?: string; ext?: string; size?: string; usable?: boolean; error?: string };

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";
const now = () => performance.now();

async function post(path: string, body: object) {
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("通信できませんでした。");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.message ?? "時間内に終わりませんでした。もう一度お試しください。");
  return data;
}

export default function Page() {
  const [title, setTitle] = useState("");
  const [passcode, setPasscode] = useState("");
  const [cards, setCards] = useState<Card[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState<number | null>(null);
  const run = useRef(0);

  const update = (i: number, patch: Partial<Card>) => setCards((list) => list.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  async function draw(i: number, prompt: string, id: number) {
    update(i, { url: undefined, error: undefined });
    try {
      const { data, mimeType } = await post("/api/image", { prompt, passcode });
      const url = `data:${mimeType};base64,${data}`;
      const img = new Image();
      img.src = url;
      await img.decode();
      if (run.current !== id) return;
      update(i, {
        url,
        ext: mimeType === "image/png" ? "png" : "jpg",
        size: `${img.naturalWidth}x${img.naturalHeight}`,
        usable: isUsableSize(img.naturalWidth, img.naturalHeight),
      });
    } catch (e) {
      if (run.current === id) update(i, { error: (e as Error).message });
    }
  }

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (cards.some((c) => c.url) && !window.confirm("今の画像は消えます。残したい画像は先にダウンロードしてください。作り直しますか?")) return;
    const id = ++run.current;
    const start = now();
    setBusy(true);
    setError("");
    setCards([]);
    setSelected(null);
    setSeconds(null);
    try {
      const { ideas } = (await post("/api/prompts", { title, passcode })) as { ideas: Idea[] };
      setCards(ideas);
      await Promise.all(ideas.map((idea, i) => draw(i, idea.prompt, id)));
      setSeconds(Math.round((now() - start) / 100) / 10);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function retry(i: number) {
    if (cards[i].url && !window.confirm("この案の画像は消えます。作り直しますか?")) return;
    setBusy(true);
    setSelected((s) => (s === i ? null : s));
    await draw(i, cards[i].prompt, run.current);
    setBusy(false);
  }

  const chosen = selected === null ? undefined : cards[selected];

  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 p-4 pb-10">
      <header>
        <h1 className="text-lg font-bold">アイキャッチ画像メーカー<span className="inline-block">(サンプル)</span></h1>
        <p className="text-sm text-slate-500">記事タイトルから16:9の画像を3案作成します。</p>
      </header>

      <form onSubmit={generate} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="block text-sm">
          記事タイトル
          <input required maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例: 出荷ミスを減らす方法" className={field} />
        </label>
        <label className="block text-sm">
          合言葉
          <input type="password" autoComplete="off" value={passcode} onChange={(e) => setPasscode(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-white disabled:opacity-40">
          {busy ? "作成中…" : cards.length ? "再生成(3案を作り直す)" : "画像を作る"}
        </button>
        <p role="alert" className="text-sm text-red-700 empty:hidden">{error}</p>
      </form>

      <p role="status" className="text-sm text-slate-600 empty:hidden">
        {busy && cards.length === 0 ? "指示文を組み立てています…" : seconds !== null ? `作成にかかった時間: ${seconds}秒` : ""}
      </p>

      <ul className="space-y-4">
        {cards.map((c, i) => (
          <li key={i} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 break-words font-bold">{c.label}</span>
              <span className="shrink-0 text-xs text-slate-500">{c.url && c.size}</span>
            </div>
            {c.url ? (
              <button type="button" aria-pressed={selected === i} onClick={() => setSelected(i)} className={`block w-full overflow-hidden rounded-lg border-4 ${selected === i ? "border-blue-600" : "border-transparent"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- 生成した data URL をそのまま表示する */}
                <img src={c.url} alt={`${c.label}の案`} className="aspect-video w-full object-cover" />
              </button>
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-lg bg-slate-100 p-3 text-center text-sm text-slate-600">
                {c.error ?? "画像を作っています…"}
              </div>
            )}
            {c.url && c.usable === false && <p className="text-xs text-red-700">16:9・1280x720以上になっていません。作り直してください。</p>}
            {(c.url || c.error) && (
              <button type="button" disabled={busy} onClick={() => retry(i)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-40">
                この案を作り直す
              </button>
            )}
          </li>
        ))}
      </ul>

      {chosen?.url && (
        <div className="sticky bottom-3">
          <a href={chosen.url} download={`eyecatch-${selected! + 1}.${chosen.ext}`} className="block rounded-xl bg-slate-900 px-4 py-3 text-center text-white">
            選んだ画像をダウンロード
          </a>
        </div>
      )}

      <section className="text-sm text-slate-600">
        <h2 className="font-bold">使う前の確認</h2>
        <ul className="list-disc pl-5">
          <li>画像内に文字やロゴがないか</li>
          <li>実在の人物、ブランド、キャラクターに似ていないか</li>
          <li>手や道具の形が不自然でないか</li>
          <li>画像にはSynthID(AI生成を示す透かし)が入ります</li>
        </ul>
      </section>
    </main>
  );
}

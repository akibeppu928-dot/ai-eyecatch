import { test } from "node:test";
import assert from "node:assert/strict";
import { isUsableSize, parseTitle, parsePrompts, PROMPT_MAX } from "./eyecatch.ts";

test("タイトルの検査", () => {
  assert.equal(parseTitle("  出荷ミスを減らす  "), "出荷ミスを減らす");
  for (const bad of [null, "", "  ", 1, "あ".repeat(101)]) assert.equal(parseTitle(bad), null);
});
test("プロンプトは3案そろったものだけ通す", () => {
  const p = { label: "倉庫", prompt: "a warehouse" };
  assert.equal(parsePrompts({ ideas: [p, p, p] })?.length, 3);
  for (const bad of [null, {}, { ideas: [p, p] }, { ideas: [p, p, { label: "", prompt: "x" }] }, { ideas: [p, p, { label: "a", prompt: "x".repeat(PROMPT_MAX + 1) }] }]) {
    assert.equal(parsePrompts(bad), null);
  }
});
test("16:9かつ1280x720以上", () => {
  assert.equal(isUsableSize(1344, 756), true);
  assert.equal(isUsableSize(1280, 720), true);
  assert.equal(isUsableSize(1024, 576), false);
  assert.equal(isUsableSize(1376, 768), false); // 16:9ではない
});

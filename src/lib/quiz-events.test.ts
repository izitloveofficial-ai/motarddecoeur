import { describe, expect, test } from "bun:test";
import { trackQuizEvent } from "./quiz-events";

describe("trackQuizEvent", () => {
  test("n'envoie que le nom de l'étape dans quiz_events", () => {
    const calls: unknown[] = [];
    trackQuizEvent("start", { from: (table) => ({ insert: (row) => { calls.push([table, row]); return Promise.resolve({ error: null }); } }) });
    expect(calls).toEqual([["quiz_events", { event: "start" }]]);
  });

  test("une insertion en échec ne bloque jamais le quiz", async () => {
    expect(() => trackQuizEvent("submitted", { from: () => ({ insert: () => Promise.reject(new Error("réseau")) }) })).not.toThrow();
    expect(() => trackQuizEvent("questions_done", { from: () => { throw new Error("client cassé"); } })).not.toThrow();
    expect(() => trackQuizEvent("start", null)).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
});

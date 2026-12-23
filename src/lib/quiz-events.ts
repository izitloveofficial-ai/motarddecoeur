import { supabase } from "@/lib/supabase";

export type QuizEvent = "start" | "questions_done" | "submitted";

type QuizEventClient = {
  from: (table: string) => { insert: (row: { event: QuizEvent }) => PromiseLike<unknown> };
};

/**
 * Compteur anonyme du quiz : n'envoie que le nom de l'étape (aucune donnée
 * personnelle, aucun identifiant). Un échec n'interrompt jamais le quiz.
 */
export function trackQuizEvent(event: QuizEvent, client: QuizEventClient | null = supabase as QuizEventClient | null): void {
  try {
    if (!client) return;
    void Promise.resolve(client.from("quiz_events").insert({ event })).then(undefined, () => undefined);
  } catch {
    // ignoré volontairement
  }
}

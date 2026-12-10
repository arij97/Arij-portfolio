// A tiny channel so any part of the page can open the square assistant with a question
// (e.g. "Ask about this project" on a work card), without sharing React state.

export const ASK_EVENT = "assistant:ask";

export function askAssistant(question: string) {
  window.dispatchEvent(new CustomEvent<string>(ASK_EVENT, { detail: question }));
}

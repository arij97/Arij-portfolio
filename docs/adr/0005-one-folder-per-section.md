# 0005. One folder per section, words apart from code

Accepted. Written down on 2026-12-20 from the existing code and notes.

**Context.** Most of the code is written by Claude across many sessions, so a section's code and words have to be findable
without remembering the last session.

**Decision.** `src/components/<section>/` holds the component, its words in `<section>-data.ts` and its test. Words Claude
wrote are marked `[DRAFT COPY]`, missing facts `[OPEN: …]`, until Arij confirms them.

**Consequences.**
- What's live is what `src/app/page.tsx` and `src/app/work/*/page.tsx` import, directly or not. Nothing else is.
- Replacing a section means removing the old one in the same task. On 2026-12-20, about 70 files were left over from
  earlier versions (PROJECT_CONTEXT.md).
- The hero's files sit at the root of `components/` instead of in a folder: move them when the leftovers are removed.

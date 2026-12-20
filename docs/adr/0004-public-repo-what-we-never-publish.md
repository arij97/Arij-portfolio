# 0004. The repo is public: what never goes in it

Accepted, 2026-12-20.

**Context.** Anyone can read the repo, including everything ever committed: removing a file later doesn't remove it from
the history. Case studies come from client work.

**Decision.** Never committed: Arij's phone number, age or home location, the `cv/` and `brand/` folders (in
`.gitignore`), keys, and client material she hasn't cleared. A client screen is added only when Arij says the client allows
it and the data in it is made up. The EY case study was removed on 2026-12-20 because that permission isn't confirmed.

**Consequences.**
- The EY images are still in the history before that date. Making the repo private hides them; removing them for good means
  rewriting the history, with Arij's copy reset at the same time. Open.
- `public/cv/` holds the only public CV: check it for phone and age each time it's replaced.

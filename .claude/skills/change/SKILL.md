---
name: change
description: Make any change to the portfolio from start to finish, from a plain request to a saved commit. Use when Arij asks to add, fix, remove, move or update something, such as "add my new project", "fix the menu", "change this text", "replace this image", "update my CV", "it's broken", or says "publish". For how something looks (colours, type, spacing, motion, "nicer"), use the design skill instead.
---

# Change

Arij says what she wants; you do the rest. Plain language, no code words, one question at a time and only if needed.

1. **Start clean.** `git status`, then get the latest `develop` (`git pull --ff-only`). If files were already changed, or
   the pull fails, say what you found and ask. Never discard her work.
2. **Say the plan.** 2–3 lines: what will change on screen, what won't. Check "Never publish" in CLAUDE.md first when
   adding an image, a name or a client. Then **wait for her ok**. A typo or an exact text she gave: just do it.
3. **Do it.** Only what was agreed. If it changes the look, follow the design skill's steps 1, 4 and 5 too.
   A new project: one entry in `work/projects.ts`, its page in `src/app/work/<name>/`, modelled on the closest case study.
4. **Check.** `npm run check`, then look at it in the browser at phone and desktop size, light and dark. Fix what fails.
5. **Show her.** Open the page at the right place and say what to look at. **Wait for her ok.**
6. **Save.** Update the docs ("Keeping the docs true" in CLAUDE.md). Commit on `develop`, only the files
   you changed: her ok in step 5 covers this commit.
7. **End** with: "Saved. In GitHub Desktop, click Push origin. The live site hasn't changed." Say what you didn't check.

## "Publish"
Only when she says it, and never as part of another change. `develop` must be pushed and `npm run check` green. Then guide her,
one step at a time, in GitHub Desktop: switch to `V1`, Pull, Branch → Merge into current branch → `develop`, Push, and
switch back to `develop`. Wait a few minutes, then open https://arijbenhammadi.com and check the change is there.

## When she corrects you
Fix it, then add one line with the date where it belongs: this file, DESIGN.md or CLAUDE.md.

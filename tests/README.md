# Tests and checks

Two things, both safe to run any time (they never touch the live database: every request to `*.supabase.co` is answered by the test itself).

**1. Structure check, a few seconds, no browser**

    node tests/structure-check.js            # add --verbose for full lists

Hard problems (exit code 1): syntax errors, undefined names, a name declared twice, duplicate object keys, unreachable code, a permission used in code but missing from
`PERMISSION_REGISTRY`, a data key granted to a page but never loaded, `<textarea>` filled with `esc()` instead of `escBody()`, `auth.signOut()` without `{scope:'local'}`,
`backdrop-filter` on an always-visible surface, and `index.html` differing from `audrey-care-ops-v9.html`. Findings (listed, never fail): dead functions, dead permission
switches, form windows that an outside click can close (Panel closing Rule), the biggest functions, file size.

**2. Browser tests, about 15 minutes for everything**

    node tests/run-all.js                    # all files, 3 at a time (CONC=4 for more)
    node tests/run-all.js documents          # only files whose name contains "documents"

Needs Playwright (`require('playwright')` must work). Each file in `tests/e2e` starts its own tiny web server, opens `index.html` in headless Chromium with Supabase stubbed and
prints `N passed, M failed`. Screenshots / PDFs go to a temp folder. `tests/known-failing.txt` lists the files that fail for a known reason (old test, or cannot run headless): they are
shown as KNOWN and do not fail the run. When you change a screen on purpose, update its test in the same piece of work; do not leave it failing.

State of the last full run (2026-12-08): 67 files, about 1,240 checks passed; the 10 files in `known-failing.txt` are old tests, not app bugs (reasons are written there).

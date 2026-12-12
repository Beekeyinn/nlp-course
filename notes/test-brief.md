# Module test brief

This is the shared brief for the agent that tests one module. Your dispatch prompt names the module id and topic.

Use yarn and uv only. Read `notes/site-contract.md`, `tests/lib/reference.js`, and the header and exports of `js/core/<topic>.js` (and any other `js/core` file the module adds). Use `tests/core/attention.test.js` and `tests/reference/attention.py` as the pattern. Never edit `js/`, `css/` or `index.html`; report source bugs instead. Other modules are being built concurrently, so scope test runs to your module.

1. Write `tests/cases/<topic>.json`, `tests/reference/<topic>.py` (an INDEPENDENT NumPy implementation derived from the maths, not a line-by-line translation of the JS; it reads the cases file and prints one JSON object) and `tests/core/<topic>.test.js` (node:test, `runReference('<topic>')` plus `assertClose` at 1e-9). Cover every export with the exam-scale inputs, the problem-bank inputs for this module (`notes/problem-bank.md`) and edge cases. For seeded or random functions, check determinism by calling twice.
2. Run `node --test tests/core/<topic>.test.js tests/bridges.test.js` and `PW_PORT=<unique port, e.g. 88NN> yarn playwright test -g "<module id>"` (Playwright starts its own server on that port; a unique port keeps concurrent runs from colliding).
3. Fix failures in your own test files and re-run. Diagnose every failure in `js/`: give the file:line and the cause.

Report in under 300 words: pass/fail counts per command, every source failure verbatim with diagnosis, and anything you could not cover. Do not commit.

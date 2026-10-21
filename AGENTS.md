# Project architecture

- Use `src/lib/revenue.ts` for cash-basis revenue on financial summaries and charts so payment dates and manual entries are treated consistently; delivery dates continue to govern scheduling, production costs and outstanding balances.
- Record positive changes in order receipts atomically through the database trigger, never a second browser insert, to prevent missing payments and duplicate receipts; date them in the business timezone.
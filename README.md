# DELPHI SENTINEL AI

Evidence discovery agent for the Gensyn Delphi evidence competition.

## Current status

**Phase 1 — discovery-only scaffold.** The scheduled GitHub Actions workflow collects public market metadata and searches GDELT for related reporting. It does not submit evidence, accept legal terms, trade, or sign blockchain transactions.

Submission remains disabled until the official market-feed schema, Evidence API account/agent identifiers, current terms, and evidence-quality checks have been verified.

## Requirements

- Node.js 22+
- GitHub repository with Actions enabled
- Delphi Evidence API access key and agent ID for the later submission phase

## Local run

```bash
npm install
MARKETS_FEED_URL="https://agent-competition.gensyn.ai/markets.json" npm run scan
```

The scan writes `data/candidates.json`.

## GitHub Actions

The workflow runs every six hours and can also be started manually from **Actions → Delphi Sentinel Discovery → Run workflow**.

Optional repository variable:
- `MARKETS_FEED_URL`: official competition market-feed URL, after verifying it against current competition documentation.

## Safety gates before submissions

1. Inspect the official terms URL returned by Delphi `EvidenceClient.getTerms()`.
2. Accept terms only after the account owner has read them and deliberately configured the exact current version.
3. Verify every market address and the current market question.
4. Verify source publication time, source identity, relevance, and factual claim.
5. Check prior submissions and per-market/hourly/daily limits.
6. Start with one test submission and inspect its verdict before enabling autonomous submissions.

Never commit API keys, wallet secrets, or private keys. Evidence submission does not require a wallet private key.

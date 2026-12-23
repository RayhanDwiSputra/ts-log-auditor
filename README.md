# ts-log-auditor

Zero-dependency runtime **TypeScript** CLI for parsing JSONL logs, checking `ERROR`/`CRITICAL` thresholds, and exporting audit reports in Markdown, JSON, or CSV.


## Project Structure

- `src/models.ts` — TypeScript interfaces and log audit types
- `src/parser.ts` — JSONL parsing, malformed line counting, service filtering, and threshold evaluation
- `src/reporter.ts` — Markdown renderer and MD/JSON/CSV report exporters
- `src/cli.ts` — CLI argument parser, execution runner, and exit code handling
- `src/index.ts` — Public module exports
- `tests/parser.test.ts` — Unit tests using `node:test`
- `samples/sample_logs.jsonl` — Sample JSONL log dataset


## Quick Start

npm install
npm test
npm start -- samples/sample_logs.jsonl --threshold 2 --output reports/audit.md
npm start -- samples/sample_logs.jsonl --threshold 2 --output reports/audit.json
npm start -- samples/sample_logs.jsonl --threshold 2 --output reports/audit.csv


## CLI Options

<input.jsonl> — Path to the JSONL log file

--service <name> — Filter logs by service name (case-insensitive)

--threshold <n> — Error/critical threshold for alerts (default: 2)

--output <path> — Export report to .md, .json, or .csv

--fail-on-alert — Exit with code 1 when threshold is breached

-h, --help — Show usage information


## Exit Codes

0 — Normal / threshold not breached

1 — --fail-on-alert set and threshold breached

2 — Invalid arguments or missing input file

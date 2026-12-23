import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildAuditSummary, parseJsonlContent } from "../src/parser.js";
import { renderMarkdownReport } from "../src/reporter.js";

describe("ts-log-auditor parser and reporter", () => {
  it("parses valid JSONL, counts malformed lines, and triggers threshold alert", () => {
    const sample = [
      '{"timestamp":"2026-12-23T08:00:00Z","service":"auth","level":"INFO","message":"ok"}',
      '{"timestamp":"2026-12-23T08:01:00Z","service":"pay","level":"ERROR","message":"timeout"}',
      "not-a-valid-json",
    ].join("\n");

    const { entries, malformedLines } = parseJsonlContent(sample);
    const summary = buildAuditSummary(entries, malformedLines, 1);

    assert.equal(entries.length, 2);
    assert.equal(malformedLines, 1);
    assert.equal(summary.alertTriggered, true);
    assert.equal(summary.byLevel.ERROR, 1);
  });

  it("filters by service case-insensitively and renders markdown", () => {
    const sample = [
      '{"timestamp":"2026-12-23T08:00:00Z","service":"Auth-API","level":"ERROR","message":"fail"}',
      '{"timestamp":"2026-12-23T08:01:00Z","service":"billing","level":"ERROR","message":"fail"}',
    ].join("\n");

    const { entries, malformedLines } = parseJsonlContent(sample);
    const summary = buildAuditSummary(entries, malformedLines, 1, "auth-api");
    const md = renderMarkdownReport(summary, "sample.jsonl");

    assert.equal(summary.totalRecords, 1);
    assert.match(md, /`Auth-API`: 1/);
  });
});
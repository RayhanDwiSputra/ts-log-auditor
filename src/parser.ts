import { readFileSync } from "node:fs";
import type { AuditSummary, ErrorCount, LogEntry, ParseResult } from "./models.js";

const ALERT_LEVELS = new Set(["ERROR", "CRITICAL"]);

export function parseJsonlContent(content: string): ParseResult {
  const entries: LogEntry[] = [];
  let malformedLines = 0;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    try {
      const parsed: unknown = JSON.parse(line);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        malformedLines += 1;
        continue;
      }

      const record = parsed as Record<string, unknown>;
      entries.push({
        timestamp: typeof record.timestamp === "string" ? record.timestamp : "",
        service: typeof record.service === "string" && record.service ? record.service : "unknown",
        level: typeof record.level === "string" && record.level ? record.level.toUpperCase() : "INFO",
        message: typeof record.message === "string" ? record.message : "",
      });
    } catch {
      malformedLines += 1;
    }
  }

  return { entries, malformedLines };
}

export function loadJsonlLogs(filePath: string): ParseResult {
  const content = readFileSync(filePath, "utf-8");
  return parseJsonlContent(content);
}

export function buildAuditSummary(
  entries: LogEntry[],
  malformedLines: number,
  errorThreshold = 2,
  serviceFilter?: string
): AuditSummary {
  const filtered = serviceFilter
    ? entries.filter((e) => e.service.toLowerCase() === serviceFilter.toLowerCase())
    : entries;

  const byLevel: Record<string, number> = {};
  const byService: Record<string, number> = {};
  const errorMessages = new Map<string, number>();

  for (const entry of filtered) {
    byLevel[entry.level] = (byLevel[entry.level] ?? 0) + 1;
    byService[entry.service] = (byService[entry.service] ?? 0) + 1;

    if (ALERT_LEVELS.has(entry.level)) {
      errorMessages.set(entry.message, (errorMessages.get(entry.message) ?? 0) + 1);
    }
  }

  let errorCount = 0;
  for (const [level, count] of Object.entries(byLevel)) {
    if (ALERT_LEVELS.has(level)) errorCount += count;
  }

  const topErrors: ErrorCount[] = [...errorMessages.entries()]
    .map(([message, count]) => ({ message, count }))
    .sort((a, b) => b.count - a.count || a.message.localeCompare(b.message))
    .slice(0, 5);

  return {
    totalRecords: filtered.length,
    malformedLines,
    byLevel,
    byService,
    topErrors,
    alertTriggered: errorCount >= errorThreshold,
  };
}
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, extname } from "node:path";
import type { AuditSummary } from "./models.js";

export function renderMarkdownReport(summary: AuditSummary, sourceName: string): string {
  const lines: string[] = [
    "# Log Audit Report",
    "",
    `- **Source:** \`${sourceName}\``,
    `- **Records Analyzed:** ${summary.totalRecords}`,
    `- **Malformed Lines:** ${summary.malformedLines}`,
    `- **Alert Threshold Breached:** ${summary.alertTriggered ? "YES" : "NO"}`,
    "",
    "## Counts by Level",
  ];

  for (const [level, count] of Object.entries(summary.byLevel).sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`- \`${level}\`: ${count}`);
  }

  lines.push("", "## Counts by Service");
  for (const [service, count] of Object.entries(summary.byService).sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`- \`${service}\`: ${count}`);
  }

  lines.push("", "## Top Error Messages");
  if (summary.topErrors.length > 0) {
    for (const item of summary.topErrors) {
      lines.push(`- (${item.count}x) ${item.message}`);
    }
  } else {
    lines.push("- None");
  }

  return `${lines.join("\n")}\n`;
}

function escapeCsv(value: string | number): string {
  const str = String(value);
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function exportReport(summary: AuditSummary, outputPath: string, sourceName: string): void {
  mkdirSync(dirname(outputPath), { recursive: true });
  const ext = extname(outputPath).toLowerCase();

  if (ext === ".json") {
    const payload = {
      source: sourceName,
      totalRecords: summary.totalRecords,
      malformedLines: summary.malformedLines,
      alertTriggered: summary.alertTriggered,
      byLevel: summary.byLevel,
      byService: summary.byService,
      topErrors: summary.topErrors,
    };
    writeFileSync(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf-8");
    return;
  }

  if (ext === ".csv") {
    const rows: string[] = ["metric,key,value"];
    for (const [level, count] of Object.entries(summary.byLevel).sort(([a], [b]) => a.localeCompare(b))) {
      rows.push(`${escapeCsv("level")},${escapeCsv(level)},${escapeCsv(count)}`);
    }
    for (const [service, count] of Object.entries(summary.byService).sort(([a], [b]) => a.localeCompare(b))) {
      rows.push(`${escapeCsv("service")},${escapeCsv(service)},${escapeCsv(count)}`);
    }
    rows.push(`summary,malformed_lines,${summary.malformedLines}`);
    rows.push(`summary,alert_triggered,${summary.alertTriggered ? 1 : 0}`);
    writeFileSync(outputPath, `${rows.join("\n")}\n`, "utf-8");
    return;
  }

  writeFileSync(outputPath, renderMarkdownReport(summary, sourceName), "utf-8");
}
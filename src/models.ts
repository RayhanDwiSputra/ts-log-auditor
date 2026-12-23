export type LogLevel = "DEBUG" | "INFO" | "WARN" | "ERROR" | "CRITICAL";

export interface LogEntry {
  timestamp: string;
  service: string;
  level: string;
  message: string;
}

export interface ErrorCount {
  message: string;
  count: number;
}

export interface AuditSummary {
  totalRecords: number;
  malformedLines: number;
  byLevel: Record<string, number>;
  byService: Record<string, number>;
  topErrors: ErrorCount[];
  alertTriggered: boolean;
}

export interface ParseResult {
  entries: LogEntry[];
  malformedLines: number;
}
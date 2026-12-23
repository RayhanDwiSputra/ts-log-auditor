import { existsSync } from "node:fs";
import { basename } from "node:path";
import { buildAuditSummary, loadJsonlLogs } from "./parser.js";
import { exportReport, renderMarkdownReport } from "./reporter.js";

interface CliOptions {
  inputFile: string;
  service?: string;
  threshold: number;
  output?: string;
  failOnAlert: boolean;
}

function parseArgs(argv: string[]): CliOptions | null {
  const options: CliOptions = {
    inputFile: "",
    threshold: 2,
    failOnAlert: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      return null;
    } else if (arg === "--service" && argv[i + 1]) {
      options.service = argv[++i];
    } else if (arg === "--threshold" && argv[i + 1]) {
      const value = Number.parseInt(argv[++i], 10);
      if (Number.isNaN(value) || value < 0) {
        throw new Error("Invalid --threshold value");
      }
      options.threshold = value;
    } else if (arg === "--output" && argv[i + 1]) {
      options.output = argv[++i];
    } else if (arg === "--fail-on-alert") {
      options.failOnAlert = true;
    } else if (!arg.startsWith("-") && !options.inputFile) {
      options.inputFile = arg;
    }
  }

  if (!options.inputFile) {
    return null;
  }

  return options;
}

function printUsage(): void {
  console.log(
    [
      "Usage: ts-log-auditor <input.jsonl> [--service name] [--threshold n] [--output file.(md|json|csv)] [--fail-on-alert]",
    ].join("\n")
  );
}

export function main(argv: string[] = process.argv.slice(2)): number {
  let options: CliOptions | null;
  try {
    options = parseArgs(argv);
  } catch (err) {
    console.error(`Error: ${(err as Error).message}`);
    return 2;
  }

  if (!options) {
    printUsage();
    return 2;
  }

  if (!existsSync(options.inputFile)) {
    console.error(`Error: file not found: ${options.inputFile}`);
    return 2;
  }

  const { entries, malformedLines } = loadJsonlLogs(options.inputFile);
  const summary = buildAuditSummary(entries, malformedLines, options.threshold, options.service);
  const sourceName = basename(options.inputFile);

  console.log(renderMarkdownReport(summary, sourceName));

  if (options.output) {
    exportReport(summary, options.output, sourceName);
    console.log(`Exported report to: ${options.output}`);
  }

  if (options.failOnAlert && summary.alertTriggered) {
    return 1;
  }

  return 0;
}

const exitCode = main();
if (exitCode !== 0) {
  process.exitCode = exitCode;
}
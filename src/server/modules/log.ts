import fs from 'fs';
import path from 'path';
import pino, { type Logger, type TransportTargetOptions } from 'pino';

// ---------------------------------------------------------------------------
// Internal state
// ---------------------------------------------------------------------------

let _logger: Logger | null = null;
let _logFolder: string | null = null;

const LOG_LEVEL = process.env.LOG_LEVEL ?? 'info';

function requireLogger(): Logger {
  if (!_logger) throw new Error('[log] Logger not initialized. Call initialize() first.');
  return _logger;
}

// ---------------------------------------------------------------------------
// Log pruning — delete .log files older than maxAgeDays
// ---------------------------------------------------------------------------

async function pruneOldLogs(logFolder: string, maxAgeDays: number): Promise<void> {
  const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
  try {
    const entries = await fs.promises.readdir(logFolder);
    await Promise.all(
      entries
        .filter((f) => f.endsWith('.log'))
        .map(async (f) => {
          const filepath = path.join(logFolder, f);
          const stat = await fs.promises.stat(filepath);
          if (stat.mtimeMs < cutoff) await fs.promises.unlink(filepath);
        }),
    );
  } catch {
    // Non-fatal — pruning failure must not prevent startup
  }
}

// ---------------------------------------------------------------------------
// Initialize
// ---------------------------------------------------------------------------

/**
 * Set up the logger. Must be called once at startup before any log calls.
 * Creates the log folder if it does not exist and prunes files older than 30 days.
 *
 * stdout transport:
 *   - TTY (direct terminal / dev): pino-pretty with colors
 *   - Non-TTY (Docker / systemd / piped): raw NDJSON — ready for Loki, Datadog, etc.
 *
 * File transport:
 *   - pino-pretty, no colors, appended to a daily file (YYYY-MM-DD.log)
 */
export async function initialize(logFolder: string): Promise<void> {
  _logFolder = logFolder;
  await fs.promises.mkdir(logFolder, { recursive: true });
  await pruneOldLogs(logFolder, 30);

  const today = new Date().toISOString().split('T')[0];
  const logFile = path.join(logFolder, `${today}.log`);

  // stdout: pretty when running interactively, NDJSON when piped/containerized
  const stdoutTarget: TransportTargetOptions = process.stdout.isTTY
    ? {
        target: 'pino-pretty',
        level: LOG_LEVEL,
        options: { colorize: true, translateTime: 'yyyy-mm-dd HH:MM:ss', ignore: 'pid,hostname' },
      }
    : {
        target: 'pino/file',
        level: LOG_LEVEL,
        options: { destination: 1 },
      };

  const transport = pino.transport({
    targets: [
      stdoutTarget,
      {
        // Daily log file — human-readable, no colors, safe for Notepad
        target: 'pino-pretty',
        level: LOG_LEVEL,
        options: {
          colorize: false,
          translateTime: 'yyyy-mm-dd HH:MM:ss',
          ignore: 'pid,hostname',
          destination: logFile,
          append: true,
          mkdir: true,
        },
      },
    ],
  });

  _logger = pino({ level: LOG_LEVEL }, transport);
}

// ---------------------------------------------------------------------------
// Public logging API
// ---------------------------------------------------------------------------

/**
 * Log an info-level message.
 * The `color` parameter is accepted for backwards compatibility but has no effect —
 * coloring is handled automatically by pino-pretty based on log level.
 */
export async function info(message: string, _color?: string): Promise<void> {
  requireLogger().info(message);
}

/** Log a warning-level message. */
export async function warning(message: string, _color?: string): Promise<void> {
  requireLogger().warn(message);
}

/** Log an error-level message. */
export async function error(message: string, _color?: string): Promise<void> {
  requireLogger().error(message);
}

// ---------------------------------------------------------------------------
// Crash-safe synchronous error logging
// For use in uncaughtException / unhandledRejection handlers where the event
// loop may already be unwinding and async writes are unsafe.
// ---------------------------------------------------------------------------

/**
 * Synchronously write an error to stderr and, if the log folder is known, to
 * today's log file. Use only in crash handlers — this blocks the event loop.
 */
export function logErrorSync(err: unknown): void {
  const separator = '='.repeat(80);
  const timestamp = new Date().toISOString().replace('T', ' ').split('.')[0];
  const message = err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err);

  const entry = `${separator}\n[${timestamp}] FATAL:\n${message}\n${separator}\n`;

  console.error(entry);

  if (_logFolder) {
    const today = new Date().toISOString().split('T')[0];
    try {
      fs.appendFileSync(path.join(_logFolder, `${today}.log`), entry, 'utf8');
    } catch {
      // If we can't write the file during a crash, there's nothing we can do
    }
  }
}

export type LogFields = Record<string, unknown>;

export function writeLog(level: 'info' | 'warn' | 'error', event: string, fields: LogFields): void {
  console[level](JSON.stringify({ time: new Date().toISOString(), level, event, ...fields }));
}

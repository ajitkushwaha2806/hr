import { posthogLogger, posthogLoggerProvider } from "../../instrumentation.js";

export { posthogLogger };

export function flushPostHogLogs() {
  return posthogLoggerProvider?.forceFlush().catch(() => {});
}

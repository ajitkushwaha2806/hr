import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
const missingVariable = !token
  ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"
  : !host
    ? "NEXT_PUBLIC_POSTHOG_HOST"
    : null;

export const posthogLoggerProvider = token && host
  ? new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": "hrbook" }),
      processors: [
        new BatchLogRecordProcessor(
          new OTLPLogExporter({
            url: `${host.replace(/\/$/, "")}/i/v1/logs`,
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
        ),
      ],
    })
  : null;

export const posthogLogger = posthogLoggerProvider?.getLogger("hrbook-posthog");

export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (posthogLogger) {
      globalThis.__posthogLogger = posthogLogger;
    } else if (process.env.NODE_ENV !== "production") {
      console.warn(
        `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
      );
    }
  }
}

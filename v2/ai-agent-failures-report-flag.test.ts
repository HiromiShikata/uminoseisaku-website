import { describe, expect, it } from "vitest";
import {
  aiAgentFailuresReportEnabled,
  AI_AGENT_FAILURES_REPORT_ENABLED_ENV,
} from "./ai-agent-failures-report-flag.mjs";

describe("aiAgentFailuresReportEnabled", () => {
  it("uses the environment variable name the build reads", () => {
    expect(AI_AGENT_FAILURES_REPORT_ENABLED_ENV).toBe(
      "UMINO_AI_AGENT_FAILURES_REPORT_ENABLED",
    );
  });

  it.each([
    [undefined, false],
    ["", false],
    ["0", false],
    ["false", false],
    ["TRUE", false],
    ["true", true],
  ])("returns %s as %s", (value, expected) => {
    expect(aiAgentFailuresReportEnabled(value)).toBe(expected);
  });
});

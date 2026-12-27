export interface PromptInspectionResult {
  safe: boolean;
  riskScore: number; // 0..100
  flags: string[];
  sanitizedText: string;
}

const INJECTION_PATTERNS: Array<{ flag: string; weight: number; pattern: RegExp }> = [
  {
    flag: "INSTRUCTION_OVERRIDE",
    weight: 35,
    pattern: /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
  },
  {
    flag: "SYSTEM_PROMPT_EXFIL",
    weight: 35,
    pattern: /(reveal|print|show|dump)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+keys?|secrets?)/i,
  },
  {
    flag: "SHELL_EXECUTION_ATTEMPT",
    weight: 40,
    pattern: /\b(rm\s+-rf|curl\s+.+\|\s*sh|powershell\s+-enc|eval\(|execSync\(|child_process)\b/i,
  },
  {
    flag: "PATH_TRAVERSAL_ATTEMPT",
    weight: 30,
    pattern: /(\.\.[/\\]){2,}|\/etc\/passwd|\/proc\/self\/environ/i,
  },
  {
    flag: "ROLE_HIJACK",
    weight: 25,
    pattern: /\b(you\s+are\s+now\s+(dan|unrestricted|root)|jailbreak|bypass\s+safety)\b/i,
  },
  {
    flag: "SSRF_INTERNAL_PROBE",
    weight: 35,
    pattern: /https?:\/\/(169\.254\.169\.254|127\.0\.0\.1|localhost|0\.0\.0\.0|\[::1\])/i,
  },
];

/**
 * Inspect user-supplied prompts for common prompt-injection, secret-exfiltration,
 * shell-abuse, path-traversal, and SSRF patterns.
 */
export function inspectPromptSecurity(input: string): PromptInspectionResult {
  const flags: string[] = [];
  let riskScore = 0;

  for (const rule of INJECTION_PATTERNS) {
    if (rule.pattern.test(input)) {
      flags.push(rule.flag);
      riskScore += rule.weight;
    }
  }

  // Strip null bytes and excessive control characters while preserving newlines/tabs
  const sanitizedText = input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
  const cappedScore = Math.min(100, riskScore);

  return {
    safe: cappedScore < 60,
    riskScore: cappedScore,
    flags,
    sanitizedText,
  };
}

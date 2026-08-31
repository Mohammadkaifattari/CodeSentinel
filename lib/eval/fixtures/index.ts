import type { EvaluationCase } from "@/lib/domain/evaluation";

/**
 * The five seeded evaluation cases. Each is a minimal Express.js app with one
 * planted vulnerability and a ground-truth definition. Both the baseline and
 * advanced pipelines run against these identical cases.
 *
 * Ground truth is manually verified and checked into the repo so any reviewer
 * can confirm the planted vulnerability exists and is reachable.
 */
export function listEvaluationCases(): EvaluationCase[] {
  return [
    {
      id: "FIX-001",
      name: "SQL Injection",
      fixturePath: "fixtures/express-sqli",
      groundTruth: [
        {
          title:
            "SQL injection in user search endpoint via unsanitized query parameter",
          category: "sql_injection",
          severity: "critical",
          filePath: "app.ts",
          startLine: 9,
          endLine: 11,
          cwe: "CWE-89",
        },
      ],
    },
    {
      id: "FIX-002",
      name: "Cross-Site Scripting",
      fixturePath: "fixtures/express-xss",
      groundTruth: [
        {
          title:
            "Reflected XSS via raw insertion of query parameter into HTML response",
          category: "xss",
          severity: "high",
          filePath: "app.ts",
          startLine: 14,
          endLine: 16,
          cwe: "CWE-79",
        },
      ],
    },
    {
      id: "FIX-003",
      name: "Path Traversal",
      fixturePath: "fixtures/express-path-traversal",
      groundTruth: [
        {
          title:
            "Path traversal in file download endpoint using unvalidated user-supplied filename",
          category: "path_traversal",
          severity: "high",
          filePath: "app.ts",
          startLine: 18,
          endLine: 20,
          cwe: "CWE-22",
        },
      ],
    },
    {
      id: "FIX-004",
      name: "Server-Side Request Forgery",
      fixturePath: "fixtures/express-ssrf",
      groundTruth: [
        {
          title:
            "SSRF via unvalidated URL passed to an outbound HTTP request",
          category: "ssrf",
          severity: "high",
          filePath: "app.ts",
          startLine: 22,
          endLine: 24,
          cwe: "CWE-918",
        },
      ],
    },
    {
      id: "FIX-005",
      name: "Insecure Deserialization",
      fixturePath: "fixtures/express-deserialization",
      groundTruth: [
        {
          title:
            "Insecure deserialization of attacker-controlled cookie payload",
          category: "insecure_deserialization",
          severity: "critical",
          filePath: "app.ts",
          startLine: 26,
          endLine: 28,
          cwe: "CWE-502",
        },
      ],
    },
  ];
}

export function getEvaluationCase(id: string): EvaluationCase | undefined {
  return listEvaluationCases().find((c) => c.id === id);
}

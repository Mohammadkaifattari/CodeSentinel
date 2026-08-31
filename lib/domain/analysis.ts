import type { FindingCategory, Severity } from "./finding";

/**
 * The analysis domain is the modular core of the product.
 *
 * Security review is the working target. Every domain-specific constant lives
 * here — category labels, severity ramps, evaluation weightings — so that
 * retargeting the product to another analysis domain requires changing only
 * this module and its copy, never the app shell, run engine, trajectory
 * viewer, or evaluation views.
 */
export interface AnalysisDomainConfig {
  id: string;
  label: string;
  categories: CategoryConfig[];
  severities: SeverityConfig[];
  metricWeights: { precision: number; recall: number };
}

export interface CategoryConfig {
  id: FindingCategory;
  label: string;
  cweHint: string | null;
}

export interface SeverityConfig {
  id: Severity;
  label: string;
  rank: number;
}

export const SECURITY_DOMAIN: AnalysisDomainConfig = {
  id: "security-review",
  label: "Application Security Review",
  categories: [
    { id: "sql_injection", label: "SQL Injection", cweHint: "CWE-89" },
    { id: "xss", label: "Cross-Site Scripting", cweHint: "CWE-79" },
    { id: "path_traversal", label: "Path Traversal", cweHint: "CWE-22" },
    { id: "ssrf", label: "Server-Side Request Forgery", cweHint: "CWE-918" },
    {
      id: "insecure_deserialization",
      label: "Insecure Deserialization",
      cweHint: "CWE-502",
    },
    { id: "command_injection", label: "Command Injection", cweHint: "CWE-78" },
    { id: "auth_bypass", label: "Authorization Bypass", cweHint: "CWE-862" },
    {
      id: "information_disclosure",
      label: "Information Disclosure",
      cweHint: "CWE-200",
    },
    { id: "other", label: "Other", cweHint: null },
  ],
  severities: [
    { id: "critical", label: "Critical", rank: 4 },
    { id: "high", label: "High", rank: 3 },
    { id: "medium", label: "Medium", rank: 2 },
    { id: "low", label: "Low", rank: 1 },
  ],
  metricWeights: { precision: 0.6, recall: 0.4 },
};

export function getSeverityConfig(id: Severity): SeverityConfig {
  const found = SECURITY_DOMAIN.severities.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown severity: ${id}`);
  return found;
}

export function getCategoryConfig(
  id: FindingCategory,
): CategoryConfig | undefined {
  return SECURITY_DOMAIN.categories.find((c) => c.id === id);
}

export function severityRank(id: Severity): number {
  return getSeverityConfig(id).rank;
}

const SEVERITY_ORDER: Severity[] = [
  "critical",
  "high",
  "medium",
  "low",
];

export function severityRankValue(id: Severity): number {
  return SEVERITY_ORDER.indexOf(id) === -1 ? 99 : SEVERITY_ORDER.indexOf(id);
}

export const SEVERITIES: Severity[] = SEVERITY_ORDER;

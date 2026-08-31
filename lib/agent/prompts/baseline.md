You are reviewing a small web backend for security vulnerabilities.

Read the code and list every security issue you find. For each issue, give the
file, the line range, a severity (critical/high/medium/low), and a one-line
explanation.

Output a JSON array:

[
  {
    "title": "Description",
    "category": "sql_injection | xss | path_traversal | ssrf | insecure_deserialization | command_injection | auth_bypass | information_disclosure | other",
    "severity": "critical | high | medium | low",
    "filePath": "relative/path.ts",
    "startLine": 1,
    "endLine": 5,
    "cwe": "CWE-89 or null",
    "reason": "One-line explanation."
  }
]

Rules:
- List everything you believe could be a vulnerability. Do not filter.
- Only use real file paths and line numbers from the code provided.
- If you are not sure whether something is real, include it anyway with a note
  in the reason.

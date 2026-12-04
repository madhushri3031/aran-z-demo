// The one fictional incident that threads through the story. Fixed IDs, hand-written.
// Every finding links to the others on the same attack path.

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface IncidentFinding {
  id: string;
  module: string; // module id from data/modules.json
  severity: Severity;
  title: string;
  resource: string;
  detail: string;
  fix: string;
}

export const INCIDENT = {
  id: "INC-0427",
  name: "Exposed invoices path",
  summary: "payments-api has an SSRF flaw and runs a vulnerable image. Its pod can assume svc-deploy, an over-privileged role that reads acme-prod-invoices, a public bucket holding customer PII.",
  account: "acme-prod",
} as const;

export const INCIDENT_FINDINGS: IncidentFinding[] = [
  { id: "CSPM-1042", module: "cspm", severity: "critical", title: "Bucket allows public read", resource: "s3://acme-prod-invoices",
    detail: "The bucket policy grants s3:GetObject to every principal. Block Public Access is off at bucket level.", fix: "Turn on Block Public Access and remove the public statement." },
  { id: "KSPM-0318", module: "kspm", severity: "high", title: "Container runs as privileged", resource: "payments/deploy/payments-api",
    detail: "securityContext.privileged is true and the service-account token is mounted automatically.", fix: "Set privileged to false and automountServiceAccountToken to false." },
  { id: "CWPP-2207", module: "cwpp", severity: "critical", title: "CVE-2099-0142 in fastxml-parse 3.2.1", resource: "payments-api:2.14.3",
    detail: "Critical flaw: crafted XML leads to remote code execution. A fix exists.", fix: "Rebuild the image with fastxml-parse 3.2.4 or later." },
  { id: "CWPP-RT-0091", module: "cwpp", severity: "high", title: "Unexpected outbound call to the instance metadata address", resource: "payments/payments-api-7c9f",
    detail: "Process curl, parent sh, contacted 169.254.169.254 from inside the container.", fix: "Block metadata access from pods and require IMDSv2 with hop limit 1." },
  { id: "ASPM-0815", module: "aspm", severity: "high", title: "Server-side request forgery in preview endpoint", resource: "acme/payments-api: src/preview/fetch.ts:42",
    detail: "User-supplied URL is fetched without an allow-list (CWE-918).", fix: "Validate the URL against an allow-list and block link-local addresses." },
  { id: "CIEM-0001-SD", module: "ciem", severity: "critical", title: "Admin-equivalent access (Allow * on *)", resource: "arn:aws:iam::123456789012:role/svc-deploy",
    detail: "Granted by the inline policy deploy-all. Rule CIEM-001.", fix: "Replace with a scoped deployment policy." },
  { id: "CIEM-0003-SD", module: "ciem", severity: "critical", title: "Can escalate its own privileges", resource: "arn:aws:iam::123456789012:role/svc-deploy",
    detail: "iam:PutRolePolicy on its own role. Rule CIEM-003.", fix: "Remove iam:* actions from the deployment role." },
];

export const incidentFinding = (id: string): IncidentFinding | undefined => INCIDENT_FINDINGS.find((f) => f.id === id);

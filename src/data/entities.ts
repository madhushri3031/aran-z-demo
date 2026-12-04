// Shared fictional entities. Every name, ID and address here is invented.
// Account IDs are AWS documentation placeholders; IPs are RFC 5737 documentation ranges.

export const ORG = { name: "Acme Corp", domain: "example.com" } as const;

export interface Account { id: string; name: string; provider: "AWS" | "GCP" | "Azure"; ref: string; env: string; regions: string[]; assets: number; connected: string; }
export const ACCOUNTS: Account[] = [
  { id: "acme-prod", name: "acme-prod", provider: "AWS", ref: "123456789012", env: "Production", regions: ["eu-west-1", "us-east-1"], assets: 1842, connected: "Read-only role" },
  { id: "acme-staging", name: "acme-staging", provider: "AWS", ref: "111122223333", env: "Staging", regions: ["eu-west-1"], assets: 612, connected: "Read-only role" },
  { id: "acme-analytics", name: "acme-analytics", provider: "GCP", ref: "acme-analytics-prj", env: "Analytics", regions: ["europe-west2"], assets: 377, connected: "Viewer service account" },
  { id: "acme-corp", name: "acme-corp", provider: "Azure", ref: "00000000-0000-0000-0000-000000000000", env: "Corporate IT", regions: ["westeurope"], assets: 529, connected: "Reader app registration" },
];

export const CLUSTERS = [
  { id: "acme-prod-eks", account: "acme-prod", nodes: 18, version: "1.31" },
  { id: "acme-staging-eks", account: "acme-staging", nodes: 6, version: "1.31" },
  { id: "acme-analytics-gke", account: "acme-analytics", nodes: 9, version: "1.30" },
] as const;

export const NAMESPACES = ["payments", "checkout", "platform", "observability", "ledger", "identity", "data-jobs"] as const;

export const WORKLOADS = [
  { id: "payments-api", namespace: "payments", image: "payments-api:2.14.3", repo: "acme/payments-api" },
  { id: "checkout-web", namespace: "checkout", image: "checkout-web:5.2.0", repo: "acme/checkout-web" },
  { id: "ledger-worker", namespace: "ledger", image: "ledger-worker:1.9.7", repo: "acme/ledger-worker" },
  { id: "identity-gateway", namespace: "identity", image: "identity-gateway:3.0.1", repo: "acme/identity-gateway" },
  { id: "report-builder", namespace: "data-jobs", image: "report-builder:0.8.4", repo: "acme/report-builder" },
  { id: "metrics-relay", namespace: "observability", image: "metrics-relay:4.4.0", repo: "acme/metrics-relay" },
] as const;

export const IDENTITIES = [
  { id: "svc-deploy", type: "Role", account: "acme-prod" },
  { id: "svc-ci", type: "Role", account: "acme-prod" },
  { id: "analyst-ro", type: "Role", account: "acme-analytics" },
  { id: "breakglass-admin", type: "Role", account: "acme-prod" },
  { id: "alex.doe@example.com", type: "User", account: "acme-prod" },
  { id: "sam.lee@example.com", type: "User", account: "acme-staging" },
  { id: "jo.park@example.com", type: "User", account: "acme-corp" },
] as const;

export const BUCKETS = ["acme-prod-invoices", "acme-prod-logs", "acme-staging-artifacts", "acme-analytics-exports", "acme-corp-backups"] as const;

export const IPS = { attacker: "203.0.113.45", egress: "198.51.100.17", internalLb: "192.0.2.10" } as const;

export const arn = (account: string, principal: "role" | "user", name: string): string => {
  const a = ACCOUNTS.find((x) => x.id === account);
  return `arn:aws:iam::${a ? a.ref : "123456789012"}:${principal}/${name}`;
};

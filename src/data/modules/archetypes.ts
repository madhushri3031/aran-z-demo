// Table archetypes: column wording and default value pools, so each module's table reads naturally.
import type { Cols } from "./types.ts";

const ACCTS = ["acme-prod", "acme-staging", "acme-analytics", "acme-corp"];
const NS = ["payments", "checkout", "platform", "observability", "ledger", "identity", "data-jobs"];
const REPOS = ["acme/payments-api", "acme/checkout-web", "acme/ledger-worker", "acme/identity-gateway", "acme/report-builder", "acme/metrics-relay"];
const IDS = ["svc-deploy", "svc-ci", "analyst-ro", "breakglass-admin", "alex.doe@example.com", "sam.lee@example.com", "jo.park@example.com"];

export interface Archetype { cols: Cols; res: string[]; where: string[]; extra: string[] }

export const ARCHETYPES: Record<string, Archetype> = {
  posture: { cols: { title: "Check", res: "Resource", where: "Account", extra: "Region" },
    res: ["s3://acme-prod-logs", "sg-0f3a9c2e5b7d", "vpc-0c41e7aa", "db-ledger-primary", "trail/acme-org"], where: ACCTS, extra: ["eu-west-1", "us-east-1", "europe-west2", "westeurope"] },
  workload: { cols: { title: "Finding", res: "Workload", where: "Namespace", extra: "Image" },
    res: ["payments-api", "checkout-web", "ledger-worker", "identity-gateway", "report-builder", "metrics-relay"], where: NS,
    extra: ["payments-api:2.14.3", "checkout-web:5.2.0", "ledger-worker:1.9.7", "identity-gateway:3.0.1", "report-builder:0.8.4", "metrics-relay:4.4.0"] },
  identity: { cols: { title: "Rule", res: "Identity", where: "Account", extra: "Type" }, res: IDS, where: ACCTS, extra: ["Role", "User", "Group"] },
  code: { cols: { title: "Rule", res: "Repository", where: "Location", extra: "CWE" }, res: REPOS,
    where: ["src/api/orders.ts", "src/auth/session.ts", "src/preview/fetch.ts", "src/export/download.ts", "src/admin/routes.ts", "src/db/query.ts"], extra: ["CWE-79", "CWE-89", "CWE-22"] },
};

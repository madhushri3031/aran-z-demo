// Per-module content for the generic template: KPI tiles, charts and finding wording.
// Every value is fictional. Numbers come from the seeded generator in build.ts; this file only
// names things.
import type { ModuleSpec } from "./types.ts";

const ACCTS = ["acme-prod", "acme-staging", "acme-analytics", "acme-corp"];
const NS = ["payments", "checkout", "platform", "observability", "ledger", "identity"];
const IMAGES = ["payments-api", "checkout-web", "ledger-worker", "identity-gateway", "report-builder", "metrics-relay"];
// Compliance frameworks named by the CSPM widget.
export const FRAMEWORKS = ["CIS AWS", "PCI DSS", "SOC 2", "ISO 27001", "NIST 800-53"];

export const SPECS: Record<string, ModuleSpec> = {
  cspm: {
    kpis: [
      { l: "Pass rate", v: [68, 76], u: "%", sub: "in 30 days" },
      { l: "Failing checks", v: "open", down: true },
      { l: "Checks evaluated", v: [2400, 2900], sub: "across 4 accounts" },
      { l: "Last scan", v: [6, 40], u: " min ago", nd: true, sub: "acme-prod and 3 more" },
    ],
    charts: [
      { k: "sev", t: "Failing checks by severity" },
      { k: "bar", t: "Failing checks by service", cats: ["S3", "IAM", "EC2", "RDS", "CloudTrail", "KMS", "Lambda", "VPC"], r: [4, 46], of: "open" },
      { k: "line", t: "Pass rate", s: "Last 30 days", name: "Pass rate", kpi: 0, u: "%", max: 100 },
      { k: "stack", t: "Failures by account", cats: ACCTS, r: [0, 30], of: "open" },
    ],
    f: [
      { t: "Root account has no hardware MFA", w: "The root user signs in with a password and a virtual MFA device only.", x: "Register a hardware MFA key for the root user and store the credentials offline.", r: ["root (account)"], sev: "high" },
      { t: "CloudTrail is not on in every region", w: "Two regions have no trail, so API calls there are not recorded.", x: "Create one multi-region trail with log file validation on.", r: ["trail/acme-org"], sev: "high" },
      { t: "Security group allows SSH from anywhere", w: "Port 22 is open to 0.0.0.0/0.", x: "Limit port 22 to the bastion range, or use a session manager instead of SSH.", r: ["sg-0f3a9c2e5b7d", "sg-07b1d4e6a2c9"], sev: "high" },
      { t: "Database snapshot is shared publicly", w: "The snapshot can be copied by any account.", x: "Make the snapshot private and check who copied it.", r: ["db-ledger-snap-1108"], sev: "critical" },
      { t: "EBS default encryption is off", w: "New volumes in this region are created unencrypted.", x: "Turn on EBS encryption by default in every region you use.", r: ["eu-west-1 (region setting)", "us-east-1 (region setting)"], sev: "medium" },
      { t: "KMS key rotation is off", w: "The customer-managed key has never been rotated.", x: "Turn on automatic yearly rotation.", r: ["key/ledger-data", "key/invoices"], sev: "medium" },
      { t: "Access key older than 90 days", w: "The key was created 214 days ago and is still active.", x: "Create a new key, update its users, then delete the old one.", r: ["svc-ci", "alex.doe@example.com"], sev: "low" },
    ],
    fixtures: { "CSPM-1042": { where: "acme-prod", extra: "eu-west-1" } },
  },
  kspm: {
    cols: { where: "Namespace", extra: "Cluster" },
    kpis: [
      { l: "Pass rate", v: [74, 84], u: "%", sub: "in 30 days" },
      { l: "Failing checks", v: "open", down: true },
      { l: "Checks evaluated", v: [1100, 1500], sub: "across 3 clusters" },
      { l: "Last scan", v: [4, 30], u: " min ago", nd: true, sub: "acme-prod-eks" },
    ],
    charts: [
      { k: "bar", t: "Failures by namespace", cats: NS, r: [3, 38], of: "open" },
      { k: "sev", t: "Failing checks by severity" },
      { k: "line", t: "Pass rate", s: "Last 30 days", name: "Pass rate", kpi: 0, u: "%", max: 100 },
      { k: "heat", t: "Failures by cluster and namespace", x: NS, y: ["acme-prod-eks", "acme-staging-eks", "acme-analytics-gke"], r: [0, 14], of: "open" },
    ],
    res: ["payments/deploy/payments-api", "checkout/deploy/checkout-web", "ledger/deploy/ledger-worker", "identity/deploy/identity-gateway", "platform/ds/log-shipper"],
    where: NS, extra: ["acme-prod-eks", "acme-staging-eks", "acme-analytics-gke"],
    f: [
      { t: "Pod uses the host network", w: "hostNetwork is true, so the pod shares the node's network stack.", x: "Set hostNetwork to false unless the workload is a node agent.", sev: "high" },
      { t: "Container has no CPU or memory limits", w: "resources.limits is not set.", x: "Set CPU and memory limits that match observed use.", sev: "medium" },
      { t: "Workload uses the default service account", w: "No serviceAccountName is set, so the namespace default is used.", x: "Create a dedicated service account with only the permissions it needs.", sev: "medium" },
      { t: "Secret exposed as an environment variable", w: "A Secret is mapped into env, where it shows up in crash dumps and logs.", x: "Mount the Secret as a read-only file instead.", sev: "medium" },
      { t: "API server audit logging is off", w: "The cluster sends no audit events.", x: "Turn on audit logging for the API server.", r: ["cluster settings"], sev: "high" },
      { t: "Image pulled with the latest tag", w: "The image reference has no fixed tag or digest.", x: "Pin images by digest.", sev: "low" },
      { t: "Namespace has no NetworkPolicy", w: "Every pod in the namespace accepts traffic from every other pod.", x: "Add a default-deny NetworkPolicy, then allow the flows you need.", r: ["namespace"], sev: "medium" },
    ],
    fixtures: { "KSPM-0318": { where: "payments", extra: "acme-prod-eks" } },
  },
  cwpp: {
    kpis: [
      { l: "Images scanned", v: [140, 220], sub: "in 30 days" },
      { l: "Critical vulnerabilities", v: "critical", down: true },
      { l: "Runtime alerts", v: [20, 60], down: true, sub: "last 24 hours" },
      { l: "Workloads protected", v: [300, 420] },
    ],
    charts: [
      { k: "sev", t: "Vulnerabilities by severity" },
      { k: "bar", t: "Most critical vulnerabilities by image", cats: IMAGES, r: [0, 9] },
      { k: "bar", t: "Vulnerabilities by OS", cats: ["Debian 12", "Alpine 3.20", "Ubuntu 24.04", "Distroless", "Amazon Linux 2023"], r: [6, 80], of: "open" },
      { k: "area", t: "Runtime alerts", s: "Last 30 days", name: "Alerts per day", kpi: 2 },
    ],
    f: [
      { t: "CVE-2099-0311 in libpng-lite 1.6.2", w: "High-severity flaw in an image library. A fix exists.", x: "Rebuild on the patched base image.", sev: "high" },
      { t: "Shell started in a container", w: "Process bash started, parent node, in a running container.", x: "Investigate the session, then remove shells from the image.", sev: "high" },
      { t: "Container runs as root", w: "The image has no USER instruction.", x: "Add a non-root user and set runAsNonRoot.", sev: "medium" },
      { t: "Write below /etc in a container", w: "A process changed /etc/hosts at runtime.", x: "Use a read-only root file system.", sev: "medium" },
      { t: "CVE-2099-0188 in openssl-lite 3.0.9", w: "Medium-severity flaw. A fix exists.", x: "Update the base image.", sev: "medium" },
      { t: "Package manager run at runtime", w: "apt-get ran inside a running container.", x: "Install packages at build time only.", sev: "low" },
    ],
    fixtures: { "CWPP-2207": { res: "payments-api", where: "payments", extra: "payments-api:2.14.3" }, "CWPP-RT-0091": { res: "payments-api", where: "payments", extra: "payments-api:2.14.3" } },
  },
  ciem: {
    kpis: [
      { l: "Identities analysed", v: [180, 260] },
      { l: "Critical identities", v: "critical", down: true },
      { l: "Unused permissions", v: [55, 72], u: "%", down: true, sub: "of granted" },
      { l: "Admin-equivalent identities", v: [4, 9], down: true },
    ],
    charts: [
      { k: "bar", t: "Findings by rule", cats: ["Admin-equivalent access", "Can escalate privileges", "No MFA", "Unused access key", "External trust", "Wildcard PassRole"], r: [1, 24], of: "open" },
      { k: "sev", t: "Findings by severity" },
      { k: "bar", t: "Riskiest identities", s: "Risk score out of 100", cats: ["svc-deploy", "breakglass-admin", "svc-ci", "alex.doe@example.com", "analyst-ro"], r: [30, 96], ranked: true },
      { k: "line", t: "Unused permissions", s: "Last 30 days", name: "Unused", kpi: 2, u: "%", max: 100 },
    ],
    f: [
      { t: "Console user has no MFA", w: "The user can sign in to the console with a password only.", x: "Require MFA for console sign-in.", r: ["alex.doe@example.com", "sam.lee@example.com", "jo.park@example.com"], e: "User", sev: "high" },
      { t: "Access key unused for 120 days", w: "The key is active but has not been used since July.", x: "Deactivate the key, then delete it after 30 days.", r: ["svc-ci", "jo.park@example.com", "analyst-ro"], sev: "medium" },
      { t: "Role trusts an external account without an external ID", w: "The trust policy allows a third-party account with no condition.", x: "Add an external ID condition.", r: ["analyst-ro", "vendor-audit"], e: "Role", sev: "high" },
      { t: "PassRole allowed on any role", w: "iam:PassRole is granted on resource *.", x: "Limit PassRole to the roles the service needs.", r: ["svc-ci", "svc-deploy"], e: "Role", sev: "high" },
      { t: "Admin role not used in 90 days", w: "The break-glass role has admin access and no recent use.", x: "Keep it, but require approval and alert on use.", r: ["breakglass-admin"], e: "Role", sev: "low" },
    ],
    fixtures: { "CIEM-0001-SD": { res: "svc-deploy", where: "acme-prod", extra: "Role" }, "CIEM-0003-SD": { res: "svc-deploy", where: "acme-prod", extra: "Role" } },
  },
  aspm: {
    kpis: [
      { l: "Open findings", v: "open", down: true },
      { l: "Critical and high", v: [18, 40], down: true },
      { l: "Repositories scanned", v: [24, 40] },
      { l: "Mean time to fix", v: [6, 14], u: " days", d: 1, down: true },
    ],
    charts: [
      { k: "line", t: "Open findings", s: "Last 30 days", name: "Open", kpi: 0 },
      { k: "bar", t: "Most common rules", cats: ["sql-injection", "xss-reflected", "ssrf", "hardcoded-credential", "path-traversal", "weak-hash"], r: [2, 26], of: "open" },
      { k: "bar", t: "Most common CWEs", cats: ["CWE-79", "CWE-89", "CWE-918", "CWE-22", "CWE-798", "CWE-327"], r: [2, 30] },
      { k: "sev", t: "Findings by severity" },
    ],
    f: [
      { t: "SQL query built from user input", w: "A request parameter is concatenated into a query string.", x: "Use a parameterised query.", where: "src/db/query.ts", e: "CWE-89", sev: "high" },
      { t: "Reflected cross-site scripting", w: "A query parameter is written into the page without encoding.", x: "Encode output, or render with a template that escapes by default.", where: "src/api/orders.ts", e: "CWE-79", sev: "medium" },
      { t: "Hard-coded credential in source", w: "A credential-shaped string is assigned in config code. Value not shown.", x: "Move it to the secrets vault and rotate it.", where: "src/auth/session.ts", e: "CWE-798", sev: "high" },
      { t: "Path traversal in file download", w: "The file name from the request is joined to a base path without checks.", x: "Resolve the path and check it stays inside the base folder.", where: "src/export/download.ts", e: "CWE-22", sev: "high" },
      { t: "Weak hash for passwords", w: "Passwords are hashed with a fast general-purpose hash.", x: "Use a password hashing function such as Argon2id.", where: "src/auth/session.ts", e: "CWE-327", sev: "medium" },
      { t: "Missing authorisation check on admin route", w: "The route checks sign-in but not role.", x: "Add a role check.", where: "src/admin/routes.ts", e: "CWE-862", sev: "medium" },
    ],
    fixtures: { "ASPM-0815": { res: "acme/payments-api", where: "src/preview/fetch.ts:42", extra: "CWE-918" } },
  },
};

import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { PublicReportRecord, WorkloadCostReport, WorkloadLineInput } from './types';

export interface LeadRecord {
  id: string;
  createdAt: string;
  reportId: string;
  email: string;
  companyName: string;
  role: string;
  monthlySpendBand: string;
  wantsPriceAlerts: boolean;
  wantsMeterlineCall: boolean;
  emailSent: boolean;
}

interface LocalStoreData {
  reports: Record<string, PublicReportRecord>;
  leads: LeadRecord[];
  rateLimits: Record<string, { count: number; windowResetAt: string }>;
  dailySpend: Record<string, { usdSpent: number; requestCount: number }>;
}

const DEFAULT_LOCAL_STORE: LocalStoreData = {
  reports: {},
  leads: [],
  rateLimits: {},
  dailySpend: {},
};

let schemaPromise: Promise<void> | null = null;

export function hasDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }
  return neon(url);
}

export async function ensurePostgresSchema(): Promise<void> {
  if (!hasDatabaseConfigured()) return;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    const sql = getSql();
    await sql`
      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        input_json JSONB NOT NULL,
        result_json JSONB NOT NULL,
        current_monthly_usd NUMERIC(12, 2) NOT NULL,
        optimized_monthly_usd NUMERIC(12, 2) NOT NULL,
        annual_savings_usd NUMERIC(12, 2) NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        report_id TEXT REFERENCES reports(id) ON DELETE SET NULL,
        email TEXT NOT NULL,
        company_name TEXT,
        role TEXT,
        monthly_spend_band TEXT,
        wants_price_alerts BOOLEAN NOT NULL DEFAULT FALSE,
        wants_meterline_call BOOLEAN NOT NULL DEFAULT FALSE,
        email_sent BOOLEAN NOT NULL DEFAULT FALSE
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS rate_limits (
        bucket_key TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        window_reset_at TIMESTAMPTZ NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS daily_llm_spend (
        spend_date DATE PRIMARY KEY,
        usd_spent NUMERIC(10, 6) NOT NULL DEFAULT 0,
        request_count INTEGER NOT NULL DEFAULT 0
      )
    `;
  })().catch((err) => {
    schemaPromise = null;
    throw err;
  });

  return schemaPromise;
}

function getLocalStorePath(): string {
  if (process.env.VERCEL || process.env.NETLIFY) {
    return path.join(os.tmpdir(), 'burncut-local-store.json');
  }
  return path.join(process.cwd(), '.data', 'store.json');
}

export async function readLocalStore(): Promise<LocalStoreData> {
  const filePath = getLocalStorePath();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      reports: parsed.reports ?? {},
      leads: parsed.leads ?? [],
      rateLimits: parsed.rateLimits ?? {},
      dailySpend: parsed.dailySpend ?? {},
    };
  } catch {
    return structuredClone(DEFAULT_LOCAL_STORE);
  }
}

export async function writeLocalStore(data: LocalStoreData): Promise<void> {
  const filePath = getLocalStorePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

export function generateShortId(): string {
  return crypto.randomBytes(6).toString('base64url');
}

export async function savePublicReport(
  inputLines: WorkloadLineInput[],
  report: WorkloadCostReport,
): Promise<PublicReportRecord> {
  const id = generateShortId();
  const createdAt = new Date().toISOString();
  // Strip any transient UI-only metadata before persisting public snapshot
  const sanitizedInputs: WorkloadLineInput[] = inputLines.map((line) => ({
    ...line,
    inferredFields: undefined,
  }));

  const record: PublicReportRecord = {
    id,
    createdAt,
    inputLines: sanitizedInputs,
    report,
  };

  if (hasDatabaseConfigured()) {
    await ensurePostgresSchema();
    const sql = getSql();
    await sql`
      INSERT INTO reports (
        id,
        created_at,
        input_json,
        result_json,
        current_monthly_usd,
        optimized_monthly_usd,
        annual_savings_usd
      ) VALUES (
        ${id},
        ${createdAt}::timestamptz,
        ${JSON.stringify(sanitizedInputs)}::jsonb,
        ${JSON.stringify(report)}::jsonb,
        ${report.totalCurrentMonthlyUsd},
        ${report.totalOptimizedListMonthlyUsd},
        ${report.annualListSavingsUsd}
      )
    `;
    return record;
  }

  const store = await readLocalStore();
  store.reports[id] = record;
  await writeLocalStore(store);
  return record;
}

export async function getPublicReportById(id: string): Promise<PublicReportRecord | null> {
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) {
    return null;
  }

  if (hasDatabaseConfigured()) {
    await ensurePostgresSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, created_at, input_json, result_json
      FROM reports
      WHERE id = ${id}
      LIMIT 1
    `;
    const row = rows[0] as
      | {
          id: string;
          created_at: string | Date;
          input_json: WorkloadLineInput[];
          result_json: WorkloadCostReport;
        }
      | undefined;
    if (!row) return null;
    return {
      id: row.id,
      createdAt:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      inputLines: row.input_json,
      report: row.result_json,
    };
  }

  const store = await readLocalStore();
  return store.reports[id] ?? null;
}

export async function saveLead(input: Omit<LeadRecord, 'id' | 'createdAt'>): Promise<LeadRecord> {
  const lead: LeadRecord = {
    ...input,
    id: `lead_${generateShortId()}`,
    createdAt: new Date().toISOString(),
  };

  if (hasDatabaseConfigured()) {
    await ensurePostgresSchema();
    const sql = getSql();
    await sql`
      INSERT INTO leads (
        id,
        created_at,
        report_id,
        email,
        company_name,
        role,
        monthly_spend_band,
        wants_price_alerts,
        wants_meterline_call,
        email_sent
      ) VALUES (
        ${lead.id},
        ${lead.createdAt}::timestamptz,
        ${lead.reportId},
        ${lead.email},
        ${lead.companyName || null},
        ${lead.role || null},
        ${lead.monthlySpendBand || null},
        ${lead.wantsPriceAlerts},
        ${lead.wantsMeterlineCall},
        ${lead.emailSent}
      )
    `;
    return lead;
  }

  const store = await readLocalStore();
  store.leads.push(lead);
  await writeLocalStore(store);
  return lead;
}

export async function markLeadEmailSent(leadId: string): Promise<void> {
  if (hasDatabaseConfigured()) {
    await ensurePostgresSchema();
    const sql = getSql();
    await sql`UPDATE leads SET email_sent = TRUE WHERE id = ${leadId}`;
    return;
  }

  const store = await readLocalStore();
  const target = store.leads.find((l) => l.id === leadId);
  if (target) {
    target.emailSent = true;
    await writeLocalStore(store);
  }
}

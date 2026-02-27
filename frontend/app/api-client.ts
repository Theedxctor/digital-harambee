// API client — wraps all backend calls
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_URL}${path}`, {
        headers: { "Content-Type": "application/json", ...options?.headers },
        ...options,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(err.detail ?? "Request failed");
    }
    return res.json() as Promise<T>;
}

import type { Campaign, Contribution, Expenditure, ParsedTransaction } from "./types";

// ── Campaigns ────────────────────────────────────────────────────────────────
export const getCampaigns = () => apiFetch<Campaign[]>("/campaigns/");
export const getCampaign = (id: string) => apiFetch<Campaign>(`/campaigns/${id}`);
export const createCampaign = (data: Omit<Campaign, "id" | "current_amount" | "status" | "created_at">) =>
    apiFetch<Campaign>("/campaigns/", { method: "POST", body: JSON.stringify(data) });

// ── Contributions ────────────────────────────────────────────────────────────
export const parseSms = (sms_text: string) =>
    apiFetch<ParsedTransaction>("/contributions/parse", {
        method: "POST",
        body: JSON.stringify({ sms_text }),
    });

export const saveContribution = (data: {
    campaign_id: string;
    mpesa_code: string;
    amount: number;
    contributor_name?: string | null;
    phone?: string | null;
    sms_type?: string | null;
}) =>
    apiFetch<Contribution>("/contributions/", { method: "POST", body: JSON.stringify(data) });

export const getContributions = (campaign_id: string) =>
    apiFetch<Contribution[]>(`/contributions/${campaign_id}`);

// ── Expenditures ─────────────────────────────────────────────────────────────
export const getExpenditures = (campaign_id: string) =>
    apiFetch<Expenditure[]>(`/expenditures/${campaign_id}`);

export const createExpenditure = (data: {
    campaign_id: string;
    amount: number;
    description?: string;
    receipt_url?: string;
}) =>
    apiFetch<Expenditure>("/expenditures/", { method: "POST", body: JSON.stringify(data) });

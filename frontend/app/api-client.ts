import { supabase } from "./supabase-client";

// API client — wraps all backend calls
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const { data: { session } } = await supabase.auth.getSession();

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
    }

    const res = await fetch(`${API_URL}${path}`, {
        headers: { ...headers, ...options?.headers },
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
export const getCampaignsMe = () => apiFetch<Campaign[]>("/campaigns/me");
export const getCampaign = (id: string) => apiFetch<Campaign>(`/campaigns/${id}`);
export const createCampaign = (data: Omit<Campaign, "id" | "current_amount" | "status" | "created_at"> & { is_private?: boolean }) =>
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

// ── M-Pesa ───────────────────────────────────────────────────────────────────
export const initiateStkPush = (data: {
    phone: string;
    amount: number;
    campaign_id: string;
    account_ref: string;
    description?: string;
    contributor_name?: string;
}) =>
    apiFetch<{ merchant_request_id: string; checkout_request_id: string; response_description: string; customer_message: string; }>(
        "/mpesa/stk-push",
        { method: "POST", body: JSON.stringify(data) }
    );

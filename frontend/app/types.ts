// Shared TypeScript types for Digital Harambee

export interface Campaign {
    id: string;
    title: string;
    description: string | null;
    target_amount: number;
    current_amount: number;
    category: string | null;
    status: "active" | "closed";
    is_private?: boolean;
    created_at: string;
}

export interface Contribution {
    id: string;
    campaign_id: string;
    amount: number;
    contributor_name: string | null;
    phone: string | null;
    mpesa_code: string;
    sms_type: "received" | "buygoods" | "paybill" | null;
    is_verified: boolean;
    created_at: string;
}

export interface Expenditure {
    id: string;
    campaign_id: string;
    amount: number;
    description: string | null;
    receipt_url: string | null;
    created_at: string;
}

export interface ParsedTransaction {
    transaction_code: string;
    amount: number;
    sms_type: "received" | "buygoods" | "paybill";
    contributor_name: string | null;
    phone: string | null;
    business_name: string | null;
    till_number: string | null;
    account_number: string | null;
    date: string;
    time: string;
}

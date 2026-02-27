"use client";

import { useEffect, useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    ChevronRight,
    Clipboard,
    CreditCard,
    Loader2,
    Plus,
    Receipt,
    Smartphone,
    X,
} from "lucide-react";
import {
    createCampaign,
    createExpenditure,
    getCampaignsMe,
    initiateStkPush,
    parseSms,
    saveContribution,
} from "../api-client";
import { useAuth } from "../auth-context";
import { useRouter } from "next/navigation";
import type { Campaign, ParsedTransaction } from "../types";

function formatKsh(n: number) {
    return `KSh ${Number(n).toLocaleString("en-KE", { minimumFractionDigits: 0 })}`;
}

// ── Toast notification ──────────────────────────────────────────────────────
function Toast({ msg, type, onClose }: { msg: string; type: "success" | "error"; onClose: () => void }) {
    useEffect(() => {
        const t = setTimeout(onClose, 4000);
        return () => clearTimeout(t);
    }, [onClose]);
    return (
        <div
            style={{
                position: "fixed",
                bottom: 24,
                right: 24,
                zIndex: 999,
                padding: "14px 20px",
                borderRadius: "var(--radius-md)",
                background: type === "success" ? "rgba(46,155,107,0.95)" : "rgba(200,50,50,0.95)",
                color: "#fff",
                fontWeight: 600,
                fontSize: 14,
                display: "flex",
                alignItems: "center",
                gap: 10,
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                backdropFilter: "blur(12px)",
                animation: "fadeUp 0.3s ease",
                maxWidth: 360,
            }}
        >
            {type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span style={{ flex: 1 }}>{msg}</span>
            <button onClick={onClose} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", padding: 2 }}>
                <X size={16} />
            </button>
        </div>
    );
}

// ── Section wrapper ─────────────────────────────────────────────────────────
function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="glass-card" style={{ padding: 28, marginBottom: 24 }}>
            <h2
                style={{
                    margin: "0 0 24px",
                    fontSize: 18,
                    fontWeight: 700,
                    color: "var(--text-primary)",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                }}
            >
                <span
                    style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: "rgba(46,155,107,0.15)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--green-400)",
                    }}
                >
                    {icon}
                </span>
                {title}
            </h2>
            {children}
        </div>
    );
}

// ── SMS Parser section ──────────────────────────────────────────────────────
function SmsParserSection({ campaigns }: { campaigns: Campaign[] }) {
    const [sms, setSms] = useState("");
    const [selectedCampaign, setSelectedCampaign] = useState("");
    const [parsed, setParsed] = useState<ParsedTransaction | null>(null);
    const [parsing, setParsing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [parseError, setParseError] = useState<string | null>(null);
    const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

    const handleParse = async () => {
        if (!sms.trim()) return;
        setParsing(true);
        setParseError(null);
        setParsed(null);
        try {
            const result = await parseSms(sms);
            setParsed(result);
        } catch (e: unknown) {
            setParseError(e instanceof Error ? e.message : "Parse failed");
        } finally {
            setParsing(false);
        }
    };

    const handleSave = async () => {
        if (!parsed || !selectedCampaign) return;
        setSaving(true);
        try {
            await saveContribution({
                campaign_id: selectedCampaign,
                mpesa_code: parsed.transaction_code,
                amount: parsed.amount,
                contributor_name: parsed.contributor_name,
                phone: parsed.phone,
                sms_type: parsed.sms_type,
            });
            setToast({ msg: `KSh ${parsed.amount.toLocaleString()} recorded successfully!`, type: "success" });
            setSms("");
            setParsed(null);
        } catch (e: unknown) {
            setToast({ msg: e instanceof Error ? e.message : "Save failed", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            <Section title="M-Pesa SMS Parser" icon={<Smartphone size={17} />}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                    {/* Left: input */}
                    <div>
                        <label className="form-label">Paste M-Pesa SMS</label>
                        <textarea
                            id="sms-input"
                            className="input-field"
                            value={sms}
                            onChange={(e) => setSms(e.target.value)}
                            placeholder={`RCE4H2KWPS confirmed. You have received Ksh1,000.00 from JOHN DOE 0712345678 on 27/2/26 at 10:23 AM. New M-PESA balance is Ksh5,000.00.`}
                            style={{ minHeight: 140, marginBottom: 12 }}
                        />

                        <label className="form-label" style={{ marginTop: 4 }}>Campaign</label>
                        <select
                            id="campaign-select"
                            className="input-field"
                            value={selectedCampaign}
                            onChange={(e) => setSelectedCampaign(e.target.value)}
                            style={{ marginBottom: 16, cursor: "pointer" }}
                        >
                            <option value="">— Select campaign —</option>
                            {campaigns.map((c) => (
                                <option key={c.id} value={c.id}>{c.title}</option>
                            ))}
                        </select>

                        <button
                            id="parse-btn"
                            className="btn-primary"
                            onClick={handleParse}
                            disabled={!sms.trim() || parsing}
                            style={{ width: "100%" }}
                        >
                            {parsing ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Clipboard size={16} />}
                            {parsing ? "Parsing…" : "Parse SMS"}
                        </button>

                        {parseError && (
                            <div style={{ marginTop: 12, padding: "10px 14px", background: "rgba(200,50,50,0.12)", border: "1px solid rgba(200,50,50,0.3)", borderRadius: "var(--radius-sm)", color: "#f87171", fontSize: 13 }}>
                                {parseError}
                            </div>
                        )}
                    </div>

                    {/* Right: parsed result */}
                    <div>
                        <label className="form-label">Parsed Result</label>
                        {!parsed && (
                            <div
                                style={{
                                    height: 140,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    border: "1px dashed var(--border)",
                                    borderRadius: "var(--radius-md)",
                                    color: "var(--text-muted)",
                                    fontSize: 13,
                                    flexDirection: "column",
                                    gap: 8,
                                }}
                            >
                                <Smartphone size={24} style={{ opacity: 0.3 }} />
                                <span>Paste an SMS and click Parse</span>
                            </div>
                        )}
                        {parsed && (
                            <div
                                style={{
                                    padding: 18,
                                    background: "rgba(46,155,107,0.06)",
                                    border: "1px solid rgba(46,155,107,0.25)",
                                    borderRadius: "var(--radius-md)",
                                    animation: "fadeUp 0.3s ease",
                                }}
                            >
                                {(
                                    [
                                        ["Type", parsed.sms_type],
                                        ["Code", parsed.transaction_code],
                                        ["Amount", formatKsh(parsed.amount)],
                                        parsed.contributor_name ? ["From", parsed.contributor_name] : null,
                                        parsed.phone ? ["Phone", parsed.phone] : null,
                                        parsed.business_name ? ["Business", parsed.business_name] : null,
                                        parsed.till_number ? ["Till No.", parsed.till_number] : null,
                                        parsed.account_number ? ["Account", parsed.account_number] : null,
                                        ["Date", `${parsed.date} at ${parsed.time}`],
                                    ] as (string[] | null)[]
                                )
                                    .filter((row): row is string[] => row !== null)
                                    .map(([k, v]) => (
                                        <div
                                            key={k}
                                            style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}
                                        >
                                            <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>{k}</span>
                                            <span style={{ fontSize: 13, color: k === "Amount" ? "var(--green-300)" : "var(--text-primary)", fontWeight: k === "Amount" ? 700 : 400 }}>
                                                {v}
                                            </span>
                                        </div>
                                    ))}

                                <button
                                    id="confirm-btn"
                                    className="btn-primary"
                                    onClick={handleSave}
                                    disabled={!selectedCampaign || saving}
                                    style={{ width: "100%", marginTop: 16 }}
                                >
                                    {saving ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : <CheckCircle2 size={15} />}
                                    {saving ? "Saving…" : "Confirm & Save"}
                                </button>
                                {!selectedCampaign && (
                                    <p style={{ margin: "8px 0 0", fontSize: 12, color: "var(--text-muted)", textAlign: "center" }}>
                                        Select a campaign first
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </Section>
        </>
    );
}

// ── New Campaign form ────────────────────────────────────────────────────────
function NewCampaignSection({ onCreated }: { onCreated: () => void }) {
    const [form, setForm] = useState({ title: "", description: "", target_amount: "", category: "", is_private: false });
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title || !form.target_amount) return;
        setSaving(true);
        try {
            await createCampaign({
                title: form.title,
                description: form.description || null,
                target_amount: Number(form.target_amount),
                category: form.category || null,
                is_private: form.is_private,
            });
            setToast({ msg: `Campaign "${form.title}" created!`, type: "success" });
            setForm({ title: "", description: "", target_amount: "", category: "", is_private: false });
            onCreated();
        } catch (e: unknown) {
            setToast({ msg: e instanceof Error ? e.message : "Failed", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            <Section title="Create New Campaign" icon={<Plus size={17} />}>
                <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                    <div>
                        <label className="form-label">Campaign Title *</label>
                        <input id="title-input" className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Help Wanjiku's Medical Bill" required />
                    </div>
                    <div>
                        <label className="form-label">Target Amount (KSh) *</label>
                        <input id="target-input" className="input-field" type="number" value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: e.target.value })} placeholder="200000" min={1} required />
                    </div>
                    <div>
                        <label className="form-label">Category</label>
                        <select id="category-select" className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ cursor: "pointer" }}>
                            <option value="">— Select —</option>
                            {["medical", "wedding", "education", "funeral", "business"].map((c) => (
                                <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                            ))}
                        </select>
                    </div>
                    <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 10 }}>
                        <input id="private-toggle" type="checkbox" checked={form.is_private} onChange={(e) => setForm({ ...form, is_private: e.target.checked })} style={{ width: 18, height: 18, accentColor: "var(--green-400)", cursor: "pointer", margin: 0 }} />
                        <label htmlFor="private-toggle" style={{ fontSize: 14, color: "var(--text-primary)", cursor: "pointer", userSelect: "none" }}>Make this campaign private (only visible via share link)</label>
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                        <label className="form-label">Description</label>
                        <textarea id="desc-input" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the campaign and its purpose…" style={{ minHeight: 80 }} />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                        <button id="create-campaign-btn" className="btn-primary" type="submit" disabled={saving} style={{ minWidth: 180 }}>
                            {saving ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Plus size={16} />}
                            {saving ? "Creating…" : "Create Campaign"}
                        </button>
                    </div>
                </form>
            </Section>
        </>
    );
}

// ── Expenditure form ─────────────────────────────────────────────────────────
function ExpenditureSection({ campaigns }: { campaigns: Campaign[] }) {
    const [form, setForm] = useState({ campaign_id: "", amount: "", description: "", receipt_url: "" });
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.campaign_id || !form.amount) return;
        setSaving(true);
        try {
            await createExpenditure({
                campaign_id: form.campaign_id,
                amount: Number(form.amount),
                description: form.description || undefined,
                receipt_url: form.receipt_url || undefined,
            });
            setToast({ msg: "Expenditure recorded!", type: "success" });
            setForm({ ...form, amount: "", description: "", receipt_url: "" });
        } catch (e: unknown) {
            setToast({ msg: e instanceof Error ? e.message : "Failed", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            <Section title="Log Expenditure" icon={<Receipt size={17} />}>
                <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                    <div>
                        <label className="form-label">Campaign *</label>
                        <select id="exp-campaign-select" className="input-field" value={form.campaign_id} onChange={(e) => setForm({ ...form, campaign_id: e.target.value })} required style={{ cursor: "pointer" }}>
                            <option value="">— Select campaign —</option>
                            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="form-label">Amount (KSh) *</label>
                        <input id="exp-amount-input" className="input-field" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="15000" min={1} required />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                        <label className="form-label">Description</label>
                        <input id="exp-desc-input" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Hospital admission fee — Kenyatta National Hospital" />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                        <label className="form-label">Receipt URL (proof of spend)</label>
                        <input id="exp-receipt-input" className="input-field" value={form.receipt_url} onChange={(e) => setForm({ ...form, receipt_url: e.target.value })} placeholder="https://drive.google.com/…" type="url" />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                        <button id="log-exp-btn" className="btn-primary" type="submit" disabled={saving} style={{ minWidth: 200 }}>
                            {saving ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Receipt size={16} />}
                            {saving ? "Saving…" : "Log Expenditure"}
                        </button>
                    </div>
                </form>
            </Section>
        </>
    );
}

// ── STK Push form ─────────────────────────────────────────────────────────────
function StkPushSection({ campaigns }: { campaigns: Campaign[] }) {
    const [form, setForm] = useState({ campaign_id: "", phone: "", amount: "", contributor_name: "" });
    const [sending, setSending] = useState(false);
    const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.campaign_id || !form.phone || !form.amount) return;
        setSending(true);
        try {
            const campaign = campaigns.find(c => c.id === form.campaign_id);
            // account_ref can be max 12 chars
            const ref = campaign ? campaign.title.replace(/[^a-zA-Z0-9]/g, "").substring(0, 12).toUpperCase() : "HARAMBEE";

            const res = await initiateStkPush({
                campaign_id: form.campaign_id,
                phone: form.phone,
                amount: Number(form.amount),
                account_ref: ref,
                contributor_name: form.contributor_name.trim() || undefined,
            });
            setToast({ msg: `STK Push sent! User should check phone. ${res.customer_message}`, type: "success" });
            setForm({ ...form, phone: "", amount: "", contributor_name: "" });
        } catch (e: unknown) {
            setToast({ msg: e instanceof Error ? e.message : "STK Push failed", type: "error" });
        } finally {
            setSending(false);
        }
    };

    return (
        <>
            {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            <Section title="Request Payment (STK Push)" icon={<CreditCard size={17} />}>
                <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                    <div style={{ gridColumn: "1 / -1" }}>
                        <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-secondary)" }}>
                            Enter a contributor's phone number and the amount. A payment prompt will appear immediately on their M-Pesa phone. Once they enter their PIN, the contribution will be automatically recorded here.
                        </p>
                    </div>
                    <div>
                        <label className="form-label">Campaign *</label>
                        <select id="stk-campaign-select" className="input-field" value={form.campaign_id} onChange={(e) => setForm({ ...form, campaign_id: e.target.value })} required style={{ cursor: "pointer" }}>
                            <option value="">— Select campaign —</option>
                            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="form-label">Amount (KSh) *</label>
                        <input id="stk-amount-input" className="input-field" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="1000" min={1} required />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, gridColumn: "1 / -1" }}>
                        <div>
                            <label className="form-label">Safaricom Phone Number *</label>
                            <input id="stk-phone-input" className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0712345678 or 254712345678" required />
                        </div>
                        <div>
                            <label className="form-label">Contributor Name <span style={{ color: "var(--text-muted)", fontSize: 12, fontWeight: 400 }}>(Optional)</span></label>
                            <input id="stk-name-input" className="input-field" value={form.contributor_name} onChange={(e) => setForm({ ...form, contributor_name: e.target.value })} placeholder="Name to display" />
                        </div>
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                        <button id="send-stk-btn" className="btn-primary" type="submit" disabled={sending} style={{ minWidth: 200 }}>
                            {sending ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <CreditCard size={16} />}
                            {sending ? "Initiating STK Push…" : "Send STK Push"}
                        </button>
                    </div>
                </form>
            </Section>
        </>
    );
}

// ── Admin page ───────────────────────────────────────────────────────────────
export default function AdminPage() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const { user, isLoading } = useAuth();
    const router = useRouter();

    const refresh = () => getCampaignsMe().then(setCampaigns).catch(() => { });

    useEffect(() => {
        if (!isLoading && !user) {
            router.push("/auth/login");
        } else if (user) {
            refresh();
        }
    }, [isLoading, user, router]);

    if (isLoading || !user) {
        return (
            <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Loader2 size={32} style={{ animation: "spin 1s linear infinite", color: "var(--green-400)" }} />
            </div>
        );
    }

    return (
        <div style={{ padding: "40px 24px 80px" }}>
            <div className="page-section" style={{ maxWidth: 900 }}>

                {/* Header */}
                <div style={{ marginBottom: 36 }}>
                    <div
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "4px 12px",
                            background: "rgba(245,166,35,0.12)",
                            border: "1px solid rgba(245,166,35,0.25)",
                            borderRadius: 99,
                            fontSize: 12,
                            color: "var(--gold-400)",
                            marginBottom: 12,
                            fontWeight: 600,
                        }}
                    >
                        Admin Dashboard
                    </div>
                    <h1 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 800, color: "var(--text-primary)" }}>
                        Campaign Management
                    </h1>
                    <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                        Parse M-Pesa SMS messages, create campaigns, and log verified expenditures.
                    </p>
                    <a href="/" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--green-400)", fontSize: 13, textDecoration: "none", marginTop: 12 }}>
                        View public campaigns <ChevronRight size={14} />
                    </a>
                </div>

                {/* Campaign summary chips */}
                {campaigns.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 28 }}>
                        {campaigns.map((c) => (
                            <a
                                key={c.id}
                                href={`/campaign/${c.id}`}
                                style={{
                                    padding: "8px 14px",
                                    borderRadius: "var(--radius-md)",
                                    background: "rgba(255,255,255,0.04)",
                                    border: "1px solid var(--border)",
                                    fontSize: 13,
                                    color: "var(--text-secondary)",
                                    textDecoration: "none",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                    transition: "all 0.2s",
                                }}
                            >
                                <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{c.title}</span>
                                <span style={{ color: "var(--green-400)", fontWeight: 700 }}>{formatKsh(Number(c.current_amount))}</span>
                            </a>
                        ))}
                    </div>
                )}

                <StkPushSection campaigns={campaigns} />
                <SmsParserSection campaigns={campaigns} />
                <NewCampaignSection onCreated={refresh} />
                <ExpenditureSection campaigns={campaigns} />
            </div>
        </div>
    );
}

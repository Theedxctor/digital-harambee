"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
    ArrowLeft,
    CheckCircle,
    Clock,
    ExternalLink,
    Loader2,
    Lock,
    Receipt,
    Users,
} from "lucide-react";
import { getCampaign, getContributions, getExpenditures } from "../../api-client";
import type { Campaign, Contribution, Expenditure } from "../../types";

function formatKsh(amount: number) {
    return `KSh ${Number(amount).toLocaleString("en-KE", { minimumFractionDigits: 0 })}`;
}

function timeAgo(dateStr: string) {
    const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

function SmsBadge({ type }: { type: string | null }) {
    const map: Record<string, string> = { received: "badge-received", buygoods: "badge-buygoods", paybill: "badge-paybill" };
    return <span className={`badge ${map[type ?? "received"] ?? "badge-received"}`}>{type ?? "received"}</span>;
}

export default function CampaignPage() {
    const params = useParams<{ id: string }>();
    const id = params.id;

    const [campaign, setCampaign] = useState<Campaign | null>(null);
    const [contributions, setContributions] = useState<Contribution[]>([]);
    const [expenditures, setExpenditures] = useState<Expenditure[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"contributions" | "expenditures">("contributions");

    useEffect(() => {
        if (!id) return;
        Promise.all([getCampaign(id), getContributions(id), getExpenditures(id)])
            .then(([c, contribs, exps]) => {
                setCampaign(c);
                setContributions(contribs);
                setExpenditures(exps);
            })
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
                <Loader2 size={36} style={{ color: "var(--green-400)", animation: "spin 1s linear infinite" }} />
            </div>
        );
    }

    if (!campaign) {
        return (
            <div style={{ textAlign: "center", padding: "80px 24px" }}>
                <p style={{ color: "var(--text-muted)" }}>Campaign not found.</p>
                <a href="/" className="btn-ghost" style={{ marginTop: 16 }}>← Back to campaigns</a>
            </div>
        );
    }

    const pct = Math.min(100, Math.round((Number(campaign.current_amount) / Number(campaign.target_amount)) * 100));
    const totalExpended = expenditures.reduce((s, e) => s + Number(e.amount), 0);

    return (
        <div style={{ padding: "40px 24px 80px" }}>
            <div className="page-section">

                {/* Back */}
                <a
                    href="/"
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text-muted)", textDecoration: "none", fontSize: 14, marginBottom: 28 }}
                >
                    <ArrowLeft size={15} /> All campaigns
                </a>

                {/* Header card */}
                <div
                    className="glass-card"
                    style={{
                        padding: 36,
                        marginBottom: 32,
                        background:
                            "linear-gradient(135deg, rgba(20,46,32,0.9) 0%, rgba(26,61,44,0.7) 100%)",
                    }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
                        <div>
                            <h1 style={{ margin: "0 0 8px", fontSize: "clamp(22px,4vw,34px)", fontWeight: 800, color: "var(--text-primary)" }}>
                                {campaign.title}
                            </h1>
                            {campaign.description && (
                                <p style={{ margin: 0, fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.7, maxWidth: 640 }}>
                                    {campaign.description}
                                </p>
                            )}
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end", height: "fit-content" }}>
                            {campaign.is_private && (
                                <span className="badge" style={{ background: "rgba(255,255,255,0.1)", color: "#fff", display: "inline-flex", alignItems: "center", gap: 4, height: "fit-content", fontSize: 13, padding: "6px 14px", border: "1px solid rgba(255,255,255,0.2)" }}>
                                    <Lock size={12} /> Private
                                </span>
                            )}
                            <span className={`badge badge-${campaign.status}`} style={{ height: "fit-content", fontSize: 13, padding: "6px 14px" }}>
                                {campaign.status}
                            </span>
                        </div>
                    </div>

                    {/* Progress */}
                    <div style={{ marginBottom: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                            <span style={{ fontSize: 28, fontWeight: 800, color: "var(--text-primary)" }}>
                                {formatKsh(Number(campaign.current_amount))}
                            </span>
                            <span style={{ fontSize: 28, fontWeight: 800, color: "var(--green-400)" }}>
                                {pct}%
                            </span>
                        </div>
                        <div style={{ height: 12, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden", position: "relative" }}>
                            <div
                                className="progress-shimmer"
                                style={{
                                    height: "100%",
                                    width: `${pct}%`,
                                    background: "linear-gradient(90deg, var(--green-700), var(--green-400))",
                                    borderRadius: 99,
                                    position: "relative",
                                    overflow: "hidden",
                                    transition: "width 1.2s ease",
                                }}
                            />
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
                            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                                of {formatKsh(Number(campaign.target_amount))} goal
                            </span>
                            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                                {contributions.length} contributor{contributions.length !== 1 ? "s" : ""}
                            </span>
                        </div>
                    </div>

                    {/* Mini stats */}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 24 }}>
                        <div style={{ padding: "12px 20px", background: "rgba(255,255,255,0.04)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                            <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 2 }}>Total expended</div>
                            <div style={{ fontSize: 18, fontWeight: 700, color: totalExpended > 0 ? "var(--gold-400)" : "var(--text-secondary)" }}>
                                {formatKsh(totalExpended)}
                            </div>
                        </div>
                        <div style={{ padding: "12px 20px", background: "rgba(255,255,255,0.04)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                            <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 2 }}>Balance</div>
                            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--green-300)" }}>
                                {formatKsh(Number(campaign.current_amount) - totalExpended)}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "rgba(255,255,255,0.03)", padding: 4, borderRadius: "var(--radius-md)", border: "1px solid var(--border)", width: "fit-content" }}>
                    {(["contributions", "expenditures"] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            style={{
                                padding: "10px 20px",
                                borderRadius: 10,
                                border: "none",
                                cursor: "pointer",
                                fontSize: 14,
                                fontWeight: 600,
                                background: activeTab === tab ? "var(--green-700)" : "transparent",
                                color: activeTab === tab ? "var(--text-primary)" : "var(--text-muted)",
                                transition: "all 0.2s",
                                textTransform: "capitalize",
                            }}
                        >
                            {tab === "contributions" ? <><Users size={14} style={{ display: "inline", marginRight: 6, verticalAlign: "middle" }} />Contributions ({contributions.length})</> : <><Receipt size={14} style={{ display: "inline", marginRight: 6, verticalAlign: "middle" }} />Expenditures ({expenditures.length})</>}
                        </button>
                    ))}
                </div>

                {/* Contributions list */}
                {activeTab === "contributions" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {contributions.length === 0 && (
                            <div style={{ textAlign: "center", padding: "48px 0", color: "var(--text-muted)" }}>
                                No contributions recorded yet.
                            </div>
                        )}
                        {contributions.map((c, i) => (
                            <div
                                key={c.id}
                                className="glass-card"
                                style={{
                                    padding: "18px 24px",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 16,
                                    flexWrap: "wrap",
                                    animationDelay: `${i * 0.04}s`,
                                    animation: `fadeUp 0.35s ease ${i * 0.04}s both`,
                                }}
                            >
                                <div
                                    style={{
                                        width: 44,
                                        height: 44,
                                        borderRadius: "50%",
                                        background: "linear-gradient(135deg, var(--green-700), var(--green-500))",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontWeight: 700,
                                        fontSize: 16,
                                        color: "#fff",
                                        flexShrink: 0,
                                    }}
                                >
                                    {(c.contributor_name ?? "?")[0].toUpperCase()}
                                </div>

                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontWeight: 600, color: "var(--text-primary)", fontSize: 15 }}>
                                        {c.contributor_name ?? "Anonymous"}
                                        {c.phone && <span style={{ color: "var(--text-muted)", fontWeight: 400, fontSize: 13, marginLeft: 8 }}>{c.phone}</span>}
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                                        <SmsBadge type={c.sms_type} />
                                        <span style={{ fontSize: 12, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4 }}>
                                            <Clock size={11} /> {timeAgo(c.created_at)}
                                        </span>
                                        <span style={{ fontSize: 12, color: "var(--text-muted)", fontFamily: "monospace" }}>
                                            {c.mpesa_code}
                                        </span>
                                    </div>
                                </div>

                                <div style={{ textAlign: "right", flexShrink: 0 }}>
                                    <div style={{ fontSize: 20, fontWeight: 800, color: "var(--green-300)" }}>
                                        {formatKsh(Number(c.amount))}
                                    </div>
                                    {c.is_verified && (
                                        <div style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end", marginTop: 4 }}>
                                            <CheckCircle size={13} style={{ color: "var(--green-400)" }} />
                                            <span style={{ fontSize: 12, color: "var(--green-400)" }}>Verified</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Expenditures list */}
                {activeTab === "expenditures" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {expenditures.length === 0 && (
                            <div style={{ textAlign: "center", padding: "48px 0", color: "var(--text-muted)" }}>
                                No expenditures recorded yet.
                            </div>
                        )}
                        {expenditures.map((e, i) => (
                            <div
                                key={e.id}
                                className="glass-card"
                                style={{
                                    padding: "20px 24px",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 16,
                                    flexWrap: "wrap",
                                    animation: `fadeUp 0.35s ease ${i * 0.04}s both`,
                                }}
                            >
                                <div
                                    style={{
                                        width: 44,
                                        height: 44,
                                        borderRadius: 12,
                                        background: "rgba(245,166,35,0.12)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        flexShrink: 0,
                                    }}
                                >
                                    <Receipt size={20} style={{ color: "var(--gold-400)" }} />
                                </div>

                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>
                                        {e.description ?? "Expenditure"}
                                    </div>
                                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                                        <Clock size={11} style={{ display: "inline", marginRight: 4 }} />
                                        {timeAgo(e.created_at)}
                                    </div>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: 16, flexShrink: 0 }}>
                                    {e.receipt_url && (
                                        <a
                                            href={e.receipt_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 6,
                                                color: "var(--green-400)",
                                                fontSize: 13,
                                                textDecoration: "none",
                                            }}
                                        >
                                            <ExternalLink size={14} /> Receipt
                                        </a>
                                    )}
                                    <div style={{ fontSize: 20, fontWeight: 800, color: "var(--gold-400)" }}>
                                        {formatKsh(Number(e.amount))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

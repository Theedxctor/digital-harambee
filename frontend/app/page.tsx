"use client";

import { useEffect, useState } from "react";
import { Heart, Target, TrendingUp, Users, ArrowRight, Loader2 } from "lucide-react";
import { getCampaigns } from "./api-client";
import type { Campaign } from "./types";

const CATEGORY_ICONS: Record<string, string> = {
  medical: "🏥",
  wedding: "💍",
  education: "🎓",
  funeral: "🕊️",
  business: "💼",
  default: "🤝",
};

function formatKsh(amount: number) {
  return `KSh ${Number(amount).toLocaleString("en-KE", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function getProgressPct(current: number, target: number) {
  return Math.min(100, Math.round((current / target) * 100));
}

function CampaignCard({ campaign, index }: { campaign: Campaign; index: number }) {
  const pct = getProgressPct(Number(campaign.current_amount), Number(campaign.target_amount));
  const icon = CATEGORY_ICONS[campaign.category?.toLowerCase() ?? "default"] ?? CATEGORY_ICONS.default;

  return (
    <a
      href={`/campaign/${campaign.id}`}
      style={{
        textDecoration: "none",
        display: "block",
        animationDelay: `${index * 0.08}s`,
        opacity: 0,
        animation: `fadeUp 0.5s ease ${index * 0.08}s forwards`,
      }}
    >
      <div className="glass-card" style={{ padding: 28, height: "100%", cursor: "pointer" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <span style={{ fontSize: 36 }}>{icon}</span>
          <span className={`badge badge-${campaign.status}`}>
            {campaign.status === "active" && (
              <span
                style={{
                  position: "relative",
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "var(--green-400)",
                  display: "inline-block",
                  flexShrink: 0,
                }}
              />
            )}
            {campaign.status}
          </span>
        </div>

        {/* Title & desc */}
        <h3
          style={{
            margin: "0 0 8px",
            fontSize: 20,
            fontWeight: 700,
            color: "var(--text-primary)",
            lineHeight: 1.3,
          }}
        >
          {campaign.title}
        </h3>
        {campaign.description && (
          <p
            style={{
              margin: "0 0 20px",
              fontSize: 14,
              color: "var(--text-secondary)",
              lineHeight: 1.6,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {campaign.description}
          </p>
        )}

        {/* Progress bar */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Raised</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--green-300)" }}>
              {pct}%
            </span>
          </div>
          <div
            style={{
              height: 8,
              background: "rgba(255,255,255,0.06)",
              borderRadius: 99,
              overflow: "hidden",
              position: "relative",
            }}
          >
            <div
              className="progress-shimmer"
              style={{
                height: "100%",
                width: `${pct}%`,
                background: `linear-gradient(90deg, var(--green-700), var(--green-400))`,
                borderRadius: 99,
                position: "relative",
                overflow: "hidden",
                transition: "width 1s ease",
              }}
            />
          </div>
        </div>

        {/* Amounts */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)" }}>
              {formatKsh(Number(campaign.current_amount))}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              of {formatKsh(Number(campaign.target_amount))} goal
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--green-400)" }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>View</span>
            <ArrowRight size={14} />
          </div>
        </div>
      </div>
    </a>
  );
}

function StatPill({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "14px 20px",
        background: "rgba(255,255,255,0.03)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          background: "rgba(46, 155, 107, 0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--green-400)",
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-primary)" }}>{value}</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{label}</div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCampaigns()
      .then(setCampaigns)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const totalRaised = campaigns.reduce((sum, c) => sum + Number(c.current_amount), 0);
  const totalTarget = campaigns.reduce((sum, c) => sum + Number(c.target_amount), 0);

  return (
    <>
      {/* Hero */}
      <section
        style={{
          padding: "80px 24px 60px",
          background:
            "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(46, 155, 107, 0.12) 0%, transparent 70%)",
          textAlign: "center",
        }}
      >
        <div className="page-section">
          {/* Eyebrow */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 14px",
              background: "rgba(46,155,107,0.12)",
              border: "1px solid rgba(46,155,107,0.3)",
              borderRadius: 99,
              fontSize: 13,
              color: "var(--green-300)",
              marginBottom: 24,
              fontWeight: 600,
            }}
          >
            <span
              style={{
                position: "relative",
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "var(--green-400)",
                display: "inline-block",
              }}
            />
            Transparent by design
          </div>

          <h1
            style={{
              fontSize: "clamp(36px, 6vw, 64px)",
              fontWeight: 800,
              margin: "0 0 20px",
              lineHeight: 1.15,
              background: "linear-gradient(135deg, #f0faf5 0%, var(--green-300) 60%, var(--gold-400) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Harambee <br />for the digital age
          </h1>
          <p
            style={{
              fontSize: "clamp(16px, 2.5vw, 20px)",
              color: "var(--text-secondary)",
              maxWidth: 560,
              margin: "0 auto 40px",
              lineHeight: 1.7,
            }}
          >
            Real-time M-Pesa contribution tracking. Every shilling accounted for.
            Every expenditure verified. Built on radical transparency.
          </p>

          <a href="/admin" className="btn-primary" style={{ fontSize: 16, padding: "14px 32px" }}>
            <Heart size={18} />
            Start a Campaign
          </a>
        </div>
      </section>

      {/* Stats bar */}
      {campaigns.length > 0 && (
        <section style={{ padding: "0 24px 48px" }}>
          <div
            className="page-section"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 16,
            }}
          >
            <StatPill icon={<TrendingUp size={18} />} label="Total raised" value={formatKsh(totalRaised)} />
            <StatPill icon={<Target size={18} />} label="Total goal" value={formatKsh(totalTarget)} />
            <StatPill icon={<Users size={18} />} label="Active campaigns" value={String(campaigns.filter(c => c.status === "active").length)} />
          </div>
        </section>
      )}

      {/* Campaign grid */}
      <section style={{ padding: "0 24px 80px" }}>
        <div className="page-section">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 32,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--text-primary)" }}>
              Active Campaigns
            </h2>
          </div>

          {loading && (
            <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-muted)" }}>
              <Loader2 size={32} style={{ animation: "spin 1s linear infinite", marginBottom: 12 }} />
              <p style={{ margin: 0 }}>Loading campaigns…</p>
            </div>
          )}

          {error && (
            <div
              style={{
                padding: "32px 36px",
                background: "rgba(10,26,18,0.8)",
                border: "1px solid rgba(245,166,35,0.3)",
                borderRadius: "var(--radius-lg)",
                maxWidth: 560,
                margin: "40px auto",
              }}
            >
              <div style={{ fontSize: 32, marginBottom: 12 }}>⚙️</div>
              <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700, color: "var(--gold-400)" }}>
                Database not configured yet
              </h3>
              <p style={{ margin: "0 0 16px", fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.7 }}>
                {error.includes("SUPABASE_DB_URL") || error.includes("fetch")
                  ? "Connect Supabase to see campaigns. The M-Pesa SMS parser on the admin page works right now without a database."
                  : error}
              </p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <a href="/admin" className="btn-primary" style={{ fontSize: 14, padding: "10px 20px" }}>
                  Try the SMS Parser →
                </a>
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost"
                  style={{ fontSize: 14, padding: "10px 20px" }}
                >
                  Set up Supabase
                </a>
              </div>
            </div>
          )}

          {!loading && !error && campaigns.length === 0 && (
            <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-muted)" }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🤝</div>
              <p style={{ margin: 0, fontSize: 16 }}>No campaigns yet. Create the first one!</p>
            </div>
          )}

          {!loading && !error && campaigns.length > 0 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: 24,
              }}
            >
              {campaigns.map((c, i) => (
                <CampaignCard key={c.id} campaign={c} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

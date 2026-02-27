import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digital Harambee — Transparent Community Fundraising",
  description:
    "A transparent, real-time platform for Kenyan community Harambee fundraising. Track contributions and spending with full accountability.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}

function Navbar() {
  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "rgba(10, 26, 18, 0.85)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid var(--border)",
        padding: "0 24px",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <a
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, var(--green-600), var(--green-400))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontWeight: 800,
              color: "#fff",
              flexShrink: 0,
            }}
          >
            H
          </div>
          <span
            style={{
              fontSize: 18,
              fontWeight: 700,
              background: "linear-gradient(135deg, var(--green-300), var(--gold-400))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Digital Harambee
          </span>
        </a>

        {/* Nav links */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <a href="/" className="btn-ghost" style={{ padding: "8px 16px", fontSize: 14 }}>
            Campaigns
          </a>
          <a href="/admin" className="btn-primary" style={{ padding: "8px 18px", fontSize: 14 }}>
            Admin
          </a>
        </div>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer
      style={{
        borderTop: "1px solid var(--border)",
        padding: "32px 24px",
        marginTop: 80,
        textAlign: "center",
        color: "var(--text-muted)",
        fontSize: 13,
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <p style={{ margin: 0 }}>
          Digital Harambee — Built with transparency for the Kenyan community.
        </p>
      </div>
    </footer>
  );
}

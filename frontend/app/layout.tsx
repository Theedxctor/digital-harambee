import type { Metadata } from "next";
import "./globals.css";

import { AuthProvider } from "./auth-context";

import { Navbar } from "../components/Navbar";

export const metadata: Metadata = {
  title: "Digital Harambee — Transparent Community Fundraising",
  description:
    "A transparent, real-time platform for Kenyan community Harambee fundraising. Track contributions and spending with full accountability.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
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

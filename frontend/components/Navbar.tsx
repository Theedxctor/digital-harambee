"use client";

import { useAuth } from "../app/auth-context";
import { supabase } from "../app/supabase-client";

export function Navbar() {
    const { user, isLoading } = useAuth();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/";
    };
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
                    {!isLoading && user ? (
                        <>
                            <a href="/admin" className="btn-primary" style={{ padding: "8px 18px", fontSize: 14 }}>
                                Dashboard
                            </a>
                            <button onClick={handleLogout} className="btn-ghost" style={{ padding: "8px 16px", fontSize: 14 }}>
                                Log out
                            </button>
                        </>
                    ) : !isLoading ? (
                        <a href="/auth/login" className="btn-primary" style={{ padding: "8px 18px", fontSize: 14 }}>
                            Log In
                        </a>
                    ) : null}
                </div>
            </div>
        </nav>
    );
}

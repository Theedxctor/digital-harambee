"use client";

import { useState } from "react";
import { supabase } from "../../supabase-client";
import { Loader2, Mail, Lock, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            setError(error.message);
        } else {
            router.push("/admin");
            router.refresh();
        }
        setLoading(false);
    };

    return (
        <div style={{ padding: "80px 24px", minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div className="glass-card" style={{ padding: 40, width: "100%", maxWidth: 400 }}>
                <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 800, textAlign: "center" }}>Welcome Back</h1>
                <p style={{ margin: "0 0 32px", fontSize: 14, color: "var(--text-secondary)", textAlign: "center" }}>
                    Log in to manage your campaigns.
                </p>

                {error && (
                    <div style={{ marginBottom: 20, padding: 12, background: "rgba(200,50,50,0.1)", border: "1px solid rgba(200,50,50,0.3)", borderRadius: "var(--radius-sm)", color: "#f87171", fontSize: 13, display: "flex", gap: 8 }}>
                        <AlertCircle size={16} />
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div>
                        <label className="form-label" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <Mail size={14} /> Email
                        </label>
                        <input
                            type="email"
                            className="input-field"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label className="form-label" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <Lock size={14} /> Password
                        </label>
                        <input
                            type="password"
                            className="input-field"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: 8, height: 44 }}>
                        {loading ? <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> : "Log In"}
                    </button>
                </form>

                <p style={{ marginTop: 24, fontSize: 13, textAlign: "center", color: "var(--text-secondary)" }}>
                    Don't have an account? <a href="/auth/signup" style={{ color: "var(--green-400)", textDecoration: "none", fontWeight: 600 }}>Sign up</a>
                </p>
            </div>
        </div>
    );
}

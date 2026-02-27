"use client";

import { useState } from "react";
import { supabase } from "../../supabase-client";
import { Loader2, Mail, Lock, AlertCircle, CheckCircle2 } from "lucide-react";

export default function SignupPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const { error } = await supabase.auth.signUp({
            email,
            password,
        });

        if (error) {
            setError(error.message);
        } else {
            setSuccess(true);
        }
        setLoading(false);
    };

    if (success) {
        return (
            <div style={{ padding: "80px 24px", minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div className="glass-card" style={{ padding: "40px 32px", width: "100%", maxWidth: 400, textAlign: "center" }}>
                    <CheckCircle2 size={48} color="var(--green-400)" style={{ margin: "0 auto 16px" }} />
                    <h1 style={{ margin: "0 0 12px", fontSize: 24, fontWeight: 800 }}>Check your email</h1>
                    <p style={{ margin: "0 0 24px", fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                        We sent a confirmation link to <strong>{email}</strong>. Please click it to verify your account and log in.
                    </p>
                    <a href="/auth/login" className="btn-primary" style={{ display: "inline-flex", textDecoration: "none" }}>
                        Go to Login
                    </a>
                </div>
            </div>
        );
    }

    return (
        <div style={{ padding: "80px 24px", minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div className="glass-card" style={{ padding: 40, width: "100%", maxWidth: 400 }}>
                <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 800, textAlign: "center" }}>Create an Account</h1>
                <p style={{ margin: "0 0 32px", fontSize: 14, color: "var(--text-secondary)", textAlign: "center", lineHeight: 1.5 }}>
                    Sign up to start your own transparent Harambee campaigns.
                </p>

                {error && (
                    <div style={{ marginBottom: 20, padding: 12, background: "rgba(200,50,50,0.1)", border: "1px solid rgba(200,50,50,0.3)", borderRadius: "var(--radius-sm)", color: "#f87171", fontSize: 13, display: "flex", gap: 8 }}>
                        <AlertCircle size={16} style={{ flexShrink: 0 }} />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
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
                            minLength={6}
                            required
                        />
                        <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--text-muted)" }}>Must be at least 6 characters.</p>
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: 8, height: 44 }}>
                        {loading ? <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> : "Sign Up"}
                    </button>
                </form>

                <p style={{ marginTop: 24, fontSize: 13, textAlign: "center", color: "var(--text-secondary)" }}>
                    Already have an account? <a href="/auth/login" style={{ color: "var(--green-400)", textDecoration: "none", fontWeight: 600 }}>Log in</a>
                </p>
            </div>
        </div>
    );
}

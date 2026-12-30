import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { SchoenenLogo } from "../components/ui/SchoenenLogo";
import { StarfieldBackdrop } from "../components/ui/StarfieldBackdrop";
import { AuthRightBackdrop } from "../components/ui/AuthRightBackdrop";
import { usePageMeta } from "../utils/seo";

const glassInputStyle: React.CSSProperties = {
  backgroundColor: "rgba(255, 255, 255, 0.05)",
  border: "1px solid rgba(255, 255, 255, 0.14)",
  color: "#F5F5F5",
};

export function LoginPage() {
  usePageMeta("Sign in — SCHOENEN DIS LLP", "noindex, nofollow");
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { user } = await login(username.trim(), password);
      if (user.role === "admin") navigate("/admin", { replace: true });
      else navigate("/app", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === "pending_approval") {
        navigate("/pending-approval", { state: { status: "pending", username: username.trim() } });
        return;
      }
      if (err instanceof ApiError && err.code === "registration_rejected") {
        navigate("/pending-approval", {
          state: { status: "rejected", username: username.trim(), reason: err.message },
        });
        return;
      }
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[100svh] w-full flex flex-col lg:flex-row overflow-x-clip text-[#F5F5F5]"
      style={{ backgroundColor: "#050505" }}
    >
      {/* LEFT PANEL — Headline + Orbital Curve + Rock Platform + Laptop PNG */}
      <section
        aria-hidden="true"
        className="relative hidden lg:flex lg:w-1/2 min-h-[100svh] flex-col justify-between overflow-hidden select-none"
        style={{
          backgroundColor: "#050505",
          borderRight: "1px solid rgba(255, 255, 255, 0.06)",
        }}
      >
        {/* Scoped animated starfield backdrop */}
        <StarfieldBackdrop className="absolute inset-0" showArc={false} />

        {/* Subtle purple nebula glow behind the laptop & rock */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
          style={{
            background:
              "radial-gradient(60% 55% at 48% 58%, rgba(113, 56, 255, 0.24) 0%, rgba(76, 29, 149, 0.08) 48%, transparent 78%)",
          }}
        />

        {/* Editorial Headline */}
        <div className="relative z-20 px-10 xl:px-14 pt-16 xl:pt-20 max-w-xl">
          <h2 className="text-[44px] xl:text-[52px] font-medium tracking-[-0.025em] leading-[1.06] text-[#F5F5F5]">
            Intern tasks,
            <br />
            simplified.
          </h2>
          <p className="mt-4 text-[14.5px] text-[#A1A1AA]">
            Assign, track, and ship projects in real time.
          </p>
        </div>

        {/* Combined Single PNG (Rock + Laptop + Orbital Glow) */}
        <div className="relative z-10 w-full mt-auto pt-4 flex items-end justify-center">
          <img
            src="/login-stage.png"
            alt=""
            className="w-[106%] max-w-none h-auto object-contain object-bottom pointer-events-none"
            draggable={false}
          />
        </div>
      </section>

      {/* RIGHT PANEL — Brand Header + Frosted Glass Sign-In Card */}
      <section
        className="relative z-10 flex-1 lg:w-1/2 min-h-[100svh] flex flex-col justify-between overflow-hidden"
        style={{ backgroundColor: "#08070C" }}
      >
        <AuthRightBackdrop />
        {/* Top Header Inside Right Panel: SD Logo + SCHOENEN DIS LLP + Request Access */}
        <header className="relative z-10 w-full px-5 sm:px-8 lg:px-10 pt-5 sm:pt-6 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-3"
            aria-label="SCHOENEN DIS LLP home"
          >
            <SchoenenLogo className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" inverted />
            <span className="text-[11px] sm:text-[13px] font-medium tracking-[0.22em] uppercase whitespace-nowrap text-[#F5F5F5]">
              SCHOENEN DIS LLP
            </span>
          </Link>

          <Link
            to="/register"
            className="h-8 sm:h-9 px-4 rounded-lg inline-flex items-center justify-center text-xs font-medium text-white transition-all duration-200 hover:brightness-110"
            style={{
              background:
                "linear-gradient(135deg, rgba(167, 139, 250, 0.92) 0%, rgba(139, 92, 246, 0.95) 50%, rgba(113, 56, 255, 0.98) 100%)",
              border: "1px solid rgba(216, 180, 254, 0.4)",
              boxShadow:
                "inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0 22px rgba(113, 56, 255, 0.48)",
            }}
          >
            Request Access
          </Link>
        </header>

        {/* Centered Frosted Glass Card */}
        <main className="flex-1 flex items-center justify-center px-5 sm:px-8 py-8">
          <div className="relative w-full max-w-[400px]">
            {/* Soft purple ambient edge glow behind card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-[22px] blur-xl opacity-45"
              style={{
                background:
                  "radial-gradient(circle at 75% 18%, rgba(167, 139, 250, 0.35), transparent 55%), radial-gradient(circle at 20% 85%, rgba(113, 56, 255, 0.25), transparent 60%)",
              }}
            />

            <div
              className="relative rounded-2xl p-6 sm:p-8 overflow-hidden backdrop-blur-2xl"
              style={{
                background:
                  "linear-gradient(155deg, rgba(36, 32, 46, 0.62) 0%, rgba(18, 16, 24, 0.78) 55%, rgba(14, 12, 18, 0.88) 100%)",
                border: "1px solid rgba(255, 255, 255, 0.16)",
                boxShadow:
                  "inset 0 1px 0 rgba(255, 255, 255, 0.22), inset 0 -1px 0 rgba(255, 255, 255, 0.04), 0 28px 64px rgba(0, 0, 0, 0.72)",
              }}
            >
              {/* Subtle diagonal glass reflection */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 w-72 h-96 opacity-20"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(255, 255, 255, 0.35) 0%, transparent 60%)",
                  transform: "rotate(22deg)",
                }}
              />

              <div className="relative z-10">
                <h1 className="text-[22px] font-semibold tracking-tight text-[#F5F5F5]">
                  Sign in
                </h1>
                <p className="text-[13px] mt-1.5 leading-relaxed text-[#A1A1AA]">
                  Enter your workspace credentials to continue.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {error && (
                    <div
                      className="flex items-start gap-2 rounded-lg px-3 py-2.5 text-xs"
                      role="alert"
                      style={{
                        backgroundColor: "rgba(239, 68, 68, 0.14)",
                        color: "#FCA5A5",
                        border: "1px solid rgba(239, 68, 68, 0.32)",
                      }}
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-xs font-medium mb-1.5 text-[#D4D4D8]"
                    >
                      Username <span className="text-[#F87171]">*</span>
                    </label>
                    <input
                      id="login-username"
                      name="username"
                      autoComplete="username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                      className="w-full h-10 rounded-lg px-3.5 text-sm placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/60 transition-colors"
                      style={glassInputStyle}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium mb-1.5 text-[#D4D4D8]"
                    >
                      Password <span className="text-[#F87171]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full h-10 rounded-lg pl-3.5 pr-10 text-sm placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/60 transition-colors"
                        style={glassInputStyle}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-md inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 w-full h-10 rounded-lg inline-flex items-center justify-center gap-2 text-sm font-medium text-white transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none"
                    style={{
                      background:
                        "linear-gradient(90deg, #8B5CF6 0%, #7C3AED 55%, #6D28D9 100%)",
                      boxShadow:
                        "inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 0 24px rgba(113, 56, 255, 0.48)",
                    }}
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    <span>Sign in</span>
                    {!loading && <ArrowRight className="h-3.5 w-3.5" />}
                  </button>
                </form>

                <p className="mt-5 text-center text-xs text-[#A1A1AA]">
                  Need an account?{" "}
                  <Link
                    to="/register"
                    className="font-medium text-[#A78BFA] hover:text-[#C4B5FD] hover:underline"
                  >
                    Request access
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </main>

        <div className="h-6" aria-hidden="true" />
      </section>
    </div>
  );
}

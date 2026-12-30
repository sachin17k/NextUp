import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, ChevronDown, Eye, EyeOff, Loader2 } from "lucide-react";
import { api } from "../api/client";
import type { Domain } from "../types";
import { SchoenenLogo } from "../components/ui/SchoenenLogo";
import { StarfieldBackdrop } from "../components/ui/StarfieldBackdrop";
import { AuthRightBackdrop } from "../components/ui/AuthRightBackdrop";
import { usePageMeta } from "../utils/seo";

const glassInputStyle: React.CSSProperties = {
  backgroundColor: "rgba(255, 255, 255, 0.05)",
  border: "1px solid rgba(255, 255, 255, 0.14)",
  color: "#F5F5F5",
};

export function RegisterPage() {
  usePageMeta("Request access — SCHOENEN DIS LLP", "noindex, nofollow");
  const navigate = useNavigate();

  const [domains, setDomains] = useState<Domain[]>([]);
  const [domainsLoading, setDomainsLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [domainId, setDomainId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const list = await api.get<Domain[]>("/public/domains/", false);
        setDomains(list);
      } catch {
        setError("Unable to load available domains. Please try again.");
      } finally {
        setDomainsLoading(false);
      }
    })();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!domainId) {
      setError("Please select an active domain.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post<{ username: string; domain_name: string }>(
        "/auth/register/",
        {
          username: username.trim(),
          password,
          domain_id: Number(domainId),
        },
        false
      );
      navigate("/pending-approval", {
        state: {
          status: "pending",
          username: res.username,
          domain: res.domain_name,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[100svh] w-full flex flex-col lg:flex-row overflow-x-clip text-[#F5F5F5]"
      style={{ backgroundColor: "#050505" }}
    >
      {/* LEFT PANEL — Animated Starfield + Ship tasks faster. + Combined Rock/Laptop Stage */}
      <section
        aria-hidden="true"
        className="relative hidden lg:flex lg:w-1/2 min-h-[100svh] flex-col justify-between items-center overflow-hidden select-none"
        style={{
          backgroundColor: "#050505",
          borderRight: "1px solid rgba(255, 255, 255, 0.06)",
        }}
      >
        <StarfieldBackdrop className="absolute inset-0" showArc={false} />

        {/* Subtle purple nebula glow behind stage */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
          style={{
            background:
              "radial-gradient(60% 55% at 50% 58%, rgba(113, 56, 255, 0.22) 0%, rgba(76, 29, 149, 0.08) 48%, transparent 78%)",
          }}
        />

        {/* Top Caption */}
        <p className="relative z-20 pt-9 px-8 text-[13px] text-[#A1A1AA] tracking-wide text-center">
          Assign, track, and ship intern tasks in real time.
        </p>

        {/* Center Headline */}
        <div className="relative z-20 px-8 pt-6 text-center">
          <h2 className="text-[40px] xl:text-[46px] font-semibold tracking-[-0.025em] leading-tight">
            <span className="text-[#F5F5F5]">Ship tasks </span>
            <span className="text-[#8B5CF6]">faster.</span>
          </h2>
        </div>

        {/* Combined Rock + Laptop + Orbital Ring PNG */}
        <div className="relative z-10 w-full mt-auto pt-2 flex items-end justify-center">
          <img
            src="/login-stage.png"
            alt=""
            className="w-[106%] max-w-none h-auto object-contain object-bottom pointer-events-none"
            draggable={false}
          />
        </div>
      </section>

      {/* RIGHT PANEL — Brand Header + Frosted Glass Request Access Card */}
      <section
        className="relative z-10 flex-1 lg:w-1/2 min-h-[100svh] flex flex-col justify-between overflow-hidden"
        style={{ backgroundColor: "#08070C" }}
      >
        <AuthRightBackdrop />
        {/* Top Header Inside Right Panel */}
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
            to="/login"
            className="h-8 sm:h-9 px-4 rounded-lg inline-flex items-center justify-center text-xs font-medium text-white transition-all duration-200 hover:brightness-110"
            style={{
              background:
                "linear-gradient(135deg, rgba(167, 139, 250, 0.92) 0%, rgba(139, 92, 246, 0.95) 50%, rgba(113, 56, 255, 0.98) 100%)",
              border: "1px solid rgba(216, 180, 254, 0.4)",
              boxShadow:
                "inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0 22px rgba(113, 56, 255, 0.48)",
            }}
          >
            Sign In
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
                  Request access
                </h1>
                <p className="text-[13px] mt-1.5 leading-relaxed text-[#A1A1AA]">
                  Create an account to join the workspace.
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
                      htmlFor="reg-username"
                      className="block text-xs font-medium mb-1.5 text-[#D4D4D8]"
                    >
                      Username
                    </label>
                    <input
                      id="reg-username"
                      required
                      minLength={3}
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Choose a username"
                      className="w-full h-10 rounded-lg px-3.5 text-sm placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/60 transition-colors"
                      style={glassInputStyle}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-medium mb-1.5 text-[#D4D4D8]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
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

                  <div>
                    <label
                      htmlFor="reg-domain"
                      className="block text-xs font-medium mb-1.5 text-[#D4D4D8]"
                    >
                      Domain
                    </label>
                    <div className="relative">
                      <select
                        id="reg-domain"
                        required
                        disabled={domainsLoading || domains.length === 0}
                        value={domainId}
                        onChange={(e) => setDomainId(e.target.value)}
                        className="w-full h-10 rounded-lg pl-3.5 pr-9 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/60 transition-colors"
                        style={{
                          ...glassInputStyle,
                          color: domainId ? "#F5F5F5" : "#71717A",
                        }}
                      >
                        {domainsLoading ? (
                          <option value="" className="bg-[#121018] text-[#A1A1AA]">
                            Loading domains...
                          </option>
                        ) : domains.length === 0 ? (
                          <option value="" className="bg-[#121018] text-[#A1A1AA]">
                            No active domains available
                          </option>
                        ) : (
                          <>
                            <option value="" disabled className="bg-[#121018] text-[#71717A]">
                              Select or enter your organization domain
                            </option>
                            {domains.map((d) => (
                              <option
                                key={d.id}
                                value={d.id}
                                className="bg-[#121018] text-[#F5F5F5]"
                              >
                                {d.name}
                              </option>
                            ))}
                          </>
                        )}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="h-4 w-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#A1A1AA]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || domainsLoading || domains.length === 0}
                    className="mt-2 w-full h-10 rounded-lg inline-flex items-center justify-center gap-2 text-sm font-medium text-white transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none"
                    style={{
                      background:
                        "linear-gradient(90deg, #8B5CF6 0%, #7C3AED 55%, #6D28D9 100%)",
                      boxShadow:
                        "inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 0 24px rgba(113, 56, 255, 0.48)",
                    }}
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Submit request</span>
                    {!loading && <ArrowRight className="h-3.5 w-3.5" />}
                  </button>
                </form>

                <p className="mt-5 text-center text-xs text-[#A1A1AA]">
                  Already have an account?{" "}
                  <Link
                    to="/login"
                    className="font-medium text-[#A78BFA] hover:text-[#C4B5FD] hover:underline"
                  >
                    Sign in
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

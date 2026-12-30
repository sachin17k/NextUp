import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Clock, Moon, Sun, XCircle } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { SchoenenLogo } from "../components/ui/SchoenenLogo";
import { StarfieldBackdrop } from "../components/ui/StarfieldBackdrop";
import { usePageMeta } from "../utils/seo";

interface LocationState {
  status?: "pending" | "rejected";
  username?: string;
  domain?: string;
  reason?: string;
}

export function PendingApprovalPage() {
  usePageMeta("Pending Approval — SCHOENEN DIS LLP", "noindex, nofollow");
  const location = useLocation();
  const state = (location.state as LocationState) || {};
  const isRejected = state.status === "rejected";
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      className="relative min-h-[100svh] w-full flex flex-col justify-between overflow-x-clip text-[#F5F5F5]"
      style={{ backgroundColor: "#050505" }}
    >
      {/* Animated Starfield & Purple Horizon Arc Backdrop */}
      <StarfieldBackdrop className="fixed inset-0" showArc />

      {/* Top Header Bar */}
      <header
        className="relative z-10 w-full px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between shrink-0 backdrop-blur-md"
        style={{
          backgroundColor: "rgba(5, 5, 8, 0.65)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        }}
      >
        <Link
          to="/"
          className="inline-flex items-center gap-3.5"
          aria-label="SCHOENEN DIS LLP home"
        >
          <SchoenenLogo className="h-9 w-9 shrink-0" inverted />
          <span className="text-[11px] sm:text-[13px] font-medium tracking-[0.22em] uppercase whitespace-nowrap text-[#F5F5F5]">
            SCHOENEN DIS LLP
          </span>
        </Link>

        <div className="inline-flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
            className="h-8 w-8 rounded-full inline-flex items-center justify-center transition-colors hover:bg-white/10 text-[#E4E4E7]"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
            }}
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <Link
            to="/register"
            className="h-8 sm:h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-white transition-all duration-200 hover:brightness-110"
            style={{
              background:
                "linear-gradient(135deg, rgba(167, 139, 250, 0.92) 0%, rgba(139, 92, 246, 0.95) 45%, rgba(113, 56, 255, 0.98) 100%)",
              border: "1px solid rgba(216, 180, 254, 0.45)",
              boxShadow:
                "inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0 22px rgba(113, 56, 255, 0.52)",
            }}
          >
            <span>Request Access</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </header>

      {/* Center Frosted Glass Status Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="relative w-full max-w-[430px]">
          {/* Subtle purple edge glow behind card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-[22px] blur-xl opacity-45"
            style={{
              background:
                "radial-gradient(circle at 75% 18%, rgba(167, 139, 250, 0.32), transparent 55%), radial-gradient(circle at 20% 85%, rgba(113, 56, 255, 0.24), transparent 60%)",
            }}
          />

          <div
            className="relative rounded-2xl p-7 sm:p-9 text-center overflow-hidden backdrop-blur-2xl"
            style={{
              background:
                "linear-gradient(155deg, rgba(38, 34, 48, 0.62) 0%, rgba(18, 16, 24, 0.78) 55%, rgba(14, 12, 18, 0.88) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              boxShadow:
                "inset 0 1px 0 rgba(255, 255, 255, 0.24), inset 0 -1px 0 rgba(255, 255, 255, 0.04), 0 28px 64px rgba(0, 0, 0, 0.75)",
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
              {/* Glowing Status Icon */}
              <div
                className="mx-auto h-14 w-14 rounded-full inline-flex items-center justify-center mb-5"
                style={{
                  background: isRejected
                    ? "radial-gradient(circle, rgba(239, 68, 68, 0.24) 0%, rgba(239, 68, 68, 0.06) 70%)"
                    : "radial-gradient(circle, rgba(245, 158, 11, 0.26) 0%, rgba(245, 158, 11, 0.06) 70%)",
                  border: isRejected
                    ? "1px solid rgba(248, 113, 113, 0.45)"
                    : "1px solid rgba(251, 191, 36, 0.45)",
                  boxShadow: isRejected
                    ? "0 0 26px rgba(239, 68, 68, 0.28)"
                    : "0 0 26px rgba(245, 158, 11, 0.28)",
                  color: isRejected ? "#F87171" : "#FBBF24",
                }}
              >
                {isRejected ? <XCircle className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
              </div>

              <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-tight text-[#F5F5F5]">
                {isRejected ? "Access request declined" : "Pending administrator approval"}
              </h1>

              <p className="text-[13px] mt-2.5 leading-relaxed text-[#A1A1AA]">
                {isRejected
                  ? state.reason ||
                    "Your registration request was declined by an administrator. Reach out internally if you believe this is a mistake."
                  : state.username
                  ? `Account "${state.username}"${
                      state.domain ? ` (${state.domain})` : ""
                    } is awaiting review. You will be able to sign in once approved.`
                  : "Your registration is awaiting administrator review. You will be able to sign in once approved."}
              </p>

              <div className="mt-7 grid grid-cols-2 gap-3">
                <Link
                  to="/login"
                  className="h-10 rounded-lg inline-flex items-center justify-center text-xs sm:text-[13px] font-medium text-white transition-all duration-200 hover:brightness-110 active:scale-[0.99]"
                  style={{
                    background:
                      "linear-gradient(90deg, #8B5CF6 0%, #7C3AED 55%, #6D28D9 100%)",
                    boxShadow:
                      "inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 0 22px rgba(113, 56, 255, 0.45)",
                  }}
                >
                  Back to login
                </Link>

                <Link
                  to="/"
                  className="h-10 rounded-lg inline-flex items-center justify-center text-xs sm:text-[13px] font-medium text-[#E4E4E7] transition-colors hover:bg-white/10"
                  style={{
                    backgroundColor: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid rgba(255, 255, 255, 0.14)",
                  }}
                >
                  Home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <div className="h-6" aria-hidden="true" />
    </div>
  );
}

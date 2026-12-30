import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { Button, Card, PageHeader } from "../../components/ui/primitives";
import { usePageMeta } from "../../utils/seo";

export function UserProfile() {
  usePageMeta("Profile — Task Portal");
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title="Profile"
        description="Your account details, earned performance points, and display preferences."
      />

      <div className="glass-kpi glass-kpi-pink rounded-2xl p-6 space-y-5 text-white">
        <div className="flex items-center gap-4">
          <div
            className="h-14 w-14 rounded-2xl inline-flex items-center justify-center text-lg font-semibold uppercase text-white shrink-0"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.22)",
              border: "1px solid rgba(255, 255, 255, 0.36)",
            }}
          >
            {user.username.slice(0, 2)}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">
              {user.username}
            </h2>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span
                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.2)",
                  border: "1px solid rgba(255, 255, 255, 0.34)",
                }}
              >
                {user.domain_name || "Unassigned"}
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.2)",
                  border: "1px solid rgba(255, 255, 255, 0.34)",
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: "#4ade80", boxShadow: "0 0 6px #4ade80" }}
                />
                Approved
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-2">
          <div
            className="rounded-2xl p-3.5"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.14)",
              border: "1px solid rgba(255, 255, 255, 0.24)",
            }}
          >
            <p className="text-xs text-white/85">Assigned</p>
            <p className="text-2xl font-bold tabular-nums mt-0.5 text-white">
              {user.assigned_count}
            </p>
          </div>
          <div
            className="rounded-2xl p-3.5"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.14)",
              border: "1px solid rgba(255, 255, 255, 0.24)",
            }}
          >
            <p className="text-xs text-white/85">Completed</p>
            <p className="text-2xl font-bold tabular-nums mt-0.5 text-white">
              {user.completed_count}
            </p>
          </div>
          <div
            className="rounded-2xl p-3.5"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.14)",
              border: "1px solid rgba(255, 255, 255, 0.24)",
            }}
          >
            <p className="text-xs text-white/85">Total Points</p>
            <p className="text-2xl font-bold tabular-nums mt-0.5 text-white">
              {user.total_points}
            </p>
          </div>
        </div>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
          Theme
        </h2>
        <div className="flex items-center gap-2.5">
          <Button
            variant={theme === "dark" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setTheme("dark")}
          >
            Dark mode
          </Button>
          <Button
            variant={theme === "light" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setTheme("light")}
          >
            Light mode
          </Button>
        </div>
      </Card>
    </div>
  );
}

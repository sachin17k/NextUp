import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { Button, Card, PageHeader } from "../../components/ui/primitives";
import { usePageMeta } from "../../utils/seo";

export function AdminSettings() {
  usePageMeta("Settings — Admin — Task Portal");
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title="Settings"
        description="Appearance preferences and workspace scoring policy reference."
      />

      <div className="glass-kpi glass-kpi-purple rounded-2xl p-6 space-y-4 text-white">
        <div className="flex items-center gap-4">
          <div
            className="h-12 w-12 rounded-2xl inline-flex items-center justify-center text-base font-semibold uppercase text-white shrink-0"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.22)",
              border: "1px solid rgba(255, 255, 255, 0.36)",
            }}
          >
            {user?.username?.slice(0, 2) || "AD"}
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">{user?.username}</h2>
            <p className="text-xs text-white/85 capitalize">{user?.role} Account</p>
          </div>
        </div>
      </div>

      <Card className="p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Appearance
          </h2>
          <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
            Theme preference is persisted locally and applied immediately across all views.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant={theme === "dark" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setTheme("dark")}
          >
            Dark mode (default)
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

      <div className="glass-kpi glass-kpi-blue rounded-2xl p-5 space-y-3 text-white">
        <h2 className="text-sm font-semibold text-white">
          Automatic Points Formula
        </h2>
        <p className="text-xs leading-relaxed">
          <code
            className="px-3 py-1.5 rounded-full inline-block text-white font-medium"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.18)",
              border: "1px solid rgba(255, 255, 255, 0.3)",
            }}
          >
            Final Points = max(0, Maximum Points - (Late Days × Daily Penalty))
          </code>
        </p>
        <p className="text-xs leading-relaxed text-white/85">
          Evaluated strictly on the backend upon final admin approval by comparing the task deadline against the user&apos;s final accepted submission timestamp. Admin review waiting periods are excluded from late-day calculations.
        </p>
      </div>
    </div>
  );
}

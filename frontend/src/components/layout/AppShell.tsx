import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  LogOut,
  Moon,
  Settings,
  Sun,
  Trophy,
  UserCircle2,
} from "lucide-react";
import { api } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import type { NotificationItem } from "../../types";
import { formatRelativeTime } from "../../utils/format";
import { BrandMark } from "../ui/primitives";
import { DashboardSpaceBackdrop } from "../ui/DashboardSpaceBackdrop";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/projects", label: "Projects" },
  { to: "/admin/tasks", label: "Tasks" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/registrations", label: "Requests" },
  { to: "/admin/domains", label: "Domains" },
  { to: "/admin/leaderboard", label: "Leaderboard" },
  { to: "/admin/settings", label: "Settings" },
];

const USER_NAV: NavItem[] = [
  { to: "/app", label: "Dashboard", end: true },
  { to: "/app/projects", label: "My Projects" },
  { to: "/app/tasks", label: "My Tasks" },
  { to: "/app/improvements", label: "Improvements" },
  { to: "/app/completed", label: "Completed" },
  { to: "/app/leaderboard", label: "Leaderboard" },
  { to: "/app/profile", label: "Profile" },
];

function isPathActive(pathname: string, item: NavItem): boolean {
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const isDark = theme === "dark";
  const isAdmin = user?.role === "admin";
  const navItems = isAdmin ? ADMIN_NAV : USER_NAV;

  // Horizontal pill-bar active glass indicator measurement
  const navTrackRef = useRef<HTMLDivElement>(null);
  const navLinkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [bubble, setBubble] = useState({ x: 0, w: 80, visible: false });
  const [stretchCount, setStretchCount] = useState(0);

  const activeIdx = navItems.findIndex((item) => isPathActive(location.pathname, item));

  const measureNav = useCallback(
    (animate: boolean) => {
      const track = navTrackRef.current;
      const el = activeIdx >= 0 ? navLinkRefs.current[activeIdx] : null;
      if (!track || !el) {
        setBubble((b) => ({ ...b, visible: false }));
        return;
      }
      setBubble({ x: el.offsetLeft, w: el.offsetWidth, visible: true });
      if (animate) setStretchCount((n) => n + 1);
    },
    [activeIdx]
  );

  useLayoutEffect(() => {
    measureNav(true);
  }, [location.pathname, measureNav]);

  useEffect(() => {
    const onResize = () => measureNav(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measureNav]);

  // Keep user points fresh across route transitions
  useEffect(() => {
    refreshUser();
  }, [location.pathname, refreshUser]);

  // Notifications & Profile Dropdown
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await api.get<NotificationItem[]>("/notifications/");
      setNotifications(data);
    } catch {
      // ignore background poll failures
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const timer = window.setInterval(fetchNotifications, 45000);
    return () => window.clearInterval(timer);
  }, [fetchNotifications]);

  const markRead = async (id: number) => {
    try {
      await api.post(`/notifications/${id}/mark_read/`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.post("/notifications/mark_all_read/");
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate("/login");
  };

  const workspaceLabel = isAdmin
    ? "Admin Workspace"
    : user?.domain_name
    ? `${user.domain_name} Workspace`
    : "Member Workspace";

  const initials = (user?.username || "NU").slice(0, 2).toUpperCase();

  return (
    <div className="relative min-h-[100svh] flex flex-col overflow-x-clip">
      <DashboardSpaceBackdrop />

      {/* Top Header */}
      <header
        className="relative z-40 w-full backdrop-blur-xl"
        style={{
          backgroundColor: isDark ? "rgba(8, 11, 20, 0.55)" : "rgba(255, 255, 255, 0.72)",
          borderBottom: isDark
            ? "1px solid rgba(255, 255, 255, 0.08)"
            : "1px solid rgba(24, 21, 31, 0.08)",
        }}
      >
        <div className="max-w-[1440px] mx-auto h-[76px] sm:h-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Left: Brand + Member Badge + Workspace Label */}
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <NavLink to={isAdmin ? "/admin" : "/app"} className="shrink-0">
              <BrandMark />
            </NavLink>

            <span
              className="text-xs font-medium px-3 py-1 rounded-full shrink-0"
              style={{
                backgroundColor: isDark ? "rgba(168, 85, 247, 0.14)" : "rgba(139, 92, 246, 0.1)",
                color: isDark ? "#e9d5ff" : "#6d28d9",
                border: isDark
                  ? "1px solid rgba(168, 85, 247, 0.3)"
                  : "1px solid rgba(139, 92, 246, 0.25)",
                boxShadow: "0 0 14px rgba(168, 85, 247, 0.18)",
              }}
            >
              {isAdmin ? "Admin" : "Member"}
            </span>

            <span
              className="hidden sm:inline text-[13px] font-medium truncate"
              style={{ color: "var(--text-secondary)" }}
            >
              {workspaceLabel}
            </span>
          </div>

          {/* Right: Notification Bell + Theme Switch + Profile Pill Dropdown */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setNotifOpen((o) => !o);
                  if (!notifOpen) fetchNotifications();
                }}
                aria-label="Notifications"
                className="btn-glow-secondary relative h-10 w-10 rounded-full inline-flex items-center justify-center transition-all duration-200 hover:brightness-110"
                style={{
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.06)"
                    : "rgba(24, 21, 31, 0.05)",
                  color: "var(--text-secondary)",
                  border: isDark
                    ? "1px solid rgba(255, 255, 255, 0.14)"
                    : "1px solid rgba(24, 21, 31, 0.12)",
                }}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full text-[10px] font-semibold inline-flex items-center justify-center tabular-nums"
                    style={{ backgroundColor: "var(--accent)", color: "#FFFFFF" }}
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div
                    className="animate-expand-down origin-top-right absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl overflow-hidden z-50 backdrop-blur-2xl"
                    style={{
                      backgroundColor: "var(--surface-elevated)",
                      border: "1px solid var(--border)",
                      boxShadow: "var(--elevated-shadow)",
                    }}
                  >
                    <div
                      className="px-4 py-3 flex items-center justify-between"
                      style={{ borderBottom: "1px solid var(--border)" }}
                    >
                      <span
                        className="text-xs font-semibold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
                          style={{ color: "var(--status-purple-fg)" }}
                        >
                          <CheckCheck className="h-3 w-3" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                      {notifications.length === 0 ? (
                        <p
                          className="px-4 py-8 text-center text-xs"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markRead(n.id);
                              setNotifOpen(false);
                              navigate(isAdmin ? "/admin/tasks" : "/app/tasks");
                            }}
                            className="w-full text-left px-4 py-3 transition-colors hover:bg-[var(--surface-secondary)]"
                            style={{
                              backgroundColor: n.is_read ? "transparent" : "var(--accent-soft)",
                            }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className="text-xs font-medium leading-snug"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {n.title}
                              </span>
                              <span
                                className="text-[10px] whitespace-nowrap shrink-0 tabular-nums"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                {formatRelativeTime(n.created_at)}
                              </span>
                            </div>
                            <p
                              className="text-xs mt-1 line-clamp-2"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {n.message}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Dark / Light Mode Switch */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="btn-glow-secondary h-10 w-10 rounded-full inline-flex items-center justify-center transition-all duration-200 hover:brightness-110"
              style={{
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.06)"
                  : "rgba(24, 21, 31, 0.05)",
                color: isDark ? "#fbbf24" : "#7c3aed",
                border: isDark
                  ? "1px solid rgba(255, 255, 255, 0.14)"
                  : "1px solid rgba(24, 21, 31, 0.12)",
              }}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Profile Pill Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setProfileOpen((o) => !o);
                }}
                aria-expanded={profileOpen}
                aria-label="User profile menu"
                className="btn-glow-secondary h-10 pl-2 pr-3.5 rounded-full inline-flex items-center gap-2.5 transition-all duration-200 hover:brightness-110"
                style={{
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.06)"
                    : "rgba(24, 21, 31, 0.05)",
                  border: isDark
                    ? "1px solid rgba(255, 255, 255, 0.14)"
                    : "1px solid rgba(24, 21, 31, 0.1)",
                  color: "var(--text-primary)",
                }}
              >
                <span
                  className="h-7 w-7 rounded-full inline-flex items-center justify-center text-[11px] font-semibold uppercase shrink-0 text-white"
                  style={{
                    background: "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)",
                    boxShadow: "0 0 12px rgba(168, 85, 247, 0.45)",
                  }}
                >
                  {initials}
                </span>
                <span className="text-[13px] font-medium max-w-[110px] truncate hidden sm:inline">
                  {user?.username}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                  style={{ color: "var(--text-secondary)" }}
                />
              </button>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div
                    className="animate-expand-down origin-top-right absolute right-0 mt-2 w-56 rounded-2xl overflow-hidden z-50 backdrop-blur-2xl p-1.5"
                    style={{
                      backgroundColor: "var(--surface-elevated)",
                      border: "1px solid var(--border)",
                      boxShadow: "var(--elevated-shadow)",
                    }}
                  >
                    <div
                      className="px-3 py-2.5 mb-1"
                      style={{ borderBottom: "1px solid var(--border-subtle)" }}
                    >
                      <p
                        className="text-xs font-semibold truncate"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {user?.username}
                      </p>
                      <p
                        className="text-[11px] truncate mt-0.5"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {workspaceLabel}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate(isAdmin ? "/admin/settings" : "/app/profile");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors hover:bg-[var(--surface-secondary)]"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {isAdmin ? (
                        <Settings className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                      ) : (
                        <UserCircle2 className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                      )}
                      {isAdmin ? "Workspace Settings" : "My Profile"}
                    </button>

                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors hover:bg-[var(--surface-secondary)]"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        {isDark ? (
                          <Sun className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                        ) : (
                          <Moon className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                        )}
                        {isDark ? "Light mode" : "Dark mode"}
                      </span>
                    </button>

                    <div
                      className="my-1"
                      style={{ borderTop: "1px solid var(--border-subtle)" }}
                    />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors hover:bg-[var(--status-red-bg)]"
                      style={{ color: "var(--status-red-fg)" }}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Horizontal Pill-Shaped Glass Navigation Bar + Total Points */}
      <div className="relative z-20 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-2">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Pill Glass Navigation Container */}
          <nav
            aria-label="Primary navigation"
            className="liquid-glass-nav no-scrollbar rounded-full p-1.5 overflow-x-auto max-w-full"
          >
            <div ref={navTrackRef} className="relative flex items-center gap-1 min-w-max">
              {bubble.visible && (
                <div
                  key={stretchCount}
                  aria-hidden="true"
                  className={`liquid-bubble top-0 bottom-0 rounded-full ${
                    stretchCount > 1 ? "liquid-bubble--stretch-x" : ""
                  }`}
                  style={
                    {
                      width: `${bubble.w}px`,
                      "--bx": `${bubble.x}px`,
                      "--by": "0px",
                      transform: `translate3d(${bubble.x}px, 0px, 0px)`,
                    } as React.CSSProperties
                  }
                />
              )}

              {navItems.map((item, idx) => {
                const active = isPathActive(location.pathname, item);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    ref={(el) => {
                      navLinkRefs.current[idx] = el;
                    }}
                    className="relative z-10 px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors duration-200"
                    style={{
                      color: active ? "var(--text-primary)" : "var(--text-secondary)",
                    }}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          </nav>

          {/* Right Side: Total Points Glowing Pill (for Members) */}
          {!isAdmin && (
            <div className="flex items-center justify-end shrink-0">
              <div
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tabular-nums backdrop-blur-xl"
                style={{
                  background: isDark
                    ? "linear-gradient(135deg, rgba(168, 85, 247, 0.24) 0%, rgba(124, 58, 237, 0.16) 100%)"
                    : "linear-gradient(135deg, rgba(139, 92, 246, 0.16) 0%, rgba(124, 58, 237, 0.1) 100%)",
                  color: isDark ? "#F3E8FF" : "#5B21B6",
                  border: "1px solid rgba(168, 85, 247, 0.48)",
                  boxShadow: isDark
                    ? "inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 0 22px rgba(168, 85, 247, 0.28)"
                    : "0 4px 16px rgba(139, 92, 246, 0.16)",
                }}
              >
                <Trophy className="h-3.5 w-3.5" style={{ color: isDark ? "#C084FC" : "#7C3AED" }} />
                <span>{user?.total_points ?? 0} Total Points</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-12">
        <div key={location.pathname} className="animate-page-in">
          {children}
        </div>
      </main>
    </div>
  );
}

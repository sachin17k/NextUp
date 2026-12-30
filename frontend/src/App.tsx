import { lazy, ReactNode, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./components/ui/Toast";
import { AppShell } from "./components/layout/AppShell";

const LoginPage = lazy(() => import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() =>
  import("./pages/RegisterPage").then((m) => ({ default: m.RegisterPage }))
);
const PendingApprovalPage = lazy(() =>
  import("./pages/PendingApprovalPage").then((m) => ({ default: m.PendingApprovalPage }))
);

const AdminDashboard = lazy(() =>
  import("./pages/admin/AdminDashboard").then((m) => ({ default: m.AdminDashboard }))
);
const AdminProjects = lazy(() =>
  import("./pages/admin/AdminProjects").then((m) => ({ default: m.AdminProjects }))
);
const AdminTasks = lazy(() =>
  import("./pages/admin/AdminTasks").then((m) => ({ default: m.AdminTasks }))
);
const AdminUsers = lazy(() =>
  import("./pages/admin/AdminUsers").then((m) => ({ default: m.AdminUsers }))
);
const AdminRegistrations = lazy(() =>
  import("./pages/admin/AdminRegistrations").then((m) => ({ default: m.AdminRegistrations }))
);
const AdminDomains = lazy(() =>
  import("./pages/admin/AdminDomains").then((m) => ({ default: m.AdminDomains }))
);
const AdminReviews = lazy(() =>
  import("./pages/admin/AdminReviews").then((m) => ({ default: m.AdminReviews }))
);
const AdminSettings = lazy(() =>
  import("./pages/admin/AdminSettings").then((m) => ({ default: m.AdminSettings }))
);

const UserDashboard = lazy(() =>
  import("./pages/user/UserDashboard").then((m) => ({ default: m.UserDashboard }))
);
const UserProjects = lazy(() =>
  import("./pages/user/UserProjects").then((m) => ({ default: m.UserProjects }))
);
const UserTasks = lazy(() =>
  import("./pages/user/UserTasks").then((m) => ({ default: m.UserTasks }))
);
const UserProfile = lazy(() =>
  import("./pages/user/UserProfile").then((m) => ({ default: m.UserProfile }))
);
const LeaderboardPage = lazy(() =>
  import("./pages/shared/LeaderboardPage").then((m) => ({ default: m.LeaderboardPage }))
);

function RouteFallback() {
  return (
    <div
      className="min-h-[60svh] flex items-center justify-center p-6"
      role="status"
      aria-label="Loading page"
    >
      <div className="glass-subcard inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-xs font-medium">
        <span
          className="h-2.5 w-2.5 rounded-full animate-pulse"
          style={{
            backgroundColor: "var(--accent)",
            boxShadow: "0 0 12px var(--accent)",
          }}
        />
        <span style={{ color: "var(--text-secondary)" }}>Loading...</span>
      </div>
    </div>
  );
}

function RequireAuth({
  role,
  children,
}: {
  role: "admin" | "user";
  children: ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="min-h-[100svh] flex items-center justify-center text-sm"
        style={{ backgroundColor: "var(--bg)", color: "var(--text-secondary)" }}
      >
        Loading workspace...
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (role === "admin" && user.role !== "admin") {
    return <Navigate to="/app" replace />;
  }
  if (role === "user" && user.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

function StaticLanding() {
  return (
    <iframe
      src="/schoenen-landing.html"
      title="SCHOENEN DIS LLP"
      className="w-full h-[100svh] border-0 block bg-[#050505]"
    />
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
              {/* Public */}
              <Route path="/" element={<StaticLanding />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/pending-approval" element={<PendingApprovalPage />} />

              {/* Admin Portal */}
              <Route
                path="/admin"
                element={
                  <RequireAuth role="admin">
                    <AdminDashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/projects"
                element={
                  <RequireAuth role="admin">
                    <AdminProjects />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/tasks"
                element={
                  <RequireAuth role="admin">
                    <AdminTasks />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <RequireAuth role="admin">
                    <AdminUsers />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/registrations"
                element={
                  <RequireAuth role="admin">
                    <AdminRegistrations />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/domains"
                element={
                  <RequireAuth role="admin">
                    <AdminDomains />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/reviews"
                element={
                  <RequireAuth role="admin">
                    <AdminReviews />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/leaderboard"
                element={
                  <RequireAuth role="admin">
                    <LeaderboardPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <RequireAuth role="admin">
                    <AdminSettings />
                  </RequireAuth>
                }
              />

              {/* User Portal */}
              <Route
                path="/app"
                element={
                  <RequireAuth role="user">
                    <UserDashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/app/projects"
                element={
                  <RequireAuth role="user">
                    <UserProjects />
                  </RequireAuth>
                }
              />
              <Route
                path="/app/tasks"
                element={
                  <RequireAuth role="user">
                    <UserTasks mode="all" />
                  </RequireAuth>
                }
              />
              <Route
                path="/app/improvements"
                element={
                  <RequireAuth role="user">
                    <UserTasks mode="improvements" />
                  </RequireAuth>
                }
              />
              <Route
                path="/app/completed"
                element={
                  <RequireAuth role="user">
                    <UserTasks mode="completed" />
                  </RequireAuth>
                }
              />
              <Route
                path="/app/leaderboard"
                element={
                  <RequireAuth role="user">
                    <LeaderboardPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/app/profile"
                element={
                  <RequireAuth role="user">
                    <UserProfile />
                  </RequireAuth>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;

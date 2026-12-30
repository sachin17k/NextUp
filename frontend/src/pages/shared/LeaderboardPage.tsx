import { useCallback, useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { api } from "../../api/client";
import type { Domain, LeaderboardRow } from "../../types";
import {
  Card,
  EmptyState,
  FilterPillSelect,
  LoadingBlock,
  PageHeader,
  Pill,
} from "../../components/ui/primitives";
import { usePageMeta } from "../../utils/seo";

export function LeaderboardPage() {
  usePageMeta("Leaderboard — Task Portal");
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [domainFilter, setDomainFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [lb, doms] = await Promise.all([
        api.get<LeaderboardRow[]>(domainFilter ? `/leaderboard/?domain=${domainFilter}` : "/leaderboard/"),
        api.get<Domain[]>("/domains/?active=true"),
      ]);
      setRows(lb);
      setDomains(doms);
    } finally {
      setLoading(false);
    }
  }, [domainFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Leaderboard"
        description="Rankings calculated from completed, admin-approved task points."
        actions={
          <FilterPillSelect
            ariaLabel="Filter leaderboard by domain"
            value={domainFilter}
            onChange={setDomainFilter}
            className="min-w-[175px]"
            options={[
              { value: "", label: "All domains" },
              ...domains.map((d) => ({ value: String(d.id), label: d.name })),
            ]}
          />
        }
      />

      {loading ? (
        <LoadingBlock rows={5} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="No rankings yet"
          description="Approved users will appear here once tasks are completed and scored."
        />
      ) : (
        <div className="space-y-5">
          {/* Colorful Podium Cards for Top 3 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {rows.slice(0, 3).map((r, idx) => {
              const variant = (["pink", "blue", "green"] as const)[idx % 3];
              return (
                <div
                  key={r.id}
                  className={`glass-kpi glass-kpi-${variant} rounded-2xl p-5 flex flex-col justify-between gap-3 text-white`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white tabular-nums"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.22)",
                        border: "1px solid rgba(255, 255, 255, 0.34)",
                      }}
                    >
                      <Trophy className="h-3.5 w-3.5" /> Rank #{r.rank}
                    </span>
                    <span className="text-xs text-white/85">{r.domain_name}</span>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-white truncate">{r.username}</p>
                    <p className="text-xs text-white/85 mt-0.5 tabular-nums">
                      {r.completed_tasks} completed tasks
                    </p>
                  </div>
                  <div
                    className="pt-2.5 flex items-baseline justify-between"
                    style={{ borderTop: "1px solid rgba(255, 255, 255, 0.2)" }}
                  >
                    <span className="text-xs text-white/85">Earned Points</span>
                    <span className="text-2xl font-bold tabular-nums text-white">
                      {r.total_points}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <Card className="overflow-hidden">
            <div
              aria-hidden="true"
              className="h-[2px] w-full"
              style={{
                background: "linear-gradient(90deg, #ec4899 0%, #a855f7 50%, #3b82f6 100%)",
                boxShadow: "0 0 12px rgba(168, 85, 247, 0.5)",
              }}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr
                    className="text-left text-xs font-medium"
                    style={{
                      color: "var(--text-secondary)",
                      backgroundColor: "rgba(168, 85, 247, 0.08)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <th className="px-5 py-3.5 w-20">Rank</th>
                    <th className="px-5 py-3.5">Username</th>
                    <th className="px-5 py-3.5">Domain</th>
                    <th className="px-5 py-3.5 text-right">Completed Tasks</th>
                    <th className="px-5 py-3.5 text-right">Total Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-white/[0.04] transition-colors">
                      <td className="px-5 py-3.5 tabular-nums font-semibold">
                        <Pill
                          tone={
                            r.rank === 1
                              ? "purple"
                              : r.rank === 2
                              ? "blue"
                              : r.rank === 3
                              ? "green"
                              : "neutral"
                          }
                        >
                          #{r.rank}
                        </Pill>
                      </td>
                      <td className="px-5 py-3.5 font-medium" style={{ color: "var(--text-primary)" }}>
                        {r.username}
                      </td>
                      <td className="px-5 py-3.5">
                        <Pill tone="purple">{r.domain_name}</Pill>
                      </td>
                      <td
                        className="px-5 py-3.5 text-right tabular-nums"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {r.completed_tasks}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right tabular-nums font-semibold"
                        style={{ color: "var(--status-purple-fg)" }}
                      >
                        {r.total_points} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

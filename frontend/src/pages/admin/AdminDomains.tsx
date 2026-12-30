import { FormEvent, useCallback, useEffect, useState } from "react";
import { Layers, Pencil, Plus, Power, Trash2, Users } from "lucide-react";
import { api } from "../../api/client";
import type { Domain, User } from "../../types";
import {
  Button,
  EmptyState,
  FieldLabel,
  Input,
  LoadingBlock,
  Modal,
  PageHeader,
  Pill,
  Textarea,
} from "../../components/ui/primitives";
import { useToast } from "../../components/ui/Toast";
import { usePageMeta } from "../../utils/seo";

const DOMAIN_VARIANTS = ["purple", "blue", "pink", "green", "amber"] as const;

export function AdminDomains() {
  usePageMeta("Domains — Admin — Task Portal");
  const toast = useToast();

  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Domain | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", is_active: true });

  const [usersModal, setUsersModal] = useState<Domain | null>(null);
  const [domainUsers, setDomainUsers] = useState<User[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.get<Domain[]>("/domains/");
      setDomains(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", description: "", is_active: true });
    setModalOpen(true);
  };

  const openEdit = (d: Domain) => {
    setEditing(d);
    setForm({ name: d.name, description: d.description, is_active: d.is_active });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/domains/${editing.id}/`, form);
        toast.success("Domain updated.");
      } else {
        await api.post("/domains/", form);
        toast.success("Domain added.");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save domain.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (d: Domain) => {
    try {
      await api.post(`/domains/${d.id}/toggle_active/`);
      toast.success(d.is_active ? `Deactivated "${d.name}".` : `Activated "${d.name}".`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update domain.");
    }
  };

  const handleDelete = async (d: Domain) => {
    try {
      await api.delete(`/domains/${d.id}/`);
      toast.success(`Deleted "${d.name}".`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cannot delete domain.");
    }
  };

  const viewUsers = async (d: Domain) => {
    setUsersModal(d);
    const list = await api.get<User[]>(`/domains/${d.id}/users/`);
    setDomainUsers(list);
  };

  return (
    <div>
      <PageHeader
        title="Domains"
        description="Manage active company domains available during user registration and project setup."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Domain
          </Button>
        }
      />

      {loading ? (
        <LoadingBlock rows={3} />
      ) : domains.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="No domains configured"
          description="Add company domains so users can select one when requesting access."
          action={
            <Button size="sm" onClick={openCreate}>
              Add Domain
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {domains.map((d, idx) => {
            const variant = DOMAIN_VARIANTS[idx % DOMAIN_VARIANTS.length];
            return (
              <div
                key={d.id}
                className={`glass-kpi glass-kpi-${variant} rounded-2xl p-5 flex flex-col justify-between gap-4 text-white`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[15.5px] font-semibold text-white">
                      {d.name}
                    </h2>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium shrink-0 text-white"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.2)",
                        border: "1px solid rgba(255, 255, 255, 0.34)",
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: d.is_active ? "#4ade80" : "#cbd5e1",
                          boxShadow: d.is_active ? "0 0 6px #4ade80" : "none",
                        }}
                      />
                      {d.is_active ? "Active" : "Archived"}
                    </span>
                  </div>
                  <p className="text-xs mt-2.5 leading-relaxed text-white/85">
                    {d.description || "No description provided."}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-4 text-xs tabular-nums text-white/90">
                    <button
                      type="button"
                      onClick={() => viewUsers(d)}
                      className="inline-flex items-center gap-1 hover:text-white hover:underline"
                    >
                      <Users className="h-3.5 w-3.5" /> {d.user_count ?? 0} users
                    </button>
                    <span>{d.project_count ?? 0} projects</span>
                    <span>{d.task_count ?? 0} tasks</span>
                  </div>

                  <div
                    className="pt-3 flex items-center justify-end gap-1.5 flex-wrap"
                    style={{ borderTop: "1px solid rgba(255, 255, 255, 0.2)" }}
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(d)}
                      className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-white transition-all hover:bg-white/20"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.14)",
                        border: "1px solid rgba(255, 255, 255, 0.24)",
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(d)}
                      className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-white transition-all hover:bg-white/20"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.14)",
                        border: "1px solid rgba(255, 255, 255, 0.24)",
                      }}
                    >
                      <Power className="h-3.5 w-3.5" /> {d.is_active ? "Deactivate" : "Activate"}
                    </button>
                    {!d.is_referenced && (
                      <button
                        type="button"
                        onClick={() => handleDelete(d)}
                        aria-label={`Delete ${d.name}`}
                        className="h-8 w-8 rounded-full inline-flex items-center justify-center text-white transition-all hover:bg-red-500/40"
                        style={{
                          backgroundColor: "rgba(239, 68, 68, 0.28)",
                          border: "1px solid rgba(255, 255, 255, 0.28)",
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit domain" : "Add domain"}
        size="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="dom-name" required>
              Domain name
            </FieldLabel>
            <Input
              id="dom-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Web Development"
            />
          </div>
          <div>
            <FieldLabel htmlFor="dom-desc">Description</FieldLabel>
            <Textarea
              id="dom-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short summary of work in this domain..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save Changes" : "Add Domain"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={usersModal !== null}
        onClose={() => setUsersModal(null)}
        title={`Users in ${usersModal?.name || ""}`}
        size="sm"
      >
        {domainUsers.length === 0 ? (
          <p className="text-xs py-6 text-center" style={{ color: "var(--text-secondary)" }}>
            No users assigned to this domain yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {domainUsers.map((u) => (
              <div key={u.id} className="py-2.5 flex items-center justify-between text-sm">
                <span style={{ color: "var(--text-primary)" }}>{u.username}</span>
                <Pill tone={u.approval_status === "approved" ? "green" : "amber"}>
                  {u.approval_status}
                </Pill>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

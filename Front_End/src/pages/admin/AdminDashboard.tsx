import { useCallback, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Users, Stethoscope, Building2, MapPinned, MessageSquareText, ShieldCheck, LayoutGrid, Search,
  Trash2, Pencil, Plus, UserRound, Star, Ban, CheckCircle2,
} from "lucide-react";
import api, { errMsg, formatDate } from "../../lib/api";
import type { City, Clinic, Doctor, Review, User } from "../../lib/types";
import ClinicForm from "../../components/ClinicForm";
import {
  Avatar, Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Select, Spinner, StatCard, Stars, VerifiedBadge,
} from "../../components/ui";

type Tab = "overview" | "users" | "doctors" | "clinics" | "cities" | "reviews";
type Notify = { success: (s: string) => void; error: (s: string) => void };

import useToast from "../../components/useToast";

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const t = useToast();
  const tabs: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <LayoutGrid size={16} /> },
    { id: "users", label: "Users", icon: <Users size={16} /> },
    { id: "doctors", label: "Doctor verification", icon: <ShieldCheck size={16} /> },
    { id: "clinics", label: "Clinics", icon: <Building2 size={16} /> },
    { id: "cities", label: "Cities", icon: <MapPinned size={16} /> },
    { id: "reviews", label: "Reviews", icon: <MessageSquareText size={16} /> },
  ];

  return (
    <div>
      {t.toastNode}
      <PageHeader title="Admin panel" subtitle="Manage all users and data on the platform." />
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1.5">
        {tabs.map((x) => (
          <button
            key={x.id}
            onClick={() => setTab(x.id)}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${tab === x.id ? "bg-ink text-white" : "text-muted hover:bg-paper hover:text-ink"}`}
          >
            {x.icon} {x.label}
          </button>
        ))}
      </div>
      {tab === "overview" && <Overview go={setTab} />}
      {tab === "users" && <UsersTab n={t} />}
      {tab === "doctors" && <DoctorsTab n={t} />}
      {tab === "clinics" && <ClinicsTab n={t} />}
      {tab === "cities" && <CitiesTab n={t} />}
      {tab === "reviews" && <ReviewsTab n={t} />}
    </div>
  );
}

// ── OVERVIEW ───────────────────────────────────────────
type StatsT = {
  patients: number; doctors: number; verifiedDoctors: number; pendingDoctors: number; admins: number;
  clinics: number; cities: number; reviews: number; inactiveUsers: number; avgRating: number;
  topCities: { city: string; clinics: number }[];
};

function Overview({ go }: { go: (t: Tab) => void }) {
  const [s, setS] = useState<StatsT | null>(null);
  useEffect(() => { api.get("/admin/stats").then((r) => setS(r.data)); }, []);
  if (!s) return <Spinner />;
  const max = Math.max(1, ...s.topCities.map((c) => c.clinics));
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Patients" value={s.patients} icon={<UserRound size={20} />} />
        <StatCard label="Doctors" value={s.doctors} icon={<Stethoscope size={20} />} tone="blue" />
        <StatCard label="Clinics" value={s.clinics} icon={<Building2 size={20} />} tone="ink" />
        <StatCard label="Reviews" value={s.reviews} icon={<MessageSquareText size={20} />} tone="warn" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h3 className="font-bold">Doctor verification</h3>
          <div className="mt-4 flex items-end gap-2">
            <span className="text-4xl font-extrabold">{s.pendingDoctors}</span><span className="pb-1 text-muted">pending</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-brand" style={{ width: `${s.doctors ? (s.verifiedDoctors / s.doctors) * 100 : 0}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">{s.verifiedDoctors} of {s.doctors} doctors verified</p>
          <Button className="mt-4" size="sm" variant="outline" onClick={() => go("doctors")}>Review pending</Button>
        </Card>
        <Card>
          <h3 className="font-bold">Platform health</h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Average rating</dt><dd className="flex items-center gap-1 font-bold"><Star size={14} className="fill-[#f5a524] text-[#f5a524]" /> {s.avgRating || "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Cities covered</dt><dd className="font-bold">{s.cities}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Admins</dt><dd className="font-bold">{s.admins}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Deactivated accounts</dt><dd className="font-bold">{s.inactiveUsers}</dd></div>
          </dl>
        </Card>
        <Card>
          <h3 className="font-bold">Clinics by city</h3>
          <div className="mt-4 space-y-2.5">
            {s.topCities.map((c) => (
              <div key={c.city} className="text-sm">
                <div className="mb-1 flex justify-between"><span>{c.city}</span><span className="font-semibold">{c.clinics}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent" style={{ width: `${(c.clinics / max) * 100}%` }} /></div>
              </div>
            ))}
            {s.topCities.length === 0 && <p className="text-sm text-muted">No clinics yet.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ── USERS ──────────────────────────────────────────────
function UsersTab({ n }: { n: Notify }) {
  const [docs, setDocs] = useState<User[] | null>(null);
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(() => {
    api.get("/admin/users", { params: { role, q } }).then((r) => setDocs(r.data.docs));
  }, [role, q]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const toggle = async (u: User) => {
    try {
      const r = await api.patch(`/admin/users/${u._id}/status`, { status: !u.status });
      n.success(r.data.msg);
      load();
    } catch (e) { n.error(errMsg(e)); }
  };
  const del = async (u: User) => {
    if (!window.confirm(`Permanently delete ${u.name} (${u.role})? Their profile and reviews will also be removed.`)) return;
    try {
      await api.delete(`/admin/users/${u._id}`);
      n.success("User deleted");
      load();
    } catch (e) { n.error(errMsg(e)); }
  };

  return (
    <Card className="!p-0">
      <div className="flex flex-wrap gap-3 border-b border-line p-4">
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-line px-3">
          <Search size={16} className="text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone" className="w-full py-2 outline-none" />
        </div>
        <Select value={role} onChange={(e) => setRole(e.target.value)} className="!w-auto">
          <option value="">All roles</option><option>Patient</option><option>Doctor</option><option>Admin</option>
        </Select>
      </div>
      {!docs ? <Spinner /> : docs.length === 0 ? <div className="p-6"><Empty title="No users found" /></div> : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody>
              {docs.map((u) => (
                <tr key={u._id} className="border-t border-line">
                  <td className="px-4 py-3"><div className="flex items-center gap-2.5"><Avatar src={u.profile_pic} name={u.name} size={34} /><div><p className="font-semibold">{u.name}</p><p className="text-xs text-muted">{u.email}</p></div></div></td>
                  <td className="px-4 py-3"><Badge tone={u.role === "Doctor" ? "blue" : u.role === "Admin" ? "neutral" : "brand"}>{u.role}</Badge></td>
                  <td className="px-4 py-3 text-muted">{u.phone || "—"}</td>
                  <td className="px-4 py-3 text-muted">{u.address?.city || "—"}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3">{u.status ? <Badge tone="brand">Active</Badge> : <Badge tone="danger">Deactivated</Badge>}</td>
                  <td className="px-4 py-3">
                    {u.role !== "Admin" && (
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => toggle(u)}>{u.status ? <><Ban size={14} /> Deactivate</> : <><CheckCircle2 size={14} /> Activate</>}</Button>
                        <Button size="sm" variant="danger" onClick={() => del(u)} aria-label="Delete"><Trash2 size={14} /></Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ── DOCTOR VERIFICATION ────────────────────────────────
function DoctorsTab({ n }: { n: Notify }) {
  const [docs, setDocs] = useState<Doctor[] | null>(null);
  const [filter, setFilter] = useState("false");
  const load = useCallback(() => { api.get("/admin/doctors", { params: { verified: filter } }).then((r) => setDocs(r.data.docs)); }, [filter]);
  useEffect(load, [load]);

  const verify = async (d: Doctor, v: boolean) => {
    try {
      const r = await api.patch(`/admin/doctors/${d._id}/verify`, { verified: v });
      n.success(r.data.msg);
      load();
    } catch (e) { n.error(errMsg(e)); }
  };

  return (
    <div>
      <div className="mb-4 flex gap-2">
        {[["false", "Pending"], ["true", "Verified"], ["", "All"]].map(([v, l]) => (
          <Button key={l} size="sm" variant={filter === v ? "secondary" : "outline"} onClick={() => setFilter(v)}>{l}</Button>
        ))}
      </div>
      {!docs ? <Spinner /> : docs.length === 0 ? <Empty icon={<ShieldCheck size={30} />} title="Nothing here" text={filter === "false" ? "All doctors are verified." : undefined} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {docs.map((d) => (
            <Card key={d._id}>
              <div className="flex items-start gap-3">
                <Avatar src={d.user?.profile_pic} name={d.user?.name} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">{d.user?.name}</p>
                    <VerifiedBadge verified={d.verified} />
                  </div>
                  <p className="text-sm text-muted">{d.user?.email} · {d.user?.phone}</p>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <dt className="text-muted">License no.</dt><dd className="font-semibold">{d.license_no || <span className="text-danger">Not provided</span>}</dd>
                <dt className="text-muted">Specializations</dt><dd className="font-semibold">{d.specializations.join(", ") || "—"}</dd>
                <dt className="text-muted">Experience</dt><dd className="font-semibold">{d.years_experience} yrs</dd>
                <dt className="text-muted">Clinic</dt><dd className="font-semibold">{d.clinic ? `${d.clinic.clinic_name}, ${d.clinic.city?.city_name}` : <span className="text-danger">Not selected</span>}</dd>
              </dl>
              <div className="mt-4 flex gap-2 border-t border-line pt-4">
                {d.verified ? (
                  <Button size="sm" variant="danger" onClick={() => verify(d, false)}>Revoke verification</Button>
                ) : (
                  <Button size="sm" onClick={() => verify(d, true)} disabled={!d.license_no || !d.clinic}><ShieldCheck size={15} /> Verify doctor</Button>
                )}
                {d.clinic && <Link to={`/doctors/${d._id}`}><Button size="sm" variant="ghost">View profile</Button></Link>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ── CLINICS ────────────────────────────────────────────
function ClinicsTab({ n }: { n: Notify }) {
  const [docs, setDocs] = useState<Clinic[] | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [cityF, setCityF] = useState("");
  const [editing, setEditing] = useState<Clinic | null | "new">(null);

  const load = useCallback(() => { api.get("/clinic", { params: { city: cityF } }).then((r) => setDocs(r.data.docs)); }, [cityF]);
  useEffect(load, [load]);
  useEffect(() => { api.get("/city").then((r) => setCities(r.data.docs)); }, []);

  const del = async (c: Clinic) => {
    if (!window.confirm(`Delete clinic "${c.clinic_name}"?`)) return;
    try { await api.delete(`/clinic/${c._id}`); n.success("Clinic deleted"); load(); } catch (e) { n.error(errMsg(e)); }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap justify-between gap-3">
        <Select value={cityF} onChange={(e) => setCityF(e.target.value)} className="!w-auto">
          <option value="">All cities</option>
          {cities.map((c) => <option key={c._id} value={c._id}>{c.city_name}</option>)}
        </Select>
        <Button onClick={() => setEditing("new")}><Plus size={16} /> Add clinic</Button>
      </div>
      {!docs ? <Spinner /> : docs.length === 0 ? <Empty icon={<Building2 size={30} />} title="No clinics" /> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {docs.map((c) => (
            <Card key={c._id} className="flex flex-col">
              <p className="font-bold">{c.clinic_name}</p>
              <p className="text-sm text-muted">{[c.address.street, c.city?.city_name, c.address.pincode].filter(Boolean).join(", ")}</p>
              <p className="mt-2 text-sm">{c.contact_no}</p>
              <div className="mt-2 flex flex-wrap gap-1">{c.services.slice(0, 4).map((s) => <Badge key={s}>{s}</Badge>)}</div>
              <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
                <span className="text-sm text-muted">{c.doctorCount} doctor{c.doctorCount !== 1 ? "s" : ""}</span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => setEditing(c)}><Pencil size={14} /></Button>
                  <Button size="sm" variant="danger" onClick={() => del(c)}><Trash2 size={14} /></Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add clinic" : "Edit clinic"} wide>
        <ClinicForm
          key={editing === "new" ? "new" : editing?._id}
          cities={cities}
          clinic={editing === "new" ? null : editing}
          onSaved={() => { setEditing(null); n.success("Clinic saved"); load(); }}
        />
      </Modal>
    </div>
  );
}

// ── CITIES ─────────────────────────────────────────────
function CitiesTab({ n }: { n: Notify }) {
  const [docs, setDocs] = useState<City[] | null>(null);
  const [form, setForm] = useState({ city_name: "", state: "" });
  const [editId, setEditId] = useState<string | null>(null);
  const load = () => api.get("/city").then((r) => setDocs(r.data.docs));
  useEffect(() => { load(); }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.city_name.trim() || !form.state.trim()) return n.error("City name and state are required");
    try {
      if (editId) await api.put(`/city/${editId}`, form);
      else await api.post("/city", form);
      n.success(editId ? "City updated" : "City added");
      setForm({ city_name: "", state: "" });
      setEditId(null);
      load();
    } catch (err) { n.error(errMsg(err)); }
  };
  const del = async (c: City) => {
    if (!window.confirm(`Delete ${c.city_name}?`)) return;
    try { await api.delete(`/city/${c._id}`); n.success("City deleted"); load(); } catch (e) { n.error(errMsg(e)); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <h3 className="font-bold">{editId ? "Edit city" : "Add a city"}</h3>
          <Field label="City name"><Input value={form.city_name} onChange={(e) => setForm({ ...form, city_name: e.target.value })} /></Field>
          <Field label="State"><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></Field>
          <div className="flex gap-2">
            <Button type="submit">{editId ? "Save" : "Add city"}</Button>
            {editId && <Button type="button" variant="ghost" onClick={() => { setEditId(null); setForm({ city_name: "", state: "" }); }}>Cancel</Button>}
          </div>
        </form>
      </Card>
      <Card className="!p-0 lg:col-span-2">
        {!docs ? <Spinner /> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-paper text-xs uppercase tracking-wider text-muted"><tr><th className="px-4 py-3">City</th><th className="px-4 py-3">State</th><th className="px-4 py-3">Clinics</th><th className="px-4 py-3" /></tr></thead>
            <tbody>
              {docs.map((c) => (
                <tr key={c._id} className="border-t border-line">
                  <td className="px-4 py-3 font-semibold">{c.city_name}</td>
                  <td className="px-4 py-3 text-muted">{c.state}</td>
                  <td className="px-4 py-3">{c.clinicCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => { setEditId(c._id); setForm({ city_name: c.city_name, state: c.state }); }}><Pencil size={14} /></Button>
                      <Button size="sm" variant="danger" onClick={() => del(c)}><Trash2 size={14} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

// ── REVIEWS ────────────────────────────────────────────
function ReviewsTab({ n }: { n: Notify }) {
  const [docs, setDocs] = useState<Review[] | null>(null);
  const [low, setLow] = useState(false);
  const load = useCallback(() => { api.get("/admin/reviews", { params: low ? { maxRating: 2 } : {} }).then((r) => setDocs(r.data.docs)); }, [low]);
  useEffect(load, [load]);

  const del = async (r: Review) => {
    if (!window.confirm("Remove this review?")) return;
    try { await api.delete(`/review/${r._id}`); n.success("Review removed"); load(); } catch (e) { n.error(errMsg(e)); }
  };

  return (
    <div>
      <label className="mb-4 inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} className="accent-[#0e8c7e]" /> Show only low ratings (1–2★)
      </label>
      {!docs ? <Spinner /> : docs.length === 0 ? <Empty title="No reviews" /> : (
        <div className="space-y-3">
          {docs.map((r) => {
            const d = r.doctor as Doctor;
            return (
              <Card key={r._id} className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold">{r.patient?.user?.name || "Deleted patient"}</span>
                    <span className="text-muted">→</span>
                    <Link to={`/doctors/${d?._id}`} className="font-bold text-brand hover:underline">{d?.user?.name}</Link>
                    <Stars value={r.rating} size={13} />
                    <span className="text-muted">{formatDate(r.created_at)}</span>
                  </div>
                  <p className="mt-1.5 text-sm">{r.comment}</p>
                </div>
                <Button size="sm" variant="danger" onClick={() => del(r)}><Trash2 size={14} /> Remove</Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

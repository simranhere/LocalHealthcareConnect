import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Star, ThumbsUp, ClipboardCheck, HeartPulse, Droplet, AlertTriangle, PhoneCall } from "lucide-react";
import api, { getUser } from "../../lib/api";
import type { Doctor, Patient } from "../../lib/types";
import DoctorCard from "../../components/DoctorCard";
import { Card, StatCard, Spinner, Badge } from "../../components/ui";

export default function PatientDashboard() {
  const user = getUser()!;
  const [stats, setStats] = useState<{ reviewsWritten: number; helpfulVotes: number; profileCompletion: number } | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [nearby, setNearby] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, p, f] = await Promise.all([api.get("/patient/stats"), api.get("/patient/profile"), api.get("/doctor/filters")]);
        setStats(s.data);
        setPatient(p.data.doc);
        // suggest doctors in the patient's own city when it exists in the CITY table
        const myCity = (user.address?.city || "").toLowerCase();
        const match = f.data.cities.find((c: { city_name: string }) => c.city_name.toLowerCase() === myCity);
        const r = await api.get("/doctor/search", { params: { city: match?._id || "", limit: 3, sort: "rating" } });
        setNearby(r.data.docs);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-brand to-[#1b7fb0] p-7 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-white/80">Welcome back</p>
          <h1 className="mt-1 text-3xl font-extrabold">{user.name.split(" ")[0]} 👋</h1>
          <p className="mt-1 text-white/85">Find a trusted doctor near {user.address?.city || "you"}.</p>
        </div>
        <Link to="/doctors" className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-5 py-3 font-semibold text-brand-dark hover:bg-brand-soft sm:self-auto">
          <Search size={18} /> Find doctors
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Reviews written" value={stats?.reviewsWritten ?? 0} icon={<Star size={20} />} />
        <StatCard label="Helpful votes received" value={stats?.helpfulVotes ?? 0} icon={<ThumbsUp size={20} />} tone="blue" />
        <StatCard label="Profile complete" value={`${stats?.profileCompletion ?? 0}%`} icon={<ClipboardCheck size={20} />} tone="warn" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold"><HeartPulse size={18} className="text-brand" /> Health card</h2>
            <Link to="/patient/profile" className="text-sm font-semibold text-brand hover:underline">Edit</Link>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt className="flex items-center gap-1.5 text-muted"><Droplet size={14} /> Blood group</dt><dd className="font-bold">{patient?.blood_group || "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Age</dt><dd className="font-bold">{user.age ?? "—"}</dd></div>
            <div>
              <dt className="mb-1 flex items-center gap-1.5 text-muted"><AlertTriangle size={14} /> Allergies</dt>
              <dd className="flex flex-wrap gap-1">{patient?.allergies.length ? patient.allergies.map((a) => <Badge key={a} tone="danger">{a}</Badge>) : <span>None recorded</span>}</dd>
            </div>
            <div>
              <dt className="mb-1 text-muted">Medical history</dt>
              <dd className="flex flex-wrap gap-1">{patient?.medical_history.length ? patient.medical_history.map((a) => <Badge key={a}>{a}</Badge>) : <span>None recorded</span>}</dd>
            </div>
            {patient?.emergency_contacts[0] && (
              <div className="rounded-xl bg-paper p-3">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><PhoneCall size={13} /> Emergency contact</dt>
                <dd className="mt-1 font-semibold">{patient.emergency_contacts[0].name} ({patient.emergency_contacts[0].relation}) · {patient.emergency_contacts[0].phone}</dd>
              </div>
            )}
          </dl>
          {(stats?.profileCompletion ?? 0) < 100 && (
            <Link to="/patient/profile" className="mt-4 block rounded-xl bg-[#fff4e0] px-3 py-2 text-sm font-semibold text-warn">Complete your profile →</Link>
          )}
        </Card>

        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Top doctors {user.address?.city ? `in ${user.address.city}` : "for you"}</h2>
            <Link to="/doctors" className="text-sm font-semibold text-brand hover:underline">See all</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {nearby.slice(0, 2).map((d) => <DoctorCard key={d._id} d={d} />)}
          </div>
          {nearby.length === 0 && <p className="text-muted">No doctors listed in your city yet.</p>}
        </div>
      </div>
    </div>
  );
}

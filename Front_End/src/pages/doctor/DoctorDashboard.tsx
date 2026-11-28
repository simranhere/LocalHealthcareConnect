import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, MessageSquareText, ThumbsUp, ShieldCheck, ShieldAlert, Building2, MapPin, Phone, ExternalLink } from "lucide-react";
import api, { getUser } from "../../lib/api";
import type { Doctor, Review } from "../../lib/types";
import ReviewItem from "../../components/ReviewItem";
import { Button, Card, Empty, Spinner, StatCard, Stars } from "../../components/ui";

type Stats = {
  doctor: Doctor; avgRating: number; totalReviews: number; ratingBreakdown: Record<string, number>;
  helpfulVotes: number; recentReviews: Review[]; missingFields: string[];
};

export default function DoctorDashboard() {
  const user = getUser()!;
  const [s, setS] = useState<Stats | null>(null);

  useEffect(() => { api.get("/doctor/stats").then((r) => setS(r.data)); }, []);
  if (!s) return <Spinner />;
  const d = s.doctor;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-muted">Doctor dashboard</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Hello, {user.name}</h1>
        </div>
        {d.clinic && <Link to={`/doctors/${d._id}`}><Button variant="outline"><ExternalLink size={16} /> Public profile</Button></Link>}
      </div>

      {s.missingFields.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#f3d9a8] bg-[#fff8eb] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-bold text-warn">Complete your profile to appear in search</p>
            <p className="text-sm text-[#7a5a1e]">Missing: {s.missingFields.join(", ")}</p>
          </div>
          <Link to="/doctor/profile"><Button>Complete profile</Button></Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Average rating" value={s.avgRating ? s.avgRating.toFixed(1) : "—"} icon={<Star size={20} />} tone="warn" />
        <StatCard label="Total reviews" value={s.totalReviews} icon={<MessageSquareText size={20} />} />
        <StatCard label="Helpful votes" value={s.helpfulVotes} icon={<ThumbsUp size={20} />} tone="blue" />
        <StatCard
          label="Verification"
          value={<span className="text-lg">{d.verified ? "Verified" : "Pending"}</span>}
          icon={d.verified ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
          tone={d.verified ? "brand" : "ink"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-bold">Rating breakdown</h2>
            <div className="mb-4 flex items-center gap-3">
              <span className="text-4xl font-extrabold">{s.avgRating ? s.avgRating.toFixed(1) : "0.0"}</span>
              <div><Stars value={s.avgRating} /><p className="text-xs text-muted">{s.totalReviews} reviews</p></div>
            </div>
            {[5, 4, 3, 2, 1].map((n) => (
              <div key={n} className="mb-1.5 flex items-center gap-2 text-xs">
                <span className="w-6 font-semibold">{n}★</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-[#f5a524]" style={{ width: `${s.totalReviews ? (s.ratingBreakdown[n] / s.totalReviews) * 100 : 0}%` }} />
                </div>
                <span className="w-5 text-muted">{s.ratingBreakdown[n]}</span>
              </div>
            ))}
          </Card>

          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-bold"><Building2 size={18} className="text-brand" /> Works at</h2>
            {d.clinic ? (
              <div className="space-y-2 text-sm">
                <p className="font-bold">{d.clinic.clinic_name}</p>
                <p className="flex gap-2 text-muted"><MapPin size={15} className="mt-0.5 shrink-0" />{[d.clinic.address.street, d.clinic.address.city, d.clinic.address.state].filter(Boolean).join(", ")}</p>
                <p className="flex gap-2 text-muted"><Phone size={15} className="shrink-0" />{d.clinic.contact_no}</p>
              </div>
            ) : (
              <p className="text-sm text-muted">No clinic selected. <Link to="/doctor/profile" className="font-semibold text-brand">Add one</Link></p>
            )}
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <h2 className="font-bold">Recent patient reviews</h2>
          {s.recentReviews.length === 0 ? (
            <div className="mt-4"><Empty icon={<MessageSquareText size={28} />} title="No reviews yet" text="Reviews from patients will show up here." /></div>
          ) : (
            s.recentReviews.map((r) => <ReviewItem key={r._id} r={r} />)
          )}
        </Card>
      </div>
    </div>
  );
}

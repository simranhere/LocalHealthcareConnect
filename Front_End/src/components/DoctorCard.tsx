import { Link } from "react-router-dom";
import { MapPin, Briefcase, IndianRupee, Languages } from "lucide-react";
import type { Doctor } from "../lib/types";
import { Avatar, Stars, VerifiedBadge } from "./ui";

export default function DoctorCard({ d }: { d: Doctor }) {
  return (
    <Link
      to={`/doctors/${d._id}`}
      className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_8px_24px_rgba(14,140,126,0.12)]"
    >
      <div className="flex items-start gap-3.5">
        <Avatar src={d.user.profile_pic} name={d.user.name} size={56} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold text-ink group-hover:text-brand-dark">{d.user.name}</h3>
          <p className="truncate text-sm text-muted">{d.specializations.join(", ") || "General"}</p>
          <div className="mt-1.5 flex items-center gap-1.5 text-sm">
            <Stars value={d.avgRating || 0} size={14} />
            <span className="font-semibold">{d.avgRating ? d.avgRating.toFixed(1) : "New"}</span>
            <span className="text-muted">({d.reviewCount || 0})</span>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 text-sm text-muted">
        {d.clinic && (
          <p className="flex items-center gap-2"><MapPin size={15} className="shrink-0 text-brand" /> <span className="truncate">{d.clinic.clinic_name}, {d.clinic.city?.city_name}</span></p>
        )}
        <p className="flex items-center gap-2"><Briefcase size={15} className="shrink-0 text-brand" /> {d.years_experience} yrs experience</p>
        {d.languages.length > 0 && <p className="flex items-center gap-2"><Languages size={15} className="shrink-0 text-brand" /> <span className="truncate">{d.languages.join(", ")}</span></p>}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="flex items-center text-sm font-bold text-ink"><IndianRupee size={14} />{d.consultation_fee} <span className="ml-1 font-normal text-muted">fee</span></span>
        <VerifiedBadge verified={d.verified} />
      </div>
    </Link>
  );
}

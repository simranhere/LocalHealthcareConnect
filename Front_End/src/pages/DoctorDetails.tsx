import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin, Phone, Mail, Briefcase, Languages, IndianRupee, ArrowLeft, Building2, MessageSquareText, IdCard } from "lucide-react";
import api, { errMsg, getUser } from "../lib/api";
import type { Doctor, Review, User } from "../lib/types";
import { Avatar, Badge, Card, Empty, Select, Spinner, Stars, VerifiedBadge, Alert } from "../components/ui";
import ReviewItem from "../components/ReviewItem";
import ReviewForm from "../components/ReviewForm";

type Colleague = { _id: string; user: User; specializations: string[]; verified: boolean };

import useToast from "../components/useToast";

export default function DoctorDetails() {
  const { id } = useParams();
  const me = getUser();
  const { toastNode, success, error: toastErr } = useToast();
  const [doc, setDoc] = useState<Doctor | null>(null);
  const [breakdown, setBreakdown] = useState<Record<string, number>>({});
  const [colleagues, setColleagues] = useState<Colleague[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDoctor = useCallback(() => {
    return api.get(`/doctor/details/${id}`).then((r) => {
      setDoc(r.data.doc);
      setBreakdown(r.data.ratingBreakdown);
      setColleagues(r.data.colleagues);
    });
  }, [id]);

  const loadReviews = useCallback(() => {
    return api.get(`/review/doctor/${id}`, { params: { sort } }).then((r) => setReviews(r.data.docs));
  }, [id, sort]);

  useEffect(() => {
    loadDoctor().catch((e) => setError(errMsg(e))).finally(() => setLoading(false));
  }, [loadDoctor]);

  useEffect(() => { loadReviews().catch(() => {}); }, [loadReviews]);

  if (loading) return <Spinner />;
  if (error || !doc) return <Alert type="error">{error || "Doctor not found"}</Alert>;

  const myReview = me ? reviews.find((r) => r.patient?.user?._id === me._id) : undefined;
  const total = doc.reviewCount || 0;
  const c = doc.clinic!;

  return (
    <div>
      {toastNode}
      <Link to="/doctors" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-brand"><ArrowLeft size={16} /> Back to search</Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT: profile + reviews */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="!p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <Avatar src={doc.user.profile_pic} name={doc.user.name} size={96} />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold">{doc.user.name}</h1>
                  <VerifiedBadge verified={doc.verified} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">{doc.specializations.map((s) => <Badge key={s} tone="blue">{s}</Badge>)}</div>
                <div className="mt-3 flex items-center gap-2">
                  <Stars value={doc.avgRating || 0} />
                  <span className="font-bold">{doc.avgRating ? doc.avgRating.toFixed(1) : "No ratings yet"}</span>
                  <span className="text-muted">· {total} review{total !== 1 ? "s" : ""}</span>
                </div>
                <div className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
                  <span className="flex items-center gap-2"><Briefcase size={16} className="text-brand" /> {doc.years_experience} years experience</span>
                  <span className="flex items-center gap-2"><IndianRupee size={16} className="text-brand" /> ₹{doc.consultation_fee} consultation fee</span>
                  {doc.languages.length > 0 && <span className="flex items-center gap-2"><Languages size={16} className="text-brand" /> {doc.languages.join(", ")}</span>}
                  {doc.license_no && <span className="flex items-center gap-2"><IdCard size={16} className="text-brand" /> Reg. no. {doc.license_no}</span>}
                </div>
              </div>
            </div>
            {doc.bio && (
              <div className="mt-6 border-t border-line pt-5">
                <h2 className="mb-2 font-bold">About</h2>
                <p className="whitespace-pre-line leading-relaxed text-[#2c3e52]">{doc.bio}</p>
              </div>
            )}
          </Card>

          {/* reviews */}
          <Card className="!p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Patient reviews</h2>
              <Select value={sort} onChange={(e) => setSort(e.target.value)} className="!w-auto !py-1.5 text-sm" aria-label="Sort reviews">
                <option value="newest">Newest</option>
                <option value="helpful">Most helpful</option>
                <option value="highest">Highest rating</option>
                <option value="lowest">Lowest rating</option>
              </Select>
            </div>

            {total > 0 && (
              <div className="mt-4 grid items-center gap-6 rounded-xl bg-paper p-4 sm:grid-cols-[auto_1fr]">
                <div className="text-center">
                  <div className="text-4xl font-extrabold">{doc.avgRating?.toFixed(1)}</div>
                  <Stars value={doc.avgRating || 0} size={14} />
                  <div className="text-xs text-muted">{total} ratings</div>
                </div>
                <div className="space-y-1">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <div key={n} className="flex items-center gap-2 text-xs">
                      <span className="w-6 text-right font-semibold">{n}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                        <div className="h-full rounded-full bg-[#f5a524]" style={{ width: `${total ? ((breakdown[n] || 0) / total) * 100 : 0}%` }} />
                      </div>
                      <span className="w-6 text-muted">{breakdown[n] || 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {me?.role === "Patient" && (
              <div className="mt-5 rounded-xl border border-line p-4">
                <h3 className="mb-3 font-bold">{myReview ? "Edit your review" : `Rate your visit with ${doc.user.name}`}</h3>
                <ReviewForm
                  key={myReview?._id || "new"}
                  doctorId={doc._id}
                  existing={myReview}
                  onSaved={(_r, m) => { success(m); loadReviews(); loadDoctor(); }}
                />
              </div>
            )}
            {!me && (
              <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-dark">
                <Link to="/login" className="font-bold underline">Log in</Link> as a patient to write a review.
              </p>
            )}

            <div className="mt-2">
              {reviews.length === 0 ? (
                <div className="mt-4"><Empty icon={<MessageSquareText size={28} />} title="No reviews yet" text="Be the first to share your experience." /></div>
              ) : (
                reviews.map((r) => (
                  <ReviewItem key={r._id} r={r} onError={toastErr} onDeleted={() => { success("Review deleted"); loadReviews(); loadDoctor(); }} />
                ))
              )}
            </div>
          </Card>
        </div>

        {/* RIGHT: clinic contact */}
        <div className="space-y-6">
          <Card className="!p-6 lg:sticky lg:top-24">
            <div className="mb-4 flex items-center gap-2 text-brand-dark"><Building2 size={18} /><span className="text-sm font-bold uppercase tracking-wider">Clinic & contact</span></div>
            <h2 className="text-lg font-extrabold">{c.clinic_name}</h2>
            {c.description && <p className="mt-1 text-sm text-muted">{c.description}</p>}
            <div className="mt-4 space-y-3 text-sm">
              <p className="flex gap-2.5"><MapPin size={17} className="mt-0.5 shrink-0 text-brand" /><span>{[c.address.street, c.address.city, c.address.state, c.address.pincode].filter(Boolean).join(", ")}</span></p>
              <a href={`tel:${c.contact_no}`} className="flex items-center gap-2.5 font-semibold text-ink hover:text-brand"><Phone size={17} className="text-brand" /> {c.contact_no}</a>
              {c.email.map((e) => (
                <a key={e} href={`mailto:${e}`} className="flex items-center gap-2.5 break-all hover:text-brand"><Mail size={17} className="shrink-0 text-brand" /> {e}</a>
              ))}
            </div>
            {c.services.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="mb-2 text-sm font-bold">Services</p>
                <div className="flex flex-wrap gap-1.5">{c.services.map((s) => <Badge key={s}>{s}</Badge>)}</div>
              </div>
            )}
            <a href={`tel:${c.contact_no}`} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark"><Phone size={16} /> Call clinic</a>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.clinic_name} ${c.address.street} ${c.address.city}`)}`}
              target="_blank" rel="noreferrer"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 font-semibold hover:border-brand hover:text-brand"
            >
              <MapPin size={16} /> Open in Maps
            </a>
          </Card>

          {colleagues.length > 0 && (
            <Card>
              <p className="mb-3 text-sm font-bold">Also at this clinic</p>
              <div className="space-y-3">
                {colleagues.map((d) => (
                  <Link key={d._id} to={`/doctors/${d._id}`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-paper">
                    <Avatar src={d.user.profile_pic} name={d.user.name} size={38} />
                    <div className="min-w-0"><p className="truncate text-sm font-bold">{d.user.name}</p><p className="truncate text-xs text-muted">{d.specializations.join(", ")}</p></div>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

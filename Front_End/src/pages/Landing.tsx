import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Search,
  MapPin,
  Stethoscope,
  ShieldCheck,
  Star,
  Phone,
  Building2,
  UserRound,
  Code2,
  HeartPulse,
} from "lucide-react";

import Navbar from "../components/Navbar";
import DoctorCard from "../components/DoctorCard";
import api from "../lib/api";
import type { City, Doctor } from "../lib/types";

const developers = [
  {
    name: "Prabhsimran Singh",
    role: "Founder & Lead Developer",
    image: "/prabhsimran.jpg",
  },
  {
    name: "Kushad Pathania",
    role: "Database Architect",
    image: "/kushad.jpg",
  },
  {
    name: "Shreya Sarin",
    role: "Schema Design & Query Specialist",
    image: "/shreya.jpg",
  },
];

export default function Landing() {
  const navigate = useNavigate();

  const [cities, setCities] = useState<City[]>([]);
  const [specs, setSpecs] = useState<string[]>([]);
  const [top, setTop] = useState<Doctor[]>([]);
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");

  useEffect(() => {
    api.get("/doctor/filters")
      .then((r) => {
        setCities(r.data.cities);
        setSpecs(r.data.specializations);
      })
      .catch(() => {});

    api.get("/doctor/search", {
      params: { sort: "rating", limit: 3, verified: "true" },
    })
      .then((r) => setTop(r.data.docs))
      .catch(() => {});
  }, []);

  const search = (e: FormEvent) => {
    e.preventDefault();

    const p = new URLSearchParams();

    if (q) p.set("q", q);
    if (city) p.set("city", city);

    navigate("/doctors?" + p.toString());
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-soft to-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#cdebe6] blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:pt-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-dark shadow-sm">
              <ShieldCheck size={14} />
              Connecting you to trusted local care
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-6xl">
              Find the right doctor{" "}
              <span className="text-brand">near you.</span>
            </h1>

            <p className="mt-5 max-w-xl text-lg text-muted">
              Search verified local doctors by city and specialty, see clinic
              contact details, and read honest reviews from patients in your
              community.
            </p>
          </motion.div>

          <motion.form
            onSubmit={search}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-8 flex max-w-3xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-[0_12px_40px_rgba(15,42,68,0.12)] sm:flex-row"
          >
            <label className="flex flex-1 items-center gap-2 rounded-xl px-3">
              <Search size={18} className="text-muted" />

              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Doctor, specialty or clinic"
                list="spec-list"
                className="w-full py-3 outline-none"
              />

              <datalist id="spec-list">
                {specs.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </label>

            <label className="flex items-center gap-2 rounded-xl px-3 sm:border-l sm:border-line">
              <MapPin size={18} className="text-muted" />

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-transparent py-3 outline-none sm:w-44"
              >
                <option value="">All cities</option>

                {cities.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.city_name}
                  </option>
                ))}
              </select>
            </label>

            <button className="cursor-pointer rounded-xl bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark">
              Search
            </button>
          </motion.form>

          {specs.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {specs.slice(0, 7).map((s) => (
                <Link
                  key={s}
                  to={`/doctors?specialization=${encodeURIComponent(s)}`}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-muted hover:border-brand hover:text-brand"
                >
                  {s}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* MEET THE DEVELOPERS */}
      <section className="relative overflow-hidden border-b border-line bg-white py-16 sm:py-20">

        {/* Decorative background */}
        <div className="pointer-events-none absolute -left-32 top-10 h-64 w-64 rounded-full bg-brand-soft opacity-60 blur-3xl" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-64 w-64 rounded-full bg-[#e0f4f0] opacity-60 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4">

          {/* Section Heading */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-4 py-1.5 text-xs font-bold uppercase tracking-[0.15em] text-brand-dark">
              <Code2 size={14} />
              Behind the Platform
            </span>

            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Meet the <span className="text-brand">Developers.</span>
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted sm:text-base">
              The team behind Local Healthcare Connect, bringing technology
              and healthcare together to make finding trusted medical care easier.
            </p>
          </motion.div>

          {/* Developer Cards */}
          <div className="mx-auto mt-10 grid max-w-4xl gap-5 sm:grid-cols-3">

            {developers.map((developer, index) => (
              <motion.div
                key={developer.name}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: index * 0.12 }}
                className="group relative overflow-hidden rounded-2xl border border-line bg-white p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-brand/40 hover:shadow-[0_15px_35px_rgba(15,42,68,0.10)]"
              >

                {/* Profile Photo */}
                <div className="relative mx-auto h-36 w-36">

                  <img
                    src={developer.image}
                    alt={developer.name}
                    className="h-36 w-36 rounded-full border-4 border-brand-soft bg-paper object-cover shadow-md transition-all duration-300 group-hover:border-brand/30 group-hover:scale-105"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                      fallback.style.display = "flex";
                    }}
                  />

                  {/* Fallback if photo is missing */}
                  <div className="hidden h-36 w-36 items-center justify-center rounded-full border-4 border-brand-soft bg-brand-soft text-brand">
                    <UserRound size={42} />
                  </div>

                  {/* Healthcare Badge */}
                  <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-brand text-white shadow-sm">
                    <HeartPulse size={15} />
                  </span>
                </div>

                {/* Name */}
                <h3 className="mt-5 text-base font-bold tracking-tight text-ink">
                  {developer.name}
                </h3>

                {/* Role */}
                <p className="mt-1 min-h-[2.5rem] text-sm font-medium text-brand">
                  {developer.role}
                </p>

                <div className="mx-auto mt-4 h-1 w-10 rounded-full bg-brand/30 transition-all duration-300 group-hover:w-16 group-hover:bg-brand" />

              </motion.div>
            ))}

          </div>

          {/* Bottom Tagline */}
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mt-9 text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted"
          >
            Built with innovation. Designed for better healthcare.
          </motion.p>

        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">
          One place for local healthcare
        </h2>

        <p className="mx-auto mt-2 max-w-xl text-center text-muted">
          Built for three kinds of users, each with their own dashboard.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: <UserRound />,
              title: "Patients",
              text: "Search doctors by city, specialty and language, view clinic contact details, keep a medical profile and write reviews.",
            },
            {
              icon: <Stethoscope />,
              title: "Doctors",
              text: "Manage a professional profile with license, specializations, languages, fee and the clinic you work at.",
            },
            {
              icon: <ShieldCheck />,
              title: "Admins",
              text: "Verify doctors, manage users, clinics and cities, and moderate reviews to keep information trustworthy.",
            },
          ].map((c) => (
            <div
              key={c.title}
              className="rounded-2xl border border-line p-6"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
                {c.icon}
              </span>

              <h3 className="mt-4 text-lg font-bold">{c.title}</h3>

              <p className="mt-1.5 text-muted">{c.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TOP DOCTORS */}
      {top.length > 0 && (
        <section className="bg-paper py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-3xl font-extrabold tracking-tight">
                  Top rated near you
                </h2>

                <p className="mt-1 text-muted">
                  Verified doctors with the best patient feedback.
                </p>
              </div>

              <Link
                to="/doctors"
                className="font-semibold text-brand hover:underline"
              >
                View all doctors →
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {top.map((d) => (
                <DoctorCard key={d._id} d={d} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FEATURES STRIP */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: <ShieldCheck size={20} />,
            t: "Verified doctors",
            s: "Licenses checked by our admin team",
          },
          {
            icon: <Building2 size={20} />,
            t: "Clinic details",
            s: "Address, phone, email and services",
          },
          {
            icon: <Star size={20} />,
            t: "Real reviews",
            s: "Ratings and photos from patients",
          },
          {
            icon: <Phone size={20} />,
            t: "Contact directly",
            s: "No middle-man, call the clinic",
          },
        ].map((f) => (
          <div key={f.t} className="flex gap-3">
            <span className="text-brand">{f.icon}</span>

            <div>
              <p className="font-bold">{f.t}</p>
              <p className="text-sm text-muted">{f.s}</p>
            </div>
          </div>
        ))}
      </section>

      {/* DOCTOR CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink px-8 py-10 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-extrabold">
              Are you a doctor?
            </h2>

            <p className="mt-1 text-[#b9c6d4]">
              Create your profile so patients in your city can find you.
            </p>
          </div>

          <Link
            to="/signup?role=Doctor"
            className="rounded-xl bg-brand px-5 py-3 font-semibold hover:bg-brand-dark"
          >
            Join as a doctor
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        Better Access &nbsp;|&nbsp; Local Care &nbsp;|&nbsp; Healthier Communities
      </footer>
    </div>
  );
}
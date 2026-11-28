# Local Healthcare Connect Platform

*Connecting You to Trusted Local Care.*

This is a full-stack MERN web app (MongoDB, Express, React, Node.js) built from the **Local Healthcare Connect ER diagram**. Patients can search for local doctors, see clinic contact details and read or write reviews. Doctors manage their professional profile and the clinic they work at. Admins manage all users and data.

> As the ER diagram says, the app has **no appointment, booking or payment** features.

---

## 1. Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 19 + TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Framer Motion, Lucide icons |
| Backend  | Node.js, Express (MVC: models / controllers / routers), JWT auth, bcrypt password hashing |
| Database | MongoDB with Mongoose (7 collections, one per entity) |
| Uploads  | Cloudinary if its keys are set, otherwise saved in the local `Back_End/uploads` folder |

## 2. Features by role

**Patient**
- Sign up and log in. Edit personal details (name, phone, gender, date of birth, address, profile photo). Age is calculated automatically.
- Medical profile: blood group, medical history, allergies, emergency contacts and insurance details.
- Find doctors by name, city, specialization or language, with a verified-only filter. Sort by rating, experience or fee. Results are paginated.
- Doctor page: bio, experience, fee, languages, license number, clinic address, phone, emails, services, a Google Maps link and a rating breakdown.
- Write one review per doctor (1–5 stars, comment, up to 3 photos). Reviews can be edited or deleted, and other users' reviews can be marked as *helpful*.
- Dashboard with a health card, stats and top doctors in the patient's city.

**Doctor**
- Professional profile: license number, years of experience, bio, specializations, languages and consultation fee.
- Choose the clinic they work at (WORKS_AT), or add a new clinic if it isn't listed.
- Dashboard showing average rating, rating breakdown, recent reviews, helpful votes, verification status and a profile-completion warning.
- Changing the license number resets verification, so the admin has to verify the doctor again.

**Admin**
- Overview: counts, verification progress, average rating and clinics per city.
- Users: search and filter by role, activate or deactivate accounts, and delete users (their sub-profile and reviews are deleted too).
- Doctor verification: verify or revoke doctors. Verification needs a license number and a clinic.
- Full create/edit/delete for **Clinics** and **Cities**. A city can't be deleted while clinics are in it, and a clinic can't be deleted while doctors work there.
- Review moderation, with a filter for low ratings.

## 3. Folder structure

```
LocalHealthcareConnect/
├── Back_End/
│   ├── servermvc.js          # Express app entry
│   ├── config/               # DB connection, Cloudinary
│   ├── middleware/auth.js    # JWT verify + role guard
│   ├── models/               # one Mongoose model per ER entity
│   ├── controllers/          # business logic
│   ├── routers/              # REST routes
│   ├── utils/                # file upload, email
│   ├── seed/seed.js          # demo data
│   └── .env.example
├── Front_End/
│   ├── src/
│   │   ├── App.tsx           # routes
│   │   ├── lib/              # api client, types
│   │   ├── components/       # UI kit, Navbar, forms, cards
│   │   └── pages/            # Landing, Login, Signup, FindDoctors, DoctorDetails,
│   │                         # patient/*, doctor/*, admin/*
│   └── .env.example
└── docs/
    ├── ER_to_Schema_Mapping.md
    └── relational_schema.sql
```

## 4. How to run

You need **Node.js 18 or newer** and a **MongoDB** database: either a local MongoDB server or a free MongoDB Atlas cluster.

### Backend
```bash
cd Back_End
npm install
cp .env.example .env        # then edit MONGODB_URL and SEC_KEY
npm run seed                # loads demo data (clears the healthcare collections first)
npm start                   # → http://localhost:5000
```

### Frontend
```bash
cd Front_End
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm run dev                 # → http://localhost:5173
```

> ⚠️ `npm run seed` **deletes** the `users`, `reviews` and other collections in the database named in `MONGODB_URL`. Use a new database name, e.g. `.../local_healthcare_connect`, rather than the database of an older project.

### Demo logins (after seeding)

| Role    | Email | Password |
|---------|-------|----------|
| Admin   | admin@healthconnect.com | Admin@123 |
| Doctor  | dr.anjali@healthconnect.com (others: dr.rohit, dr.harpreet, dr.neha …) | Doctor@123 |
| Patient | patient1@healthconnect.com … patient5@healthconnect.com | Patient@123 |

The seed creates 6 cities, 7 clinics, 12 doctors (2 of them pending verification), 5 patients and about 30 reviews.

## 5. REST API

All protected routes need the header `Authorization: Bearer <token>`.

| Method | Route | Access | Purpose |
|--------|-------|--------|---------|
| POST | /user/signup | public | Register as Patient or Doctor |
| POST | /user/login | public | Log in, returns a JWT |
| GET | /user/me | any user | Current user + sub-profile |
| PUT | /user/account | any user | Update common USER fields + photo |
| PUT | /user/change-password | any user | Change password |
| GET / PUT | /patient/profile | Patient | Medical profile |
| GET | /patient/stats | Patient | Dashboard numbers |
| GET | /doctor/search | public | Search with filters, sorting and pages (aggregation with $lookup joins) |
| GET | /doctor/filters | public | Specializations, languages, cities |
| GET | /doctor/details/:id | public | Doctor + clinic + city + rating stats |
| GET / PUT | /doctor/profile | Doctor | Professional profile, WORKS_AT clinic |
| GET | /doctor/stats | Doctor | Dashboard numbers + recent reviews |
| GET | /clinic, /clinic/:id | public | List or view clinics |
| POST / PUT | /clinic, /clinic/:id | Admin, Doctor | Add or edit a clinic |
| DELETE | /clinic/:id | Admin | Delete a clinic |
| GET | /city | public | List cities |
| POST / PUT / DELETE | /city, /city/:id | Admin | Manage cities |
| GET | /review/doctor/:doctorId | public | Reviews for a doctor |
| GET | /review/mine | Patient | My reviews |
| POST | /review | Patient | Create or update a review (multipart, up to 3 images) |
| POST | /review/:id/helpful | any user | Toggle a helpful vote |
| DELETE | /review/:id | owner Patient, Admin | Delete a review |
| GET | /admin/stats, /admin/users, /admin/doctors, /admin/reviews | Admin | Admin panel data |
| PATCH | /admin/users/:id/status | Admin | Activate or deactivate a user |
| DELETE | /admin/users/:id | Admin | Delete a user (cascades) |
| PATCH | /admin/doctors/:id/verify | Admin | Verify or revoke a doctor |

## 6. How the ER diagram maps to the database

See [`docs/ER_to_Schema_Mapping.md`](docs/ER_to_Schema_Mapping.md) for the details. In short:

- **USER ISA PATIENT / DOCTOR / ADMIN.** One `users` collection holds the common attributes plus a `role` field. Each subtype has its own collection that links to its user with a unique `user` reference (1:1).
- **Composite attributes** (`address`, `date_of_birth`) are stored as an embedded object or a Date. **Multivalued attributes** (`specializations`, `languages`, `allergies`, `services`, `email`, `images` …) are stored as arrays.
- **Derived attributes** are calculated, not stored: `age` comes from date_of_birth, `helpful_count` from helpful_by, and the average rating from reviews.
- **WORKS_AT** (Doctor M : 1 Clinic) is the `doctor.clinic` reference. **LOCATED_IN** (Clinic M : 1 City) is the required `clinic.city` reference.
- **REVIEW** is a weak entity. It is identified by the patient who wrote it and has a unique index on (patient, doctor). It is deleted together with its owner.

[`docs/relational_schema.sql`](docs/relational_schema.sql) gives the same design as MySQL tables for comparison.
# LocalHealthcareConnect

# ER Diagram → Database Mapping

This file shows how each part of the *Local Healthcare Connect* ER diagram is built in MongoDB (Mongoose models in `Back_End/models/`).

## Entities

| ER entity | Type | Collection / model file | Primary key |
|-----------|------|--------------------------|-------------|
| USER | Strong entity, super-type | `users` – `model_user.js` | user_id → `_id` |
| PATIENT | Sub-type of USER | `patients` – `model_patient.js` | patient_id → `_id` |
| DOCTOR | Sub-type of USER | `doctors` – `model_doctor.js` | doctor_id → `_id` |
| ADMIN | Sub-type of USER | `admins` – `model_admin.js` | admin_id → `_id` |
| CLINIC | Strong entity | `clinics` – `model_clinic.js` | clinic_id → `_id` |
| CITY | Strong entity | `cities` – `model_city.js` | city_id → `_id` |
| REVIEW | **Weak entity** | `reviews` – `model_review.js` | partial key review_id + owner patient |

## Attributes

| Entity | Attribute | Kind in ER | How it is stored |
|--------|-----------|-----------|------------------|
| USER | name, email (unique), password, phone, gender, profile_pic | simple | String fields. The password is stored as a bcrypt hash. |
| USER | date_of_birth (day, month, year) | composite | a single `Date` |
| USER | address (street, city, state, pincode) | composite | embedded sub-document |
| USER | age | **derived** | Mongoose virtual calculated from date_of_birth, not stored |
| PATIENT | blood_group, insurance_details | simple | String (blood_group is an enum) |
| PATIENT | medical_history, allergies | **multivalued** | `[String]` |
| PATIENT | emergency_contact | **multivalued** | array of `{name, relation, phone}` |
| DOCTOR | license_no, years_experience, bio | simple | license_no has a unique index when it is filled in |
| DOCTOR | specializations, languages | **multivalued** | `[String]` |
| DOCTOR | consultation_fee | derived (dashed) | stored Number, entered by the doctor |
| DOCTOR | verified | derived (dashed) | Boolean that only the admin can set |
| ADMIN | role, permissions | simple / list | String, `[String]` enum |
| CLINIC | clinic_name, contact_no, description | simple | String |
| CLINIC | address | composite | embedded `{street, city, state, pincode}` (city and state are copied from CITY) |
| CLINIC | email, services | **multivalued** | `[String]` |
| CITY | city_name, state | simple | unique index on (city_name, state) |
| REVIEW | rating, comment, created_at | simple | rating 1–5, `created_at` timestamp |
| REVIEW | images | **multivalued** | `[String]` of image URLs (max 3) |
| REVIEW | helpful_count | **derived** | virtual = number of entries in `helpful_by` |

## Specialization (ISA)

`USER ISA {PATIENT, DOCTOR, ADMIN}` is **disjoint and total**: every user has exactly one `role`.

- The common attributes live in `users`.
- Each sub-type collection has `user: ObjectId → users` with a **unique** constraint, so each user has at most one row per sub-type (1:1).
- On sign-up the API creates the `users` document and the matching sub-type document. If the second insert fails, the first is rolled back.

## Relationships

| Relationship | Cardinality | Participation | How it is built |
|--------------|-------------|---------------|-----------------|
| WORKS_AT (DOCTOR – CLINIC) | M : 1 | Doctor total (double line) | `doctors.clinic → clinics._id`. A doctor must choose a clinic before they appear in search, and the API rejects an empty clinic. |
| LOCATED_IN (CLINIC – CITY) | M : 1 | Clinic total (double line) | `clinics.city → cities._id`, **required** |
| Patient writes REVIEW (identifying) | 1 : M | Review total | `reviews.patient → patients._id`, required. Deleting a patient also deletes their reviews. |
| FOR (REVIEW – DOCTOR) | M : 1 | Review total | `reviews.doctor → doctors._id`, required. A unique index on (patient, doctor) allows one review per patient per doctor. |

## Integrity rules enforced in the API

- A city can't be deleted while clinics are located in it.
- A clinic can't be deleted while doctors work at it.
- A doctor can only be verified once they have a license number and a clinic.
- Changing the license number sets `verified = false` again.
- Deleting a user also deletes their sub-type row, their reviews, and their helpful votes.
- Users can't mark their own review as helpful, and admins can't deactivate or delete themselves.

## Example join (doctor search)

`GET /doctor/search` runs one aggregation pipeline that works like this SQL query:

```sql
SELECT d.*, u.name, c.clinic_name, ci.city_name,
       ROUND(AVG(r.rating),1) AS avgRating, COUNT(r.review_id) AS reviewCount
FROM doctor d
JOIN user   u  ON u.user_id   = d.user_id  AND u.status = 1
JOIN clinic c  ON c.clinic_id = d.clinic_id
JOIN city   ci ON ci.city_id  = c.city_id
LEFT JOIN review r ON r.doctor_id = d.doctor_id
WHERE ci.city_id = ? AND ? MEMBER OF (d.specializations)
GROUP BY d.doctor_id
ORDER BY avgRating DESC
LIMIT 9 OFFSET ?;
```

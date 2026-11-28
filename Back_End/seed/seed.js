// Fills the database with demo data.   Run:  npm run seed
// WARNING: clears all existing users, doctors, patients, clinics, cities and reviews.
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/model_user");
const Patient = require("../models/model_patient");
const Doctor = require("../models/model_doctor");
const Admin = require("../models/model_admin");
const City = require("../models/model_city");
const Clinic = require("../models/model_clinic");
const Review = require("../models/model_review");

const cities = [
  ["Patiala", "Punjab"], ["Chandigarh", "Chandigarh"], ["Ludhiana", "Punjab"],
  ["Amritsar", "Punjab"], ["Mohali", "Punjab"], ["Shimla", "Himachal Pradesh"],
];

const clinics = [
  { clinic_name: "CityCare Multispeciality Clinic", city: "Patiala", street: "22 Leela Bhawan Market", pincode: "147001", contact_no: "1752211001", email: ["info@citycare.in"], services: ["General Medicine", "Pediatrics", "Diagnostics", "Vaccination"], description: "Family clinic with an in-house diagnostic lab, open 7 days a week." },
  { clinic_name: "Sanjeevani Heart & Diabetes Centre", city: "Patiala", street: "Model Town, Near Bus Stand", pincode: "147001", contact_no: "1752233445", email: ["care@sanjeevani.in", "appointments@sanjeevani.in"], services: ["Cardiology", "Diabetes Care", "ECG", "Echo"], description: "Specialist centre for heart disease and diabetes management." },
  { clinic_name: "Tricity Skin & Smile Clinic", city: "Chandigarh", street: "SCO 45, Sector 17-C", pincode: "160017", contact_no: "1722704455", email: ["hello@skinsmile.in"], services: ["Dermatology", "Dental Care", "Cosmetology"], description: "Combined dermatology and dental practice in the heart of Sector 17." },
  { clinic_name: "Healing Hands Ortho Clinic", city: "Mohali", street: "Phase 7, Industrial Area", pincode: "160062", contact_no: "1724012233", email: ["ortho@healinghands.in"], services: ["Orthopedics", "Physiotherapy", "Sports Injury"], description: "Bone, joint and sports-injury clinic with a physiotherapy wing." },
  { clinic_name: "Guru Nanak Child & Mother Care", city: "Ludhiana", street: "Ferozepur Road", pincode: "141001", contact_no: "1612455667", email: ["contact@gncare.in"], services: ["Gynecology", "Pediatrics", "Maternity"], description: "Maternity and child care with 24x7 emergency support." },
  { clinic_name: "Golden City ENT & Eye Centre", city: "Amritsar", street: "Lawrence Road", pincode: "143001", contact_no: "1832566778", email: ["info@goldencityent.in"], services: ["ENT", "Ophthalmology", "Hearing Test"], description: "Ear, nose, throat and eye care under one roof." },
  { clinic_name: "Hill View Wellness Clinic", city: "Shimla", street: "The Mall Road", pincode: "171001", contact_no: "1772801234", email: ["wellness@hillview.in"], services: ["General Medicine", "Psychiatry", "Nutrition"], description: "Calm clinic for general health and mental wellbeing." },
];

const doctors = [
  { name: "Dr. Anjali Sharma", gender: "Female", clinic: 0, spec: ["General Physician", "Family Medicine"], lang: ["Hindi", "English", "Punjabi"], exp: 12, fee: 400, lic: "PMC-20451", verified: true, bio: "MBBS, MD (Medicine). Treats fevers, infections, BP and lifestyle diseases with a patient-first approach." },
  { name: "Dr. Rohit Bansal", gender: "Male", clinic: 0, spec: ["Pediatrician"], lang: ["Hindi", "English"], exp: 8, fee: 500, lic: "PMC-31877", verified: true, bio: "MD Pediatrics. Newborn care, vaccination schedules and childhood nutrition." },
  { name: "Dr. Harpreet Kaur", gender: "Female", clinic: 1, spec: ["Cardiologist"], lang: ["Punjabi", "Hindi", "English"], exp: 18, fee: 800, lic: "PMC-11209", verified: true, bio: "DM Cardiology (PGI). Preventive cardiology, hypertension and heart-failure clinics." },
  { name: "Dr. Vikram Malhotra", gender: "Male", clinic: 1, spec: ["Endocrinologist", "Diabetologist"], lang: ["Hindi", "English"], exp: 10, fee: 700, lic: "PMC-27660", verified: false, bio: "Thyroid, diabetes and hormone disorders. Believes in diet-first management." },
  { name: "Dr. Neha Gupta", gender: "Female", clinic: 2, spec: ["Dermatologist"], lang: ["Hindi", "English"], exp: 7, fee: 600, lic: "CMC-40912", verified: true, bio: "MD Dermatology. Acne, eczema, hair fall and minor skin procedures." },
  { name: "Dr. Arjun Mehta", gender: "Male", clinic: 2, spec: ["Dentist"], lang: ["Hindi", "English", "Punjabi"], exp: 6, fee: 300, lic: "DCI-55120", verified: true, bio: "BDS, MDS. Root canals, braces and painless extractions." },
  { name: "Dr. Simran Gill", gender: "Female", clinic: 3, spec: ["Orthopedic Surgeon", "Sports Medicine"], lang: ["Punjabi", "English"], exp: 14, fee: 750, lic: "PMC-16634", verified: true, bio: "MS Ortho. Knee and shoulder injuries, arthritis and sports rehab." },
  { name: "Dr. Karan Sethi", gender: "Male", clinic: 4, spec: ["Gynecologist"], lang: ["Hindi", "Punjabi"], exp: 20, fee: 650, lic: "PMC-09981", verified: true, bio: "MD (OBG). High-risk pregnancy and women's health." },
  { name: "Dr. Priya Verma", gender: "Female", clinic: 4, spec: ["Pediatrician"], lang: ["Hindi", "English"], exp: 5, fee: 450, lic: "", verified: false, bio: "Child health and development; new on the platform." },
  { name: "Dr. Manpreet Singh", gender: "Male", clinic: 5, spec: ["ENT Specialist"], lang: ["Punjabi", "Hindi"], exp: 11, fee: 500, lic: "PMC-22340", verified: true, bio: "MS ENT. Sinus, tonsils, hearing loss and vertigo." },
  { name: "Dr. Aditi Rao", gender: "Female", clinic: 5, spec: ["Ophthalmologist"], lang: ["English", "Hindi"], exp: 9, fee: 550, lic: "PMC-30016", verified: true, bio: "MS Ophthalmology. Cataract, glaucoma and LASIK consultations." },
  { name: "Dr. Sameer Thakur", gender: "Male", clinic: 6, spec: ["Psychiatrist"], lang: ["Hindi", "English", "Pahari"], exp: 13, fee: 900, lic: "HPMC-7781", verified: true, bio: "MD Psychiatry. Anxiety, depression, sleep and stress management." },
];

const patients = [
  { name: "Aman Kapoor", gender: "Male", dob: "1998-04-12", city: "Patiala", blood: "B+", hist: ["Asthma (childhood)"], allergies: ["Penicillin"], ins: "Star Health – Family Floater" },
  { name: "Riya Sood", gender: "Female", dob: "2001-09-03", city: "Chandigarh", blood: "O+", hist: [], allergies: ["Dust"], ins: "" },
  { name: "Gurleen Dhillon", gender: "Female", dob: "1985-01-22", city: "Ludhiana", blood: "A+", hist: ["Hypothyroidism"], allergies: [], ins: "HDFC Ergo Optima" },
  { name: "Mohit Jain", gender: "Male", dob: "1976-11-30", city: "Patiala", blood: "AB+", hist: ["Type 2 Diabetes", "Hypertension"], allergies: ["Sulfa drugs"], ins: "CGHS" },
  { name: "Sneha Arora", gender: "Female", dob: "1994-06-18", city: "Mohali", blood: "B-", hist: [], allergies: [], ins: "" },
];

const comments = {
  5: ["Very patient and explained everything clearly. Highly recommended!", "Excellent doctor, the clinic was clean and the staff were polite.", "Diagnosed the problem quickly and the treatment worked within days."],
  4: ["Good consultation, though the waiting time was around 30 minutes.", "Knowledgeable and friendly. Clinic could have better parking."],
  3: ["Average experience. The doctor was fine but seemed in a hurry."],
  2: ["Had to wait over an hour and the consultation felt rushed."],
};

async function run() {
  const url = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/local_healthcare_connect";
  await mongoose.connect(url);
  console.log("Connected. Clearing old data…");
  await Promise.all([User, Patient, Doctor, Admin, City, Clinic, Review].map((M) => M.deleteMany({})));
  await Promise.all([User, Patient, Doctor, Admin, City, Clinic, Review].map((M) => M.syncIndexes()));

  const hash = (p) => bcrypt.hash(p, 10);

  // ADMIN
  const adminUser = await User.create({
    name: "Platform Admin", email: "admin@healthconnect.com", password: await hash("Admin@123"),
    phone: "9876500000", role: "Admin", gender: "Other",
    address: { street: "TIET Campus", city: "Patiala", state: "Punjab", pincode: "147004" },
  });
  await Admin.create({ user: adminUser._id, role: "Super Admin" });

  // CITY
  const cityDocs = {};
  for (const [city_name, state] of cities) cityDocs[city_name] = await City.create({ city_name, state });

  // CLINIC  (LOCATED_IN CITY)
  const clinicDocs = [];
  for (const c of clinics) {
    const city = cityDocs[c.city];
    clinicDocs.push(
      await Clinic.create({
        clinic_name: c.clinic_name, contact_no: c.contact_no, email: c.email, services: c.services,
        description: c.description, city: city._id, created_by: adminUser._id,
        address: { street: c.street, pincode: c.pincode, city: city.city_name, state: city.state },
      })
    );
  }

  // DOCTOR  (USER ISA DOCTOR, WORKS_AT CLINIC)
  const docPwd = await hash("Doctor@123");
  const doctorDocs = [];
  for (let i = 0; i < doctors.length; i++) {
    const d = doctors[i];
    const clinic = clinicDocs[d.clinic];
    const email = "dr." + d.name.replace("Dr. ", "").split(" ")[0].toLowerCase() + "@healthconnect.com";
    const u = await User.create({
      name: d.name, email, password: docPwd, phone: "98765" + String(10001 + i).slice(-5), role: "Doctor",
      gender: d.gender, date_of_birth: new Date(1990 - d.exp, i % 12, 10 + i),
      address: { city: clinic.address.city, state: clinic.address.state },
    });
    doctorDocs.push(
      await Doctor.create({
        user: u._id, license_no: d.lic, years_experience: d.exp, bio: d.bio, specializations: d.spec,
        languages: d.lang, consultation_fee: d.fee, verified: d.verified, clinic: clinic._id,
      })
    );
  }

  // PATIENT  (USER ISA PATIENT)
  const patPwd = await hash("Patient@123");
  const patientDocs = [];
  for (let i = 0; i < patients.length; i++) {
    const p = patients[i];
    const city = cityDocs[p.city];
    const u = await User.create({
      name: p.name, email: `patient${i + 1}@healthconnect.com`, password: patPwd,
      phone: "91234" + String(50001 + i).slice(-5), role: "Patient", gender: p.gender,
      date_of_birth: new Date(p.dob),
      address: { street: `House ${10 + i}, Main Road`, city: city.city_name, state: city.state, pincode: "1470" + (10 + i) },
    });
    patientDocs.push(
      await Patient.create({
        user: u._id, blood_group: p.blood, medical_history: p.hist, allergies: p.allergies, insurance_details: p.ins,
        emergency_contacts: [{ name: "Family Contact", relation: i % 2 ? "Mother" : "Father", phone: "98140" + String(20001 + i).slice(-5) }],
      })
    );
  }

  // REVIEW  (weak entity: PATIENT writes REVIEW FOR DOCTOR)
  const ratingsPattern = [5, 4, 5, 3, 5, 4, 2, 5, 4, 5];
  let k = 0;
  for (let di = 0; di < doctorDocs.length; di++) {
    const howMany = 1 + (di % 4); // 1..4 reviews
    for (let j = 0; j < howMany && j < patientDocs.length; j++) {
      const pi = (di + j) % patientDocs.length;
      const rating = ratingsPattern[k++ % ratingsPattern.length];
      const list = comments[rating];
      const helpful = patientDocs.filter((_, x) => x !== pi).slice(0, (di + j) % 3).map((p) => p.user);
      await Review.create({
        patient: patientDocs[pi]._id, doctor: doctorDocs[di]._id, rating,
        comment: list[(di + j) % list.length], helpful_by: helpful,
        created_at: new Date(Date.now() - (k * 3 + j) * 86400000),
      });
    }
  }

  console.log("\nSeed complete ✔");
  console.log(`  ${cities.length} cities, ${clinics.length} clinics, ${doctors.length} doctors, ${patients.length} patients, ${await Review.countDocuments()} reviews\n`);
  console.log("  Admin   : admin@healthconnect.com   / Admin@123");
  console.log("  Doctor  : dr.anjali@healthconnect.com / Doctor@123   (all doctors: dr.<firstname>@healthconnect.com)");
  console.log("  Patient : patient1@healthconnect.com  / Patient@123  (patient1 … patient5)\n");
  await mongoose.disconnect();
}

run().catch(async (e) => {
  console.error("Seed failed:", e.message);
  await mongoose.disconnect();
  process.exit(1);
});

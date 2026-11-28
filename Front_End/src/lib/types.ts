// Types mirror the entities in the ER diagram

export type Role = "Patient" | "Doctor" | "Admin";

export interface Address {
  street?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  gender?: string;
  date_of_birth?: string | null;
  age?: number | null;
  address?: Address;
  profile_pic?: string;
  role: Role;
  status: boolean;
  createdAt?: string;
}

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export interface Patient {
  _id: string;
  user: string | User;
  blood_group: string;
  medical_history: string[];
  allergies: string[];
  emergency_contacts: EmergencyContact[];
  insurance_details: string;
}

export interface City {
  _id: string;
  city_name: string;
  state: string;
  clinicCount?: number;
}

export interface Clinic {
  _id: string;
  clinic_name: string;
  address: Address;
  contact_no: string;
  email: string[];
  description: string;
  services: string[];
  city: City;
  created_by?: string | null;
  doctorCount?: number;
}

export interface Doctor {
  _id: string;
  user: User;
  license_no: string;
  years_experience: number;
  bio: string;
  specializations: string[];
  languages: string[];
  consultation_fee: number;
  verified: boolean;
  clinic: Clinic | null;
  avgRating?: number;
  reviewCount?: number;
  createdAt?: string;
}

export interface Review {
  _id: string;
  patient: { _id: string; user: { _id: string; name: string; profile_pic?: string; email?: string } } | null;
  doctor: string | Doctor;
  rating: number;
  comment: string;
  images: string[];
  helpful_by: string[];
  helpful_count: number;
  created_at: string;
}

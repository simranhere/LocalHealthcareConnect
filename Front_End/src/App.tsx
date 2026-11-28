import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Layout, ProtectedRoute } from "./components/Layout";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import FindDoctors from "./pages/FindDoctors";
import DoctorDetails from "./pages/DoctorDetails";

import PatientDashboard from "./pages/patient/PatientDashboard";
import PatientProfile from "./pages/patient/PatientProfile";
import MyReviews from "./pages/patient/MyReviews";

import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import DoctorProfile from "./pages/doctor/DoctorProfile";

import AdminDashboard from "./pages/admin/AdminDashboard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* public */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/doctors" element={<Layout><FindDoctors /></Layout>} />
        <Route path="/doctors/:id" element={<Layout><DoctorDetails /></Layout>} />

        {/* PATIENT */}
        <Route path="/patient/dashboard" element={<ProtectedRoute role="Patient"><Layout><PatientDashboard /></Layout></ProtectedRoute>} />
        <Route path="/patient/profile" element={<ProtectedRoute role="Patient"><Layout><PatientProfile /></Layout></ProtectedRoute>} />
        <Route path="/patient/reviews" element={<ProtectedRoute role="Patient"><Layout><MyReviews /></Layout></ProtectedRoute>} />

        {/* DOCTOR */}
        <Route path="/doctor/dashboard" element={<ProtectedRoute role="Doctor"><Layout><DoctorDashboard /></Layout></ProtectedRoute>} />
        <Route path="/doctor/profile" element={<ProtectedRoute role="Doctor"><Layout><DoctorProfile /></Layout></ProtectedRoute>} />

        {/* ADMIN */}
        <Route path="/admin" element={<ProtectedRoute role="Admin"><Layout><AdminDashboard /></Layout></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

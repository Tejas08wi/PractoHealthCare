import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import PublicRoute from './components/PublicRoute';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import DoctorProfile from './pages/DoctorProfile';
import BookAppointment from './pages/BookAppointment';
import FindDoctors from './pages/FindDoctors';
import MyPatients from './pages/MyPatients';
import MedicalRecords from './pages/MedicalRecords';
import HealthRecords from './pages/HealthRecords';

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/home" element={
              <PrivateRoute>
                <Home />
              </PrivateRoute>
            } />
            <Route path="/login" element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            } />
            <Route path="/register" element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            } />
            <Route 
              path="/dashboard" 
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/profile" 
              element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/doctor-profile" 
              element={
                <PrivateRoute>
                  <DoctorProfile />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/book-appointment" 
              element={
                <PrivateRoute>
                  <BookAppointment />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/find-doctors" 
              element={
                <PrivateRoute>
                  <FindDoctors />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/patients" 
              element={
                <PrivateRoute>
                  <MyPatients />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/medical-records" 
              element={
                <PrivateRoute>
                  <MedicalRecords />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/health-records" 
              element={
                <PrivateRoute>
                  <HealthRecords />
                </PrivateRoute>
              } 
            />
          </Routes>
        </main>
      </div>
    </AuthProvider>
  );
}

export default App; 
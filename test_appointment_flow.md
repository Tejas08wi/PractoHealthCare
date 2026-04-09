# Appointment Booking Flow Test Guide

## Issues Fixed:

### 1. Dashboard Display for Doctors
- **Problem**: Dashboard only showed appointments for patients, not doctors
- **Solution**: Modified Dashboard.js to fetch and display appointments for both patients and doctors
- **Changes**: 
  - Added role-based appointment fetching
  - Added doctor-specific UI elements
  - Added patient appointment display for doctors

### 2. Doctor Profile Enhancement
- **Problem**: Doctors couldn't see their patient appointments
- **Solution**: Enhanced DoctorProfile.js to show patient appointments
- **Changes**:
  - Added appointment fetching for doctors
  - Added patient appointment display with symptoms
  - Added patient contact information

### 3. Field Name Mismatch
- **Problem**: Frontend was using `specialty` but backend uses `specialization`
- **Solution**: Fixed field name consistency
- **Changes**:
  - Updated BookAppointment.js
  - Updated FindDoctors.js
  - Dashboard.js was already correct

### 4. Appointment Booking Validation
- **Problem**: Doctor availability validation had issues with day name matching
- **Solution**: Improved validation logic
- **Changes**:
  - Fixed day name matching using array index
  - Added better error handling
  - Added null checks for doctor info fields

## Test Steps:

### 1. Create Test Users
```bash
# Create a doctor account
POST /api/auth/register
{
  "name": "Dr. John Smith",
  "email": "doctor@test.com",
  "password": "password123",
  "phone": "1234567890",
  "dateOfBirth": "1980-01-01",
  "gender": "male",
  "role": "doctor",
  "doctorInfo": {
    "specialization": "Cardiology",
    "consultationFee": 500,
    "availableDays": ["monday", "tuesday", "wednesday", "thursday", "friday"],
    "availableTimeSlots": ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"],
    "isVerified": true
  }
}

# Create a patient account
POST /api/auth/register
{
  "name": "Patient Jane",
  "email": "patient@test.com",
  "password": "password123",
  "phone": "9876543210",
  "dateOfBirth": "1990-01-01",
  "gender": "female",
  "role": "patient"
}
```

### 2. Test Appointment Booking
1. Login as patient
2. Go to Find Doctors page
3. Select a doctor
4. Book an appointment with:
   - Future date
   - Available time slot
   - Symptoms description

### 3. Verify Doctor Dashboard
1. Login as doctor
2. Check Dashboard - should show patient appointments
3. Check Doctor Profile - should show patient appointments with symptoms

### 4. Test Available Slots
```bash
GET /api/appointments/available-slots/{doctorId}?date=2024-01-15
```

## Expected Behavior:

### For Patients:
- Can see list of verified doctors
- Can book appointments with available doctors
- Can see their upcoming appointments on dashboard
- Can select appointment type (in-person, video, phone)

### For Doctors:
- Can see patient appointments on dashboard
- Can see patient details and symptoms in Doctor Profile
- Can view appointment details including patient contact info

## Common Issues to Check:

1. **Doctor not verified**: Make sure `doctorInfo.isVerified` is true
2. **No available slots**: Check if doctor has `availableDays` and `availableTimeSlots` set
3. **Date validation**: Appointment date must be in the future
4. **Time slot conflicts**: Check if slot is already booked
5. **Authentication**: Ensure proper JWT token is sent with requests

## API Endpoints to Test:

- `GET /api/user/doctors` - List all verified doctors
- `GET /api/appointments/available-slots/:doctorId` - Get available time slots
- `POST /api/appointments` - Book appointment
- `GET /api/appointments` - Get user's appointments (works for both patients and doctors) 
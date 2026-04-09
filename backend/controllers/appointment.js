const Appointment = require('../models/Appointment');
const User = require('../models/User');
const { validationResult } = require('express-validator');
const path = require('path');

const CHATBOT_API_URL = process.env.CHATBOT_API_URL || 'http://127.0.0.1:8000';

// @desc    Book a new appointment
// @route   POST /api/appointments
// @access  Private (Patients only)
exports.bookAppointment = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ status: 'error', errors: errors.array() });
    }

    const { doctorId, appointmentDate, appointmentTime, appointmentType, symptoms } = req.body;
    const patientId = req.user.id;

    // Check if user is a patient
    if (req.user.role !== 'patient') {
      return res.status(403).json({
        status: 'error',
        message: 'Only patients can book appointments'
      });
    }

    // Check if doctor exists
    const doctor = await User.findById(doctorId);
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        status: 'error',
        message: 'Doctor not found'
      });
    }

    // Removed isVerified check to allow booking with any doctor

    // Check if appointment date is in the future
    const appointmentDateTime = new Date(appointmentDate);
    
    // Validate date format
    if (isNaN(appointmentDateTime.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid appointment date format'
      });
    }
    
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Reset time to start of day for date comparison
    if (appointmentDateTime <= now) {
      return res.status(400).json({
        status: 'error',
        message: 'Appointment date must be in the future'
      });
    }

    // Check if doctor is available on that day and time (optional checks)
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayOfWeek = days[appointmentDateTime.getDay()];
    
    // Only check availability if doctor has availability info set up
    if (doctor.doctorInfo?.availableDays && Array.isArray(doctor.doctorInfo.availableDays) && 
        doctor.doctorInfo.availableDays.length > 0) {
      if (!doctor.doctorInfo.availableDays.map(d => d.toLowerCase()).includes(dayOfWeek)) {
        return res.status(400).json({
          status: 'error',
          message: `Doctor is not available on ${dayOfWeek}s`
        });
      }
    }

    if (doctor.doctorInfo?.availableTimeSlots && Array.isArray(doctor.doctorInfo.availableTimeSlots) &&
        doctor.doctorInfo.availableTimeSlots.length > 0) {
      if (!doctor.doctorInfo.availableTimeSlots.includes(appointmentTime)) {
        return res.status(400).json({
          status: 'error',
          message: 'Doctor is not available at this time'
        });
      }
    }

    // Check if slot is already booked
    const existingAppointment = await Appointment.findOne({
      doctor: doctorId,
      appointmentDate: appointmentDateTime,
      appointmentTime: appointmentTime,
      status: { $in: ['scheduled', 'confirmed'] }
    });

    if (existingAppointment) {
      return res.status(400).json({
        status: 'error',
        message: 'This time slot is already booked'
      });
    }

    // Validate required fields
    if (!patientId || !doctorId || !appointmentDate || !appointmentTime || !symptoms) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required fields: patientId, doctorId, appointmentDate, appointmentTime, symptoms'
      });
    }

    // Create appointment
    console.log('Creating appointment with data:', {
      patient: patientId,
      doctor: doctorId,
      appointmentDate: appointmentDateTime,
      appointmentTime: appointmentTime,
      appointmentType: appointmentType || 'in-person',
      symptoms: symptoms,
      consultationFee: doctor.doctorInfo?.consultationFee || 0
    });
    
    let appointment;
    try {
      appointment = await Appointment.create({
        patient: patientId,
        doctor: doctorId,
        appointmentDate: appointmentDateTime,
        appointmentTime: appointmentTime,
        appointmentType: appointmentType || 'in-person',
        symptoms: symptoms,
        consultationFee: doctor.doctorInfo?.consultationFee || 0
      });
    } catch (createError) {
      console.error('Error creating appointment:', createError);
      return res.status(400).json({
        status: 'error',
        message: 'Failed to create appointment',
        details: createError.message
      });
    }

    try {
      await appointment.populate('doctor', 'name email phone doctorInfo');
      await appointment.populate('patient', 'name email phone');
    } catch (populateError) {
      console.error('Error populating appointment data:', populateError);
      // Continue without population if it fails
    }

    res.status(201).json({
      status: 'success',
      data: appointment,
      message: 'Appointment booked successfully'
    });
  } catch (error) {
    console.error('Appointment booking error:', error);
    
    // Handle specific validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: validationErrors
      });
    }
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({
        status: 'error',
        message: 'This appointment slot is already booked'
      });
    }
    
    next(error);
  }
};

// @desc    Get all appointments for a user (patient or doctor)
// @route   GET /api/appointments
// @access  Private
exports.getAppointments = async (req, res, next) => {
  try {
    const { status, date, page = 1, limit = 10 } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    console.log('Getting appointments for user:', { userId, userRole, status, date, page, limit });

    let query = {};

    // Filter by user role
    if (userRole === 'patient') {
      query.patient = userId;
    } else if (userRole === 'doctor') {
      query.doctor = userId;
      console.log('Doctor appointments query:', {
        doctorId: userId,
        query: JSON.stringify(query)
      });
    }

    // Filter by status
    if (status) {
      if (status.includes(',')) {
        // Handle comma-separated status values
        query.status = { $in: status.split(',') };
      } else {
        query.status = status;
      }
    }

    // Filter by date
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.appointmentDate = {
        $gte: startDate,
        $lt: endDate
      };
    }

    console.log('Appointment query:', query);

    const skip = (page - 1) * limit;

    const appointments = await Appointment.find(query)
      .populate('doctor', 'name email phone doctorInfo')
      .populate('patient', 'name email phone')
      .sort({ appointmentDate: 1, appointmentTime: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Appointment.countDocuments(query);

    console.log('Found appointments:', appointments.length, 'Total:', total);

    res.status(200).json({
      status: 'success',
      data: appointments,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Error getting appointments:', error);
    next(error);
  }
};

// @desc    Get single appointment
// @route   GET /api/appointments/:id
// @access  Private
exports.getAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('doctor', 'name email phone doctorInfo')
      .populate('patient', 'name email phone');

    if (!appointment) {
      return res.status(404).json({
        status: 'error',
        message: 'Appointment not found'
      });
    }

    // Check if user has access to this appointment
    if (req.user.role !== 'admin' && 
        appointment.patient._id.toString() !== req.user.id && 
        appointment.doctor._id.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to access this appointment'
      });
    }

    res.status(200).json({
      status: 'success',
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel appointment
// @route   PUT /api/appointments/:id/cancel
// @access  Private
exports.cancelAppointment = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        status: 'error',
        message: 'Appointment not found'
      });
    }

    // Check if user has permission to cancel
    if (req.user.role !== 'admin' && 
        appointment.patient.toString() !== req.user.id && 
        appointment.doctor.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to cancel this appointment'
      });
    }

    // Check if appointment can be cancelled
    if (!appointment.canBeCancelled()) {
      return res.status(400).json({
        status: 'error',
        message: 'Appointment cannot be cancelled (less than 24 hours before or already cancelled)'
      });
    }

    const cancelledBy = req.user.role === 'admin' ? 'admin' : 
                       appointment.patient.toString() === req.user.id ? 'patient' : 'doctor';

    await appointment.cancelAppointment(reason, cancelledBy);

    await appointment.populate('doctor', 'name email phone');
    await appointment.populate('patient', 'name email phone');

    res.status(200).json({
      status: 'success',
      data: appointment,
      message: 'Appointment cancelled successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update appointment (for doctors to add diagnosis, prescription, etc.)
// @route   PUT /api/appointments/:id
// @access  Private (Doctors only)
exports.updateAppointment = async (req, res, next) => {
  try {
    const { diagnosis, prescription, notes, status } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        status: 'error',
        message: 'Appointment not found'
      });
    }

    // Check if user is the doctor for this appointment
    if (appointment.doctor.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the assigned doctor can update this appointment'
      });
    }

    // Update fields
    if (diagnosis !== undefined) appointment.diagnosis = diagnosis;
    if (prescription !== undefined) appointment.prescription = prescription;
    if (notes !== undefined) appointment.notes = notes;
    if (status !== undefined) appointment.status = status;

    await appointment.save();

    await appointment.populate('doctor', 'name email phone doctorInfo');
    await appointment.populate('patient', 'name email phone');

    res.status(200).json({
      status: 'success',
      data: appointment,
      message: 'Appointment updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update prescription for an appointment
// @route   PATCH /api/appointments/:id/prescription
// @access  Private (doctor only)
exports.updatePrescription = async (req, res, next) => {
  try {
    const appointmentId = req.params.id;
    const userId = req.user.id;
    const { prescription } = req.body;
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    }
    if (appointment.doctor.toString() !== userId) {
      return res.status(403).json({ status: 'error', message: 'Not authorized to update prescription for this appointment' });
    }
    appointment.prescription = prescription;
    await appointment.save();
    res.status(200).json({ status: 'success', data: appointment, message: 'Prescription updated' });
  } catch (error) {
    next(error);
  }
};

// @desc    Summarize prescription via Python OCR service
// @route   POST /api/appointments/:id/prescription-summary
// @access  Private (Patients only)
exports.summarizePrescription = async (req, res, next) => {
  try {
    const appointmentId = req.params.id;
    const userId = req.user.id;

    if (req.user.role !== 'patient') {
      return res.status(403).json({
        status: 'error',
        message: 'Only patients can summarize prescriptions from dashboard'
      });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    }

    if (appointment.patient.toString() !== userId) {
      return res.status(403).json({ status: 'error', message: 'Not authorized for this appointment' });
    }

    const requestedFile = req.body?.file;
    const availableFiles = appointment.prescriptionFiles || [];
    const selectedFile = requestedFile && availableFiles.includes(requestedFile)
      ? requestedFile
      : (availableFiles[0] || null);

    const absoluteFilePath = selectedFile
      ? path.join(__dirname, '..', selectedFile.replace(/^[/\\]+/, ''))
      : null;

    if (!appointment.prescription?.trim() && !absoluteFilePath) {
      return res.status(400).json({
        status: 'error',
        message: 'No prescription text or file available to summarize'
      });
    }

    const pythonResponse = await fetch(`${CHATBOT_API_URL}/summarize-prescription`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prescription_text: appointment.prescription || '',
        file_path: absoluteFilePath
      })
    });

    let payload = null;
    try {
      payload = await pythonResponse.json();
    } catch (error) {
      payload = null;
    }

    if (!pythonResponse.ok || !payload) {
      return res.status(502).json({
        status: 'error',
        message: payload?.detail || 'Failed to summarize prescription'
      });
    }

    return res.status(200).json({
      status: 'success',
      data: {
        summary: payload.summary,
        ocrTextPreview: payload.ocrTextPreview || '',
        sourceFile: selectedFile
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get available time slots for a doctor on a specific date
// @route   GET /api/appointments/available-slots/:doctorId
// @access  Public
exports.getAvailableSlots = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        status: 'error',
        message: 'Date is required'
      });
    }

    const doctor = await User.findById(doctorId);
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(404).json({
        status: 'error',
        message: 'Doctor not found'
      });
    }

    const appointmentDate = new Date(date);
    // Ensure we get the day name in lowercase and full name (e.g., 'monday')
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayOfWeek = days[appointmentDate.getDay()];

    // Debug log
    console.log('Selected date:', date);
    console.log('Day of week:', dayOfWeek);
    console.log('Doctor available days:', doctor.doctorInfo?.availableDays);

    // Check if doctor is available on this day
    if (!doctor.doctorInfo?.availableDays || !Array.isArray(doctor.doctorInfo.availableDays) || 
        !doctor.doctorInfo.availableDays.map(d => d.toLowerCase()).includes(dayOfWeek)) {
      return res.status(200).json({
        status: 'success',
        data: [],
        message: `Doctor is not available on ${dayOfWeek}s`
      });
    }

    // Get booked slots for this date
    const bookedSlots = await Appointment.find({
      doctor: doctorId,
      appointmentDate: appointmentDate,
      status: { $in: ['scheduled', 'confirmed'] }
    }).select('appointmentTime');

    const bookedTimes = bookedSlots.map(slot => slot.appointmentTime);
    const availableSlots = (doctor.doctorInfo.availableTimeSlots || []).filter(
      slot => !bookedTimes.includes(slot)
    );

    res.status(200).json({
      status: 'success',
      data: availableSlots
    });
  } catch (error) {
    console.error('Get available slots error:', error);
    next(error);
  }
}; 

// @desc    Get messages for an appointment
// @route   GET /api/appointments/:id/messages
// @access  Private (doctor or patient of the appointment)
exports.getAppointmentMessages = async (req, res, next) => {
  try {
    const appointmentId = req.params.id;
    const userId = req.user.id;
    const userRole = req.user.role;
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    }
    if (
      appointment.patient.toString() !== userId &&
      appointment.doctor.toString() !== userId
    ) {
      return res.status(403).json({ status: 'error', message: 'Not authorized to view messages for this appointment' });
    }
    const Message = require('../models/Message');
    const messages = await Message.find({ appointment: appointmentId }).sort({ timestamp: 1 });
    res.status(200).json({ status: 'success', data: messages });
  } catch (error) {
    next(error);
  }
}; 

// @desc    Approve appointment
// @route   PUT /api/appointments/:id/approve
// @access  Private (Doctors only)
exports.approveAppointment = async (req, res, next) => {
  try {
    console.log('Approving appointment:', {
      appointmentId: req.params.id,
      doctorId: req.user.id,
      doctorRole: req.user.role
    });

    // Find appointment and populate both patient and doctor details
    let appointment = await Appointment.findById(req.params.id);
    
    console.log('Found appointment:', {
      appointmentId: appointment._id,
      doctorId: appointment.doctor,
      patientId: appointment.patient
    });

    // Now populate the details
    appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'name email phone')
      .populate('doctor', 'name email phone doctorInfo');

    if (!appointment) {
      return res.status(404).json({
        status: 'error',
        message: 'Appointment not found'
      });
    }

    // Double check we have patient email by fetching complete user data if needed
    if (!appointment.patient.email) {
      const patientData = await User.findById(appointment.patient._id).select('name email phone');
      appointment.patient = patientData;
    }

    // Check if user is the doctor for this appointment
    // Get the doctor ID, handling both populated and unpopulated cases
    const appointmentDoctorId = appointment.doctor._id ? appointment.doctor._id.toString() : appointment.doctor.toString();
    const loggedInDoctorId = req.user.id;

    console.log('Authorization check:', {
      appointmentDoctorId,
      loggedInDoctorId,
      isMatch: appointmentDoctorId === loggedInDoctorId,
      doctorObjectId: appointment.doctor._id,
      doctorRef: appointment.doctor,
      userRole: req.user.role
    });
    
    if (appointmentDoctorId !== loggedInDoctorId) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the assigned doctor can approve this appointment'
      });
    }

    // Check if appointment is in pending status
    if (appointment.status !== 'pending') {
      return res.status(400).json({
        status: 'error',
        message: 'Only pending appointments can be approved'
      });
    }

    appointment.status = 'approved';
    await appointment.save();

    await appointment.populate('doctor', 'name email phone doctorInfo');
    await appointment.populate('patient', 'name email phone');

    // Schedule reminders for the approved appointment
    const { scheduleAppointmentReminder } = require('../utils/reminderService');
    const { sendAppointmentReminder } = require('../utils/emailService');
    
    console.log('Scheduling reminders for approved appointment...');
    await scheduleAppointmentReminder(appointment);
    
    // Send immediate confirmation email
    console.log('Sending immediate confirmation email...');
    try {
      await sendAppointmentReminder(appointment);
    } catch (error) {
      console.error('Error sending immediate confirmation:', error);
    }

    res.status(200).json({
      status: 'success',
      data: appointment,
      message: 'Appointment approved successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject appointment
// @route   PUT /api/appointments/:id/reject
// @access  Private (Doctors only)
exports.rejectAppointment = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        status: 'error',
        message: 'Appointment not found'
      });
    }

    // Check if user is the doctor for this appointment
    if (appointment.doctor.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the assigned doctor can reject this appointment'
      });
    }

    // Check if appointment is in pending status
    if (appointment.status !== 'pending') {
      return res.status(400).json({
        status: 'error',
        message: 'Only pending appointments can be rejected'
      });
    }

    appointment.status = 'rejected';
    appointment.notes = reason || 'Appointment rejected by doctor'; // Store rejection reason in notes
    await appointment.save();

    await appointment.populate('doctor', 'name email phone doctorInfo');
    await appointment.populate('patient', 'name email phone');

    res.status(200).json({
      status: 'success',
      data: appointment,
      message: 'Appointment rejected successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get appointments summary for current user
// @route   GET /api/appointments/summary
// @access  Private
exports.getAppointmentsSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    const match = userRole === 'doctor' ? { doctor: userId } : { patient: userId };

    const Appointment = require('../models/Appointment');

    const totalAppointments = await Appointment.countDocuments(match);

    const docs = await Appointment.find(match).select('patient prescription prescriptionFiles medicalReports diagnosis notes');

    let summary = {};

    if (userRole === 'doctor') {
      const uniquePatients = new Set(docs.map(d => String(d.patient)));
      const prescriptionsText = docs.filter(d => d.prescription && d.prescription.trim().length > 0).length;
      const prescriptionsFiles = docs.reduce((acc, d) => acc + ((d.prescriptionFiles || []).length), 0);
      const medicalRecords = docs.filter(d => (d.diagnosis && d.diagnosis.trim()) || (d.notes && d.notes.trim()) || (d.prescription && d.prescription.trim()) || ((d.prescriptionFiles || []).length > 0)).length;
      summary = {
        totalPatients: uniquePatients.size,
        medicalRecords,
        prescriptions: prescriptionsText + prescriptionsFiles
      };
    } else { // patient
      const prescriptionsText = docs.filter(d => d.prescription && d.prescription.trim().length > 0).length;
      const prescriptionsFiles = docs.reduce((acc, d) => acc + ((d.prescriptionFiles || []).length), 0);
      const records = docs.reduce((acc, d) => acc + ((d.medicalReports || []).length), 0);
      summary = {
        totalAppointments,
        healthRecords: records,
        prescriptions: prescriptionsText + prescriptionsFiles
      };
    }

    res.status(200).json({ status: 'success', data: summary });
  } catch (error) {
    next(error);
  }
}; 
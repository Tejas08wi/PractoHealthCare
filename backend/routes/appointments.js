const express = require('express');
const { body } = require('express-validator');
const {
  bookAppointment,
  getAppointments,
  getAppointment,
  cancelAppointment,
  updateAppointment,
  getAvailableSlots,
  getAppointmentMessages,
  updatePrescription,
  summarizePrescription,
  getAppointmentsSummary,
  approveAppointment,
  rejectAppointment
} = require('../controllers/appointment');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Multer setup for local storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Validation middleware
const bookAppointmentValidation = [
  body('doctorId').isMongoId().withMessage('Valid doctor ID is required'),
  body('appointmentDate').isISO8601().withMessage('Valid appointment date is required'),
  body('appointmentTime').notEmpty().withMessage('Appointment time is required'),
  body('appointmentType').optional().isIn(['in-person', 'video', 'phone']).withMessage('Invalid appointment type'),
  body('symptoms').notEmpty().withMessage('Symptoms description is required')
];

const updateAppointmentValidation = [
  body('diagnosis').optional().isString().withMessage('Diagnosis must be a string'),
  body('prescription').optional().isString().withMessage('Prescription must be a string'),
  body('notes').optional().isString().withMessage('Notes must be a string'),
  body('status').optional().isIn(['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show']).withMessage('Invalid status')
];

const cancelAppointmentValidation = [
  body('reason').notEmpty().withMessage('Cancellation reason is required')
];

const rejectAppointmentValidation = [
  body('reason').optional().isString().withMessage('Rejection reason must be a string')
];

// Public routes
router.get('/available-slots/:doctorId', getAvailableSlots);

// Protected routes
router.use(protect);

// Patient routes
router.post('/', authorize('patient'), bookAppointmentValidation, bookAppointment);

// Doctor routes
router.put('/:id', authorize('doctor'), updateAppointmentValidation, updateAppointment);

// General routes (patients and doctors)
router.get('/', getAppointments);
// Summary MUST come before any param routes
router.get('/summary', protect, getAppointmentsSummary);
router.get('/:id', getAppointment);
router.put('/:id/cancel', cancelAppointmentValidation, cancelAppointment);

// Approve/Reject routes
router.put('/:id/approve', protect, authorize('doctor'), approveAppointment);
router.put('/:id/reject', protect, authorize('doctor'), rejectAppointmentValidation, rejectAppointment);

// Message routes

// Get messages for an appointment
router.get('/:id/messages', protect, getAppointmentMessages);

// Update prescription for an appointment
router.patch('/:id/prescription', protect, updatePrescription);

// Summarize prescription (patient)
router.post('/:id/prescription-summary', protect, summarizePrescription);

// Upload medical report (patient)
router.post('/:id/upload-report', protect, upload.single('file'), async (req, res) => {
  try {
    const appointmentId = req.params.id;
    const userId = req.user.id;
    const Appointment = require('../models/Appointment');
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    if (appointment.patient.toString() !== userId) return res.status(403).json({ status: 'error', message: 'Not authorized' });
    if (!appointment.medicalReports) appointment.medicalReports = [];
    appointment.medicalReports.push(`/uploads/${req.file.filename}`);
    await appointment.save();
    res.status(200).json({ status: 'success', data: appointment, file: `/uploads/${req.file.filename}` });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Upload prescription file (doctor)
router.post('/:id/upload-prescription', protect, upload.single('file'), async (req, res) => {
  try {
    const appointmentId = req.params.id;
    const userId = req.user.id;
    const Appointment = require('../models/Appointment');
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    if (appointment.doctor.toString() !== userId) return res.status(403).json({ status: 'error', message: 'Not authorized' });
    if (!appointment.prescriptionFiles) appointment.prescriptionFiles = [];
    appointment.prescriptionFiles.push(`/uploads/${req.file.filename}`);
    await appointment.save();
    res.status(200).json({ status: 'success', data: appointment, file: `/uploads/${req.file.filename}` });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Delete medical report (patient)
router.delete('/:id/report', protect, async (req, res) => {
  try {
    const appointmentId = req.params.id;
    const { file } = req.body; // expects like '/uploads/filename.pdf'
    if (!file) return res.status(400).json({ status: 'error', message: 'File path is required' });

    const Appointment = require('../models/Appointment');
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    if (appointment.patient.toString() !== req.user.id) return res.status(403).json({ status: 'error', message: 'Not authorized' });

    appointment.medicalReports = (appointment.medicalReports || []).filter((f) => f !== file);
    await appointment.save();

    // delete physical file
    const relative = file.replace(/^[/\\]+/, '');
    const absolutePath = path.join(__dirname, '..', relative);
    fs.unlink(absolutePath, () => {});

    res.status(200).json({ status: 'success', message: 'Report deleted', data: appointment });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Delete prescription file (doctor)
router.delete('/:id/prescription-file', protect, async (req, res) => {
  try {
    const appointmentId = req.params.id;
    const { file } = req.body; // expects like '/uploads/filename.pdf'
    if (!file) return res.status(400).json({ status: 'error', message: 'File path is required' });

    const Appointment = require('../models/Appointment');
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ status: 'error', message: 'Appointment not found' });
    if (appointment.doctor.toString() !== req.user.id) return res.status(403).json({ status: 'error', message: 'Not authorized' });

    appointment.prescriptionFiles = (appointment.prescriptionFiles || []).filter((f) => f !== file);
    await appointment.save();

    // delete physical file
    const relative = file.replace(/^[/\\]+/, '');
    const absolutePath = path.join(__dirname, '..', relative);
    fs.unlink(absolutePath, () => {});

    res.status(200).json({ status: 'success', message: 'Prescription file deleted', data: appointment });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// (moved earlier above param routes)

module.exports = router; 
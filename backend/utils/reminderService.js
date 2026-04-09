const cron = require('node-cron');
const Appointment = require('../models/Appointment');
const { sendAppointmentReminder } = require('./emailService');

// Function to schedule reminders for a specific appointment
const scheduleAppointmentReminder = async (appointment) => {
  try {
    const appointmentDateTime = new Date(appointment.appointmentDate);
    const now = new Date();

    // Calculate reminder times (24 hours and 1 hour before)
    const reminder24h = new Date(appointmentDateTime);
    reminder24h.setHours(reminder24h.getHours() - 24);
    
    const reminder1h = new Date(appointmentDateTime);
    reminder1h.setHours(reminder1h.getHours() - 1);

    // Schedule 24-hour reminder if it's in the future
    if (reminder24h > now) {
      cron.schedule(
        `${reminder24h.getMinutes()} ${reminder24h.getHours()} ${reminder24h.getDate()} ${
          reminder24h.getMonth() + 1
        } *`,
        async () => {
          const updatedAppointment = await Appointment.findById(appointment._id)
            .populate('patient', 'name email phone')
            .populate('doctor', 'name email phone doctorInfo');

          if (updatedAppointment && updatedAppointment.status === 'approved') {
            await sendAppointmentReminder(updatedAppointment);
          }
        }
      );
    }

    // Schedule 1-hour reminder if it's in the future
    if (reminder1h > now) {
      cron.schedule(
        `${reminder1h.getMinutes()} ${reminder1h.getHours()} ${reminder1h.getDate()} ${
          reminder1h.getMonth() + 1
        } *`,
        async () => {
          const updatedAppointment = await Appointment.findById(appointment._id)
            .populate('patient', 'name email phone')
            .populate('doctor', 'name email phone doctorInfo');

          if (updatedAppointment && updatedAppointment.status === 'approved') {
            await sendAppointmentReminder(updatedAppointment);
          }
        }
      );
    }
  } catch (error) {
    console.error('Error scheduling reminder:', error);
  }
};

// Function to initialize reminders for all upcoming appointments
const initializeAppointmentReminders = async () => {
  try {
    const upcomingAppointments = await Appointment.find({
      appointmentDate: { $gt: new Date() },
      status: 'approved'
    })
      .populate('patient', 'name email phone')
      .populate('doctor', 'name email phone doctorInfo')
      .populate('patient', 'name email phone')
      .populate('doctor', 'name email phone doctorInfo');

    for (const appointment of upcomingAppointments) {
      await scheduleAppointmentReminder(appointment);
    }

    console.log(`Initialized reminders for ${upcomingAppointments.length} upcoming appointments`);
  } catch (error) {
    console.error('Error initializing reminders:', error);
  }
};

// Schedule daily check for new appointments at midnight
cron.schedule('0 0 * * *', async () => {
  console.log('Running daily appointment reminder check...');
  await initializeAppointmentReminders();
});

module.exports = {
  scheduleAppointmentReminder,
  initializeAppointmentReminders
};

const nodemailer = require('nodemailer');

// Create a transporter using Gmail SMTP
const transporter = nodemailer.createTransport({
  service: 'gmail',
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USERNAME,
    pass: process.env.EMAIL_PASSWORD
  },
  debug: true // Enable debug logs
});

// Verify transporter configuration
transporter.verify(function(error, success) {
  if (error) {
    console.error('Email transporter verification failed:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Function to send appointment reminder email
const sendAppointmentReminder = async (appointment) => {
  try {
    const { patient, doctor, appointmentDate, appointmentTime, appointmentType } = appointment;
    
    // Format the date
    const formattedDate = new Date(appointmentDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Email to patient
    const patientMailOptions = {
      from: `Dr. ${doctor.name} <${process.env.EMAIL_USERNAME}>`,
      to: patient.email,
      replyTo: doctor.email,
      subject: 'Upcoming Appointment Reminder',
      html: `
        <h2>Appointment Reminder</h2>
        <p>Dear ${patient.name},</p>
        <p>This is a reminder for your upcoming appointment:</p>
        <ul>
          <li><strong>Doctor:</strong> Dr. ${doctor.name}</li>
          <li><strong>Date:</strong> ${formattedDate}</li>
          <li><strong>Time:</strong> ${appointmentTime}</li>
          <li><strong>Type:</strong> ${appointmentType}</li>
        </ul>
        <p>Please ensure you arrive 10 minutes before your scheduled time.</p>
        ${appointmentType === 'video' ? '<p>Video consultation link will be sent 10 minutes before the appointment.</p>' : ''}
        <p>If you need to reschedule or cancel, please do so at least 24 hours in advance.</p>
        <p>Best regards,<br>Your Healthcare Team</p>
      `
    };

    // Email to doctor
    const doctorMailOptions = {
      from: `Healthcare Team <${process.env.EMAIL_USERNAME}>`,
      to: doctor.email,
      replyTo: process.env.EMAIL_USERNAME,
      subject: 'Upcoming Appointment Reminder',
      html: `
        <h2>Appointment Reminder</h2>
        <p>Dear Dr. ${doctor.name},</p>
        <p>This is a reminder for your upcoming appointment:</p>
        <ul>
          <li><strong>Patient:</strong> ${patient.name}</li>
          <li><strong>Date:</strong> ${formattedDate}</li>
          <li><strong>Time:</strong> ${appointmentTime}</li>
          <li><strong>Type:</strong> ${appointmentType}</li>
        </ul>
        <p>Best regards,<br>Your Healthcare Team</p>
      `
    };

    // Send emails
    console.log('Attempting to send reminder emails...');
    console.log('Patient email:', patientMailOptions.to);
    console.log('Doctor email:', doctorMailOptions.to);
    
    try {
      await transporter.sendMail(patientMailOptions);
      console.log('Patient reminder email sent successfully');
      await transporter.sendMail(doctorMailOptions);
      console.log('Doctor reminder email sent successfully');
      console.log(`Reminder emails sent for appointment ${appointment._id}`);
    } catch (emailError) {
      console.error('Error sending emails:', emailError);
      // Check if it's an authentication error
      if (emailError.code === 'EAUTH') {
        console.error('Email authentication failed. Please check your email credentials.');
      }
    }
  } catch (error) {
    console.error('Error sending reminder emails:', error);
  }
};

module.exports = {
  sendAppointmentReminder
};

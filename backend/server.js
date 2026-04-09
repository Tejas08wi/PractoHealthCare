const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config({ path: './config.env' });

const http = require('http');
const { Server } = require('socket.io');
const Message = require('./models/Message');
const { initializeAppointmentReminders } = require('./utils/reminderService');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const appointmentRoutes = require('./routes/appointments');
const chatbotRoutes = require('./routes/chatbot');
const predictionRoutes = require('./routes/predictions');

const app = express();

// Middleware
app.use(helmet());
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-frontend-domain.com'] 
    : ['http://localhost:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected successfully'))
.catch((err) => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/predictions', predictionRoutes);

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'success', 
    message: 'Practo Healthcare API is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    status: 'error', 
    message: 'Something went wrong!' 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    status: 'error', 
    message: 'Route not found' 
  });
});

const PORT = process.env.PORT || 5000;

// --- SOCKET.IO SETUP ---
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? ['https://your-frontend-domain.com'] 
      : ['http://localhost:3000'],
    credentials: true
  }
});

io.on('connection', (socket) => {
  // Join a room for a specific appointment
  socket.on('joinRoom', ({ appointmentId }) => {
    socket.join(`appointment:${appointmentId}`);
  });

  // Handle sending a message
  socket.on('sendMessage', async (data) => {
    // data: { appointmentId, sender, receiver, content }
    const { appointmentId, sender, receiver, content } = data;
    // Save message to DB
    const message = await Message.create({
      appointment: appointmentId,
      sender,
      receiver,
      content
    });
    // Emit to both users in the room
    io.to(`appointment:${appointmentId}`).emit('receiveMessage', {
      _id: message._id,
      appointment: appointmentId,
      sender,
      receiver,
      content,
      timestamp: message.timestamp
    });
  });
});

server.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  
  // Initialize appointment reminders
  await initializeAppointmentReminders();
  console.log('Appointment reminder service initialized');
});

module.exports = app; 
# HealthCare Platform - Practo Clone

A comprehensive healthcare platform built with the MERN stack (MongoDB, Express.js, React.js, Node.js) that enables users to search for doctors, book appointments, order medicines, and manage their health records.

## Features

### 🔐 Authentication System
- User registration with comprehensive profile information
- Secure login/logout functionality
- JWT-based authentication
- Password reset functionality
- Profile management

### 🏥 Healthcare Features
- **Doctor Search & Discovery**: Browse and search for doctors by specialty, location, and availability
- **Appointment Booking System**: Book appointments with doctors with real-time slot availability
- **Multiple Appointment Types**: Support for in-person, video, and phone consultations
- **Appointment Management**: View upcoming appointments and manage existing ones
- **Medicine Ordering System**: Order medicines with prescription upload (coming soon)
- **Digital Health Records**: Manage and view medical history (coming soon)
- **User Dashboard**: Comprehensive dashboard with health summary and quick actions

### 🎨 Modern UI/UX
- Responsive design with Tailwind CSS
- Modern and clean interface
- Mobile-friendly navigation
- Interactive forms with validation
- Toast notifications

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT authentication
- **express-validator** - Input validation
- **cors** - Cross-origin resource sharing
- **helmet** - Security middleware
- **morgan** - HTTP request logger
- **Chatbot Proxy API** - Forwards chatbot requests to Python service

### Frontend
- **React.js** - UI library
- **React Router** - Client-side routing
- **React Hook Form** - Form management
- **Axios** - HTTP client
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Icon library
- **React Hot Toast** - Toast notifications

### Medical Chatbot Service
- **Python** - Runtime
- **FastAPI** - Chatbot API server
- **Groq** - LLM inference
- **Streamlit** - Optional standalone chatbot UI

## Project Structure

```
Major_Project/
├── backend/
│   ├── config.env          # Environment variables
│   ├── package.json        # Backend dependencies
│   ├── server.js           # Main server file
│   ├── models/
│   │   └── User.js         # User model
│   ├── controllers/
│   │   └── auth.js         # Authentication controller
│   ├── routes/
│   │   ├── auth.js         # Authentication routes
│   │   └── user.js         # User routes
│   ├── middleware/
│   │   ├── auth.js         # Authentication middleware
│   │   └── error.js        # Error handling middleware
│   └── utils/
│       └── errorResponse.js # Custom error class
└── frontend/
    ├── package.json        # Frontend dependencies
    ├── public/
    │   └── index.html      # Main HTML file
    ├── src/
    │   ├── index.js        # React entry point
    │   ├── App.js          # Main App component
    │   ├── index.css       # Global styles
    │   ├── contexts/
    │   │   └── AuthContext.js # Authentication context
    │   ├── components/
    │   │   ├── Navbar.js   # Navigation component
    │   │   └── PrivateRoute.js # Protected route component
    │   └── pages/
    │       ├── Home.js     # Landing page
    │       ├── Login.js    # Login page
    │       ├── Register.js # Registration page
    │       ├── Dashboard.js # User dashboard
    │       ├── Profile.js  # User profile page
    │       ├── BookAppointment.js # Appointment booking page
    │       └── FindDoctors.js # Doctor search page
    ├── tailwind.config.js  # Tailwind configuration
    └── postcss.config.js   # PostCSS configuration
```

## Prerequisites

Before running this project, make sure you have the following installed:

- **Node.js** (v14 or higher)
- **npm** or **yarn**
- **MongoDB** (local installation or MongoDB Atlas)

## Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Major_Project
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp config.env.example config.env
# Edit config.env with your configuration
```

Update the `config.env` file with your configuration:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/practo_healthcare
JWT_SECRET=your_jwt_secret_key_here_make_it_long_and_secure
JWT_EXPIRE=7d
NODE_ENV=development
```

### 3. Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install
```

### 4. Start the Application

#### Start Backend (Terminal 1)
```bash
cd backend
npm run dev
```

#### Start Frontend (Terminal 2)
```bash
cd frontend
npm start
```

#### Start Python Chatbot API (Terminal 3)
```bash
cd medical-chatbot
python -m pip install -r requirements.txt
python -m uvicorn api:app --host 0.0.0.0 --port 8000 --reload
```

#### Start Diabetes/Heart Prediction API (Terminal 4)
```bash
cd ml_services/DiabetesAndHeartDisease
python -m pip install -r requirements.txt
python -m uvicorn api:app --host 0.0.0.0 --port 8100 --reload
```

#### Start Maternal/Fetal Prediction API (Terminal 5)
```bash
cd ml_services/MaternalAndFetal
python -m pip install -r requirements_api.txt
python -m uvicorn api:app --host 0.0.0.0 --port 8200 --reload
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Chatbot API: http://localhost:8000
- Prediction API: http://localhost:8100
- Maternal/Fetal API: http://localhost:8200

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/updatedetails` - Update user details
- `PUT /api/auth/updatepassword` - Update password
- `POST /api/auth/forgotpassword` - Forgot password
- `PUT /api/auth/resetpassword/:resettoken` - Reset password

### User Management
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile
- `GET /api/user` - Get all users (admin only)
- `GET /api/user/doctors` - Get all verified doctors

### Appointment Management
- `POST /api/appointments` - Book a new appointment
- `GET /api/appointments` - Get user's appointments
- `GET /api/appointments/:id` - Get specific appointment
- `PUT /api/appointments/:id` - Update appointment (doctors only)
- `PUT /api/appointments/:id/cancel` - Cancel appointment
- `GET /api/appointments/available-slots/:doctorId` - Get available time slots

## Environment Variables

### Backend (.env)
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/practo_healthcare
JWT_SECRET=your_jwt_secret_key_here_make_it_long_and_secure
JWT_EXPIRE=7d
NODE_ENV=development
CHATBOT_API_URL=http://127.0.0.1:8000
PREDICTION_API_URL=http://127.0.0.1:8100
MATERNAL_FETAL_API_URL=http://127.0.0.1:8200
```

### Medical Chatbot (.env)
```env
GROQ_API_KEY=your_groq_api_key
```

## Features in Detail

### User Registration
- Comprehensive form with validation
- Personal information (name, email, phone, DOB, gender)
- Address information
- Blood group selection
- Password with confirmation

### User Authentication
- Secure login with email and password
- JWT token-based authentication
- Protected routes
- Automatic token refresh

### User Dashboard
- Welcome message with user information
- **Functional Quick Action Cards**: Direct navigation to Find Doctors, Book Appointment, and other features
- **Real-time Appointments**: Display upcoming appointments fetched from backend
- Recent medicine orders
- Health summary statistics

### Doctor Search & Discovery
- **Comprehensive Search**: Search doctors by name, specialty, and location
- **Advanced Filtering**: Filter by specialty and location
- **Doctor Profiles**: View detailed doctor information including ratings, experience, and consultation fees
- **Direct Booking**: Book appointments directly from search results

### Appointment Booking System
- **Doctor Selection**: Choose from verified doctors with detailed profiles
- **Date & Time Selection**: Real-time availability checking with available time slots
- **Appointment Types**: Support for in-person, video, and phone consultations
- **Symptom Description**: Detailed symptom input for better consultation
- **Confirmation**: Success notifications and automatic navigation

### Profile Management
- View and edit personal information
- Update address details
- Change password functionality
- Account information display

## Security Features

- Password hashing with bcryptjs
- JWT token authentication
- Input validation and sanitization
- CORS configuration
- Security headers with helmet
- Rate limiting (can be added)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Future Enhancements

- [x] Doctor search and filtering
- [x] Appointment booking system
- [ ] Medicine ordering with prescription upload
- [ ] Health records management
- [ ] Video consultation integration
- [ ] Payment gateway integration
- [ ] Admin dashboard
- [ ] Email notifications
- [ ] SMS notifications
- [ ] Mobile app development
- [ ] Appointment cancellation and rescheduling
- [ ] Doctor reviews and ratings system
- [ ] Prescription management
- [ ] Health analytics and insights

## License

This project is licensed under the MIT License.

## Support

For support, email support@healthcare.com or create an issue in the repository.

---

**Note**: This is a development version. For production deployment, make sure to:
- Use environment variables for sensitive data
- Set up proper MongoDB security
- Configure CORS properly
- Add rate limiting
- Set up proper logging
- Use HTTPS in production
- Regular security updates 
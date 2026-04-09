import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calendar, 
  Clock, 
  User, 
  MapPin, 
  Phone, 
  Mail, 
  Star,
  ArrowLeft,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

const BookAppointment = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [symptoms, setSymptoms] = useState('');
  const [appointmentType, setAppointmentType] = useState('in-person');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch doctors on component mount
  useEffect(() => {
    if (!token) {
      setError('Please log in to book appointments');
      return;
    }

    // If user is not loaded but token exists, try to fetch user data
    if (!user && token) {
      const fetchUserData = async () => {
        try {
          const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/auth/me`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (response.ok) {
            const userData = await response.json();
            console.log('User data fetched:', userData);
          } else {
            console.error('Failed to fetch user data');
            setError('Authentication failed. Please log in again.');
            return;
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
          setError('Authentication failed. Please log in again.');
          return;
        }
      };
      
      fetchUserData();
    }
    
    // Check if backend is running
    const checkBackendHealth = async () => {
      try {
        const healthResponse = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/health`);
        if (!healthResponse.ok) {
          console.log('Backend health check failed, but continuing with sample data');
          // Even if health check fails, try to fetch doctors or use sample data
          if (process.env.NODE_ENV === 'development') {
            console.log('Using sample doctors due to backend health check failure');
            setDoctors([
              {
                _id: 'sample-doctor-1',
                name: 'Dr. John Smith',
                doctorInfo: {
                  specialization: 'Cardiology',
                  consultationFee: 500,
                  location: 'New York',
                  rating: 4.5
                }
              },
              {
                _id: 'sample-doctor-2',
                name: 'Dr. Sarah Johnson',
                doctorInfo: {
                  specialization: 'Dermatology',
                  consultationFee: 400,
                  location: 'Los Angeles',
                  rating: 4.8
                }
              }
            ]);
          } else {
            setError('Backend server is not responding. Please try again later.');
          }
          return;
        }
        fetchDoctors();
      } catch (error) {
        console.log('Backend health check error, using sample data:', error);
        // Even if health check fails, try to fetch doctors or use sample data
        if (process.env.NODE_ENV === 'development') {
          console.log('Using sample doctors due to backend health check error');
          setDoctors([
            {
              _id: 'sample-doctor-1',
              name: 'Dr. John Smith',
              doctorInfo: {
                specialization: 'Cardiology',
                consultationFee: 500,
                location: 'New York',
                rating: 4.5
              }
            },
            {
              _id: 'sample-doctor-2',
              name: 'Dr. Sarah Johnson',
              doctorInfo: {
                specialization: 'Dermatology',
                consultationFee: 400,
                location: 'Los Angeles',
                rating: 4.8
              }
            }
          ]);
        } else {
          setError('Cannot connect to server. Please check if the backend is running.');
        }
      }
    };
    
    checkBackendHealth();
  }, [token, user]);

  // Set pre-selected doctor from URL parameter
  useEffect(() => {
    const doctorId = searchParams.get('doctor');
    if (doctorId) {
      setSelectedDoctor(doctorId);
    }
  }, [searchParams]);

  // Fetch available slots when doctor and date change
  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      fetchAvailableSlots();
    }
  }, [selectedDoctor, selectedDate]);

  // Fallback for development: ensure sample doctors are loaded if none are loaded
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && doctors.length === 0 && token) {
      const timer = setTimeout(() => {
        console.log('No doctors loaded after 3 seconds, adding sample doctors');
        setDoctors([
          {
            _id: 'sample-doctor-1',
            name: 'Dr. John Smith',
            doctorInfo: {
              specialization: 'Cardiology',
              consultationFee: 500,
              location: 'New York',
              rating: 4.5
            }
          },
          {
            _id: 'sample-doctor-2',
            name: 'Dr. Sarah Johnson',
            doctorInfo: {
              specialization: 'Dermatology',
              consultationFee: 400,
              location: 'Los Angeles',
              rating: 4.8
            }
          }
        ]);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [doctors.length, token]);

  const fetchDoctors = async () => {
    try {
      console.log('Token:', token); // Debug log
      console.log('User:', user); // Debug log
      
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/user/doctors`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('Response status:', response.status); // Debug log
      
      if (response.ok) {
        const data = await response.json();
        console.log('Doctors data:', data); // Debug log
        setDoctors(data.data || []);
      } else {
        const errorData = await response.json();
        console.error('Fetch doctors error:', errorData);
        
        // For testing purposes, add some sample doctors if API fails
        if (process.env.NODE_ENV === 'development') {
          console.log('Adding sample doctors for testing');
          setDoctors([
            {
              _id: 'sample-doctor-1',
              name: 'Dr. John Smith',
              doctorInfo: {
                specialization: 'Cardiology',
                consultationFee: 500,
                location: 'New York',
                rating: 4.5
              }
            },
            {
              _id: 'sample-doctor-2',
              name: 'Dr. Sarah Johnson',
              doctorInfo: {
                specialization: 'Dermatology',
                consultationFee: 400,
                location: 'Los Angeles',
                rating: 4.8
              }
            }
          ]);
        } else {
          setError(errorData.message || 'Failed to fetch doctors');
        }
      }
    } catch (error) {
      console.error('Network error:', error);
      
      // For testing purposes, add sample doctors if network fails
      if (process.env.NODE_ENV === 'development') {
        console.log('Adding sample doctors due to network error');
        setDoctors([
          {
            _id: 'sample-doctor-1',
            name: 'Dr. John Smith',
            doctorInfo: {
              specialization: 'Cardiology',
              consultationFee: 500,
              location: 'New York',
              rating: 4.5
            }
          },
          {
            _id: 'sample-doctor-2',
            name: 'Dr. Sarah Johnson',
            doctorInfo: {
              specialization: 'Dermatology',
              consultationFee: 400,
              location: 'Los Angeles',
              rating: 4.8
            }
          }
        ]);
      } else {
        setError('Error fetching doctors');
      }
    }
  };

  const fetchAvailableSlots = async () => {
    if (!selectedDoctor || !selectedDate) {
      setAvailableSlots([]);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/available-slots/${selectedDoctor}?date=${selectedDate}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('Available slots:', data); // Debug log
        setAvailableSlots(data.data || []);
      } else {
        console.log('No available slots for this date');
        
        // For testing purposes, add sample time slots
        if (process.env.NODE_ENV === 'development' && selectedDoctor.startsWith('sample-doctor')) {
          console.log('Adding sample time slots for testing');
          setAvailableSlots(['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']);
        } else {
          setAvailableSlots([]);
        }
      }
    } catch (error) {
      console.error('Error fetching slots:', error);
      
      // For testing purposes, add sample time slots
      if (process.env.NODE_ENV === 'development' && selectedDoctor.startsWith('sample-doctor')) {
        console.log('Adding sample time slots due to network error');
        setAvailableSlots(['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']);
      } else {
        setAvailableSlots([]);
      }
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    
    if (!selectedDoctor || !selectedDate || !selectedTime || !symptoms.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          doctorId: selectedDoctor,
          appointmentDate: selectedDate,
          appointmentTime: selectedTime,
          appointmentType,
          symptoms: symptoms.trim()
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Appointment booked successfully!');
        // Reset form
        setSelectedDoctor(null);
        setSelectedDate('');
        setSelectedTime('');
        setSymptoms('');
        setAppointmentType('in-person');
        // Navigate back to dashboard after 2 seconds
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
        console.error('Appointment booking failed:', data);
        setError(data.message || data.errors?.join(', ') || 'Failed to book appointment');
      }
    } catch (error) {
      console.error('Network error during appointment booking:', error);
      setError('Error booking appointment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Book Appointment</h1>
          <p className="text-gray-600 mt-2">Schedule your consultation with a healthcare professional</p>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
            <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
            <span className="text-green-800">{success}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
            <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
            <span className="text-red-800">{error}</span>
          </div>
        )}

        {/* Debug Info removed for production */}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Doctor Selection */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Select Doctor</h2>
            <div className="space-y-4">
              {doctors.map((doctor) => (
                <div
                  key={doctor._id}
                  className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                    selectedDoctor === doctor._id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedDoctor(doctor._id)}
                >
                  <div className="flex items-start space-x-4">
                    <div className="bg-primary-100 p-3 rounded-full">
                      <User className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{doctor.name}</h3>
                      <p className="text-sm text-gray-600 mb-2">{doctor.doctorInfo?.specialization}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <MapPin className="h-4 w-4" />
                          <span>{doctor.doctorInfo?.location || 'Location not specified'}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4 text-yellow-500" />
                          <span>{doctor.doctorInfo?.rating || 'N/A'}</span>
                        </div>
                      </div>
                      <div className="mt-2 text-sm text-gray-600">
                        <span className="font-medium">Consultation Fee:</span> ${doctor.doctorInfo?.consultationFee || 'N/A'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Appointment Details Form */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Appointment Details</h2>
            <form onSubmit={handleBookAppointment} className="space-y-4">
              {/* Date Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  min={getMinDate()}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                />
              </div>

              {/* Time Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Time
                </label>
                <select
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                  disabled={!selectedDoctor || !selectedDate}
                >
                  <option value="">Select a time slot</option>
                  {availableSlots.length > 0 ? (
                    availableSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))
                  ) : selectedDoctor && selectedDate ? (
                    <option value="" disabled>No available slots for this date</option>
                  ) : (
                    <option value="" disabled>Please select a doctor and date first</option>
                  )}
                </select>
                {selectedDoctor && selectedDate && availableSlots.length === 0 && (
                  <p className="text-sm text-gray-500 mt-1">No available slots for this date</p>
                )}
              </div>

              {/* Appointment Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Type
                </label>
                <select
                  value={appointmentType}
                  onChange={(e) => setAppointmentType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="in-person">In-person</option>
                  <option value="video">Video Consultation</option>
                  <option value="phone">Phone Consultation</option>
                </select>
              </div>

              {/* Symptoms */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Symptoms/Reason for Visit *
                </label>
                <textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Please describe your symptoms or reason for the appointment..."
                  required
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || !selectedDoctor || !selectedDate || !selectedTime || !symptoms.trim()}
                className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Booking Appointment...' : 'Book Appointment'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookAppointment;
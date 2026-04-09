import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../contexts/AuthContext';
import { FileText, Calendar, Clock, User, Phone, Mail } from 'lucide-react';
import toast from 'react-hot-toast';

const DoctorProfile = () => {
  const { user, updateProfile, token } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      specialization: user?.doctorInfo?.specialization || '',
      qualifications: user?.doctorInfo?.qualifications?.join(', ') || '',
      experience: user?.doctorInfo?.experience || 0,
      consultationFee: user?.doctorInfo?.consultationFee || 0,
      bio: user?.doctorInfo?.bio || '',
      licenseNumber: user?.doctorInfo?.licenseNumber || '',
      hospital: user?.doctorInfo?.hospital || '',
      department: user?.doctorInfo?.department || ''
    }
  });

  // Fetch doctor's appointments
  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        console.log('Fetching appointments for doctor:', user?.id);
        const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments?status=scheduled,confirmed&limit=10`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('Doctor appointments response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('Doctor appointments data:', data);
          setAppointments(data.data || []);
        } else {
          console.error('Failed to fetch doctor appointments:', response.status, response.statusText);
        }
      } catch (error) {
        console.error('Error fetching appointments:', error);
      } finally {
        setLoadingAppointments(false);
      }
    };

    if (user?.role === 'doctor' && token) {
      fetchAppointments();
    }
  }, [token, user?.role]);

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const updateData = {
        name: data.name,
        phone: data.phone,
        doctorInfo: {
          specialization: data.specialization,
          qualifications: data.qualifications.split(',').map(q => q.trim()),
          experience: parseInt(data.experience),
          consultationFee: parseInt(data.consultationFee),
          bio: data.bio,
          licenseNumber: data.licenseNumber,
          hospital: data.hospital,
          department: data.department
        }
      };

      const result = await updateProfile(updateData);
      if (result.success) {
        setIsEditing(false);
        toast.success('Profile updated successfully!');
      }
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    reset();
  };

  if (!user || user.role !== 'doctor') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
            <p className="text-gray-600">This page is only accessible to doctors.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Doctor Profile</h1>
          <p className="text-gray-600">Manage your professional information and view patient appointments</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Professional Information */}
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Professional Information</h2>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center space-x-2 text-primary-600 hover:text-primary-700"
                >
                  <FileText className="h-4 w-4" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    className={`input-field ${errors.name ? 'border-red-500' : ''}`}
                    {...register('name', { required: 'Name is required' })}
                    disabled={!isEditing}
                  />
                  {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    className={`input-field ${errors.phone ? 'border-red-500' : ''}`}
                    {...register('phone', { required: 'Phone number is required' })}
                    disabled={!isEditing}
                  />
                  {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
                  <input
                    type="text"
                    className={`input-field ${errors.specialization ? 'border-red-500' : ''}`}
                    {...register('specialization', { required: 'Specialization is required' })}
                    disabled={!isEditing}
                  />
                  {errors.specialization && <p className="mt-1 text-sm text-red-600">{errors.specialization.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Consultation Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className={`input-field ${errors.consultationFee ? 'border-red-500' : ''}`}
                    {...register('consultationFee', { required: 'Consultation fee is required', min: 0 })}
                    disabled={!isEditing}
                  />
                  {errors.consultationFee && <p className="mt-1 text-sm text-red-600">{errors.consultationFee.message}</p>}
                </div>
              </div>

              {isEditing && (
                <div className="flex justify-end space-x-4 mt-6">
                  <button type="button" onClick={handleCancel} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={isLoading} className="btn-primary">
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Patient Appointments */}
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Patient Appointments</h2>
              <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                View All
              </button>
            </div>
            
            {loadingAppointments ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Loading appointments...</p>
              </div>
            ) : appointments.length > 0 ? (
              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <div key={appointment._id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{appointment.patient?.name || 'Patient Name'}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        appointment.appointmentType === 'video' 
                          ? 'bg-blue-100 text-blue-800' 
                          : appointment.appointmentType === 'phone'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {appointment.appointmentType === 'video' ? 'Video' : 
                         appointment.appointmentType === 'phone' ? 'Phone' : 'In-person'}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-500 mb-2">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(appointment.appointmentDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{appointment.appointmentTime}</span>
                      </div>
                    </div>

                    {appointment.symptoms && (
                      <div className="text-sm text-gray-600 mb-2">
                        <span className="font-medium">Symptoms:</span> {appointment.symptoms.substring(0, 80)}...
                      </div>
                    )}

                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <Phone className="h-4 w-4" />
                      <span>{appointment.patient?.phone || 'N/A'}</span>
                      <Mail className="h-4 w-4" />
                      <span>{appointment.patient?.email || 'N/A'}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No upcoming patient appointments</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile; 
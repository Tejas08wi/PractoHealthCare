import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calendar, 
  Clock, 
  User, 
  Phone, 
  Mail, 
  MapPin,
  Search,
  Filter,
  Eye,
  Users
} from 'lucide-react';

const MyPatients = () => {
  const { user, token } = useAuth();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        console.log('Fetching patients for doctor:', user?.id);
        const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments?status=scheduled,confirmed,completed&limit=50`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('Patients response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('Patients data:', data);
          
          // Extract unique patients from appointments
          const uniquePatients = data.data.reduce((acc, appointment) => {
            const patientId = appointment.patient._id;
            if (!acc.find(p => p._id === patientId)) {
              acc.push({
                ...appointment.patient,
                appointments: data.data.filter(a => a.patient._id === patientId)
              });
            }
            return acc;
          }, []);
          
          setPatients(uniquePatients);
        } else {
          console.error('Failed to fetch patients:', response.status, response.statusText);
        }
      } catch (error) {
        console.error('Error fetching patients:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'doctor' && token) {
      fetchPatients();
    }
  }, [token, user?.role]);

  const filteredPatients = patients.filter(patient => {
    const matchesSearch = patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         patient.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || 
                         patient.appointments.some(apt => apt.status === filterStatus);
    return matchesSearch && matchesFilter;
  });

  const getPatientStats = (patient) => {
    const totalAppointments = patient.appointments.length;
    const completedAppointments = patient.appointments.filter(apt => apt.status === 'completed').length;
    const upcomingAppointments = patient.appointments.filter(apt => apt.status === 'scheduled' || apt.status === 'confirmed').length;
    
    return { totalAppointments, completedAppointments, upcomingAppointments };
  };

  const getLatestAppointment = (patient) => {
    return patient.appointments
      .sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate))[0];
  };

  if (!user || user.role !== 'doctor') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Patients</h1>
          <p className="text-gray-600">Manage and view your patient information and appointments.</p>
        </div>

        {/* Search and Filter */}
        <div className="card mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search patients by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="sm:w-48">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="all">All Patients</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Patients List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-500">Loading patients...</p>
          </div>
        ) : filteredPatients.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredPatients.map((patient) => {
              const stats = getPatientStats(patient);
              const latestAppointment = getLatestAppointment(patient);
              
              return (
                <div key={patient._id} className="card hover:shadow-lg transition-shadow duration-200">
                  {/* Patient Header */}
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="bg-primary-100 p-2 rounded-full">
                      <User className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{patient.name}</h3>
                      <p className="text-sm text-gray-600">{patient.email}</p>
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-2 mb-4">
                    {patient.phone && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Phone className="h-4 w-4" />
                        <span>{patient.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Mail className="h-4 w-4" />
                      <span>{patient.email}</span>
                    </div>
                    {patient.address?.city && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <MapPin className="h-4 w-4" />
                        <span>{patient.address.city}, {patient.address.state}</span>
                      </div>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-gray-900">{stats.totalAppointments}</div>
                      <div className="text-xs text-gray-600">Total</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-green-600">{stats.completedAppointments}</div>
                      <div className="text-xs text-gray-600">Completed</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-blue-600">{stats.upcomingAppointments}</div>
                      <div className="text-xs text-gray-600">Upcoming</div>
                    </div>
                  </div>

                  {/* Latest Appointment */}
                  {latestAppointment && (
                    <div className="border-t pt-4">
                      <h4 className="font-medium text-gray-900 mb-2">Latest Appointment</h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Date:</span>
                          <span className="font-medium">
                            {new Date(latestAppointment.appointmentDate).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Time:</span>
                          <span className="font-medium">{latestAppointment.appointmentTime}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Status:</span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            latestAppointment.status === 'completed' 
                              ? 'bg-green-100 text-green-800'
                              : latestAppointment.status === 'confirmed'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {latestAppointment.status}
                          </span>
                        </div>
                        {latestAppointment.symptoms && (
                          <div className="text-sm text-gray-600">
                            <span className="font-medium">Symptoms:</span> {latestAppointment.symptoms.substring(0, 50)}...
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* View Details Button */}
                  <div className="mt-4 pt-4 border-t">
                    <button className="w-full flex items-center justify-center space-x-2 text-primary-600 hover:text-primary-700 text-sm font-medium">
                      <Eye className="h-4 w-4" />
                      <span>View Details</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No patients found</h3>
            <p className="text-gray-500">
              {searchTerm || filterStatus !== 'all' 
                ? 'Try adjusting your search or filter criteria.'
                : 'You don\'t have any patients yet. Patients will appear here once they book appointments with you.'
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyPatients; 
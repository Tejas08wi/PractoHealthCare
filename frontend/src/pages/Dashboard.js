import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calendar, 
  Pill, 
  FileText, 
  Search, 
  Clock, 
  User,
  MapPin,
  Phone,
  Mail,
  Heart,
  Users,
  Stethoscope
} from 'lucide-react';
import Chat from '../components/Chat';
import MedicalChatbot from '../components/MedicalChatbot';
import HealthRiskPrediction from '../components/HealthRiskPrediction';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const patientQuickActions = [
    {
      icon: <Search className="h-6 w-6" />,
      title: "Find Doctors",
      description: "Search and book appointments",
      color: "bg-blue-500",
      action: () => navigate('/find-doctors')
    },
    {
      icon: <Calendar className="h-6 w-6" />,
      title: "Book Appointment",
      description: "Schedule your consultation",
      color: "bg-green-500",
      action: () => navigate('/book-appointment')
    },
    {
      icon: <Pill className="h-6 w-6" />,
      title: "Order Medicines",
      description: "Get medicines delivered",
      color: "bg-purple-500",
      action: () => alert('Medicine ordering feature coming soon!')
    },
    {
      icon: <FileText className="h-6 w-6" />,
      title: "Health Records",
      description: "View your medical history",
      color: "bg-orange-500",
      action: () => navigate('/health-records')
    }
  ];

  const doctorQuickActions = [
    {
      icon: <Users className="h-6 w-6" />,
      title: "My Patients",
      description: "View patient information",
      color: "bg-green-500",
      action: () => navigate('/patients')
    },
    {
      icon: <FileText className="h-6 w-6" />,
      title: "Medical Records",
      description: "Update patient records",
      color: "bg-purple-500",
      action: () => navigate('/medical-records')
    },
    {
      icon: <Stethoscope className="h-6 w-6" />,
      title: "Profile Settings",
      description: "Update your profile",
      color: "bg-orange-500",
      action: () => navigate('/profile')
    }
  ];

  const quickActions = user?.role === 'doctor' ? doctorQuickActions : patientQuickActions;

  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [recentRecords, setRecentRecords] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(true);

  const [recentMedicines, setRecentMedicines] = useState([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatAppointment, setChatAppointment] = useState(null);
  const [prescriptionOpen, setPrescriptionOpen] = useState(false);
  const [prescriptionAppointment, setPrescriptionAppointment] = useState(null);
  const [prescriptionText, setPrescriptionText] = useState('');
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [prescriptionError, setPrescriptionError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [prescriptionSummaryOpen, setPrescriptionSummaryOpen] = useState(false);
  const [prescriptionSummaryLoading, setPrescriptionSummaryLoading] = useState(false);
  const [prescriptionSummaryText, setPrescriptionSummaryText] = useState('');
  const [prescriptionSummaryError, setPrescriptionSummaryError] = useState('');
  const [prescriptionSummarySource, setPrescriptionSummarySource] = useState('');
  const reportFileInputRefs = useRef({});
  const prescriptionFileInputRefs = useRef({});
  const backendBaseUrl = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';
  const [summary, setSummary] = useState(null);

  const summarizePrescriptionForAppointment = async (appointmentId, file) => {
    setPrescriptionSummaryOpen(true);
    setPrescriptionSummaryLoading(true);
    setPrescriptionSummaryError('');
    setPrescriptionSummaryText('');
    setPrescriptionSummarySource(file || 'Prescription text');

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${appointmentId}/prescription-summary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ file })
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || 'Failed to summarize prescription');
      }

      setPrescriptionSummaryText(payload?.data?.summary || 'No summary generated.');
      setPrescriptionSummarySource(payload?.data?.sourceFile || 'Prescription text');
    } catch (error) {
      setPrescriptionSummaryError(error.message || 'Unable to summarize prescription');
    } finally {
      setPrescriptionSummaryLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/summary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSummary(data.data);
      }
    } catch {}
  };

  useEffect(() => {
    if (token) {
      fetchSummary();
    }
  }, [token, user?.role]);

  // Fetch user's appointments
  const handleApproveAppointment = async (appointmentId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${appointmentId}/approve`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const updatedAppointment = await response.json();
        setUpcomingAppointments(prevAppointments => {
          const updatedAppointments = prevAppointments.map(apt => 
            apt._id === appointmentId ? {...apt, status: 'approved'} : apt
          );
          return updatedAppointments;
        });
        fetchSummary(); // Update the summary counts
        alert('Appointment approved successfully');
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to approve appointment');
      }
    } catch (error) {
      console.error('Error approving appointment:', error);
      alert('Failed to approve appointment');
    }
  };

  const handleRejectAppointment = async (appointmentId, reason) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${appointmentId}/reject`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason: reason || 'Appointment rejected by doctor' })
      });
      if (response.ok) {
        const updatedAppointment = await response.json();
        setUpcomingAppointments(prevAppointments => {
          const updatedAppointments = prevAppointments.map(apt => 
            apt._id === appointmentId ? {...apt, status: 'rejected', notes: reason} : apt
          );
          return updatedAppointments;
        });
        fetchSummary(); // Update the summary counts
        alert('Appointment rejected successfully');
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to reject appointment');
      }
    } catch (error) {
      console.error('Error rejecting appointment:', error);
      alert('Failed to reject appointment');
    }
  };

  const fetchAppointments = async () => {
    setLoadingAppointments(true);
    try {
      console.log('Fetching appointments for user:', user?.role, user?.id);
      // Include approved status in the filter
      const statusFilter = user?.role === 'doctor' 
        ? 'pending,approved,scheduled,confirmed' 
        : 'pending,approved,scheduled,confirmed';
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments?status=${statusFilter}&limit=5`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('Appointments response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        console.log('Appointments data:', data);
        setUpcomingAppointments(data.data || []);
      } else {
        console.error('Failed to fetch appointments:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoadingAppointments(false);
    }
  };

  const fetchRecentRecords = async () => {
    setLoadingRecords(true);
    try {
      console.log('Fetching recent records...');
      const statusFilter = 'approved,completed';  // Include both approved and completed
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments?status=${statusFilter}&limit=5&sort=-updatedAt`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('Recent records response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        console.log('Recent records data:', data);
        // Filter to include appointments that have a prescription or diagnosis
        const recordsWithHistory = (data.data || []).filter(record => 
          record.prescription || record.diagnosis || record.prescriptionFiles?.length > 0 || record.medicalReports?.length > 0
        );
        setRecentRecords(recordsWithHistory);
      } else {
        console.error('Failed to fetch recent records:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error fetching recent records:', error);
    } finally {
      setLoadingRecords(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAppointments();
      fetchRecentRecords();
    }
  }, [token, user?.role]);

  const getAppointmentTitle = () => {
    return user?.role === 'doctor' ? 'Upcoming Patient Appointments' : 'Upcoming Appointments';
  };

  const getAppointmentSubtitle = (appointment) => {
    if (user?.role === 'doctor') {
      return appointment.patient?.name || 'Patient Name';
    } else {
      return appointment.doctor?.name || 'Doctor Name';
    }
  };

  const getAppointmentSpecialty = (appointment) => {
    if (user?.role === 'doctor') {
      return 'Patient';
    } else {
      return appointment.doctor?.doctorInfo?.specialization || 'Specialty';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-gray-600">
            {user?.role === 'doctor' 
              ? "Here's your patient schedule and professional dashboard."
              : "Here's what's happening with your health today."
            }
          </p>
        </div>

        {/* User Info Card */}
        <div className="card mb-8">
          <div className="flex items-center space-x-4">
            <div className="bg-primary-100 p-3 rounded-full">
              <User className="h-8 w-8 text-primary-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900">{user?.name}</h3>
              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mt-1">
                <div className="flex items-center space-x-1">
                  <Mail className="h-4 w-4" />
                  <span>{user?.email}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Phone className="h-4 w-4" />
                  <span>{user?.phone}</span>
                </div>
                {user?.address?.city && (
                  <div className="flex items-center space-x-1">
                    <MapPin className="h-4 w-4" />
                    <span>{user.address.city}, {user.address.state}</span>
                  </div>
                )}
                {user?.role === 'doctor' && user?.doctorInfo?.specialization && (
                  <div className="flex items-center space-x-1">
                    <Stethoscope className="h-4 w-4" />
                    <span>{user.doctorInfo.specialization}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Member since</div>
              <div className="text-sm font-medium text-gray-900">
                {new Date(user?.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action, index) => (
              <div 
                key={index} 
                className="card hover:shadow-lg transition-shadow duration-200 cursor-pointer"
                onClick={action.action}
              >
                <div className={`${action.color} p-3 rounded-lg w-fit mb-3`}>
                  <div className="text-white">{action.icon}</div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{action.title}</h3>
                <p className="text-sm text-gray-600">{action.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upcoming Appointments */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">{getAppointmentTitle()}</h2>
              <button 
                onClick={() => navigate(user?.role === 'doctor' ? '/medical-records' : '/health-records')}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                View All
              </button>
            </div>
            {loadingAppointments ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Loading appointments...</p>
              </div>
            ) : upcomingAppointments.length > 0 ? (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 scrollbar-hide" style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                '&::-webkit-scrollbar': {
                  display: 'none'
                }
              }}>
                {upcomingAppointments.map((appointment) => (
                  <div key={appointment._id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{getAppointmentSubtitle(appointment)}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        appointment.appointmentType === 'video' 
                          ? 'bg-blue-100 text-blue-800' 
                          : appointment.appointmentType === 'phone'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {appointment.appointmentType === 'video' ? 'Video Consultation' : 
                         appointment.appointmentType === 'phone' ? 'Phone Consultation' : 'In-person'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{getAppointmentSpecialty(appointment)}</p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(appointment.appointmentDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{appointment.appointmentTime}</span>
                      </div>
                    </div>
                    {user?.role === 'doctor' && appointment.symptoms && (
                      <div className="mt-2 text-sm text-gray-600">
                        <span className="font-medium">Symptoms:</span> {appointment.symptoms.substring(0, 50)}...
                      </div>
                    )}
                    {appointment.prescription && (
                      <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                        <span className="font-medium text-green-700">Prescription:</span>
                        <div className="text-gray-800 whitespace-pre-line">{appointment.prescription}</div>
                      </div>
                    )}
                    {user?.role === 'doctor' && appointment.status === 'pending' && (
                      <div className="mt-3 flex space-x-2">
                        <button
                          onClick={() => handleApproveAppointment(appointment._id)}
                          className="px-3 py-1 bg-green-500 text-white rounded-md hover:bg-green-600 text-sm"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => {
                            const reason = prompt('Enter reason for rejection (optional):');
                            if (reason !== null) { // if user didn't click cancel
                              handleRejectAppointment(appointment._id, reason);
                            }
                          }}
                          className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {/* Status badge */}
                    <div className="mt-2">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                        appointment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        appointment.status === 'approved' ? 'bg-green-100 text-green-800' :
                        appointment.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                      </span>
                    </div>
                    {/* Medical Reports - visible to BOTH roles; upload only for patient */}
                    <div className="mt-2">
                      <div className="font-medium text-gray-700 mb-1">Medical Reports:</div>
                      <div className="flex flex-col gap-1 mb-2">
                        {(appointment.medicalReports || []).length > 0 ? (
                          (appointment.medicalReports || []).map((url, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <a href={`${backendBaseUrl}${url}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline text-sm flex-1">Report {idx + 1}</a>
                              {user?.role === 'patient' && (
                                <button
                                  className="text-red-600 text-xs hover:underline"
                                  onClick={async () => {
                                    try {
                                      const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${appointment._id}/report`, {
                                        method: 'DELETE',
                                        headers: {
                                          'Content-Type': 'application/json',
                                          'Authorization': `Bearer ${token}`
                                        },
                                        body: JSON.stringify({ file: url })
                                      });
                                      if (res.ok) {
                                        await fetchAppointments();
                                      }
                                    } catch {}
                                  }}
                                >Delete</button>
                              )}
                            </div>
                          ))
                        ) : (
                          <span className="text-gray-400 text-sm">No reports uploaded</span>
                        )}
                      </div>
                      {user?.role === 'patient' && (
                        <form
                          onSubmit={async e => {
                            e.preventDefault();
                            setUploading(true);
                            setUploadError('');
                            const file = reportFileInputRefs.current[appointment._id]?.files?.[0];
                            if (!file) { setUploadError('Select a file'); setUploading(false); return; }
                            const formData = new FormData();
                            formData.append('file', file);
                            try {
                              const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${appointment._id}/upload-report`, {
                                method: 'POST',
                                headers: { 'Authorization': `Bearer ${token}` },
                                body: formData
                              });
                              if (res.ok) {
                                await fetchAppointments();
                              } else {
                                const data = await res.json();
                                setUploadError(data.message || 'Upload failed');
                              }
                            } catch (e) {
                              setUploadError('Network error');
                            }
                            setUploading(false);
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="file"
                            ref={el => (reportFileInputRefs.current[appointment._id] = el)}
                            className="border rounded px-2 py-1 text-sm"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                            disabled={uploading}
                          />
                          <button type="submit" className="bg-blue-500 text-white px-2 py-1 rounded text-sm" disabled={uploading}>
                            {uploading ? 'Uploading...' : 'Upload Medical Report'}
                          </button>
                          {uploadError && <span className="text-red-600 text-xs ml-2">{uploadError}</span>}
                        </form>
                      )}
                    </div>

                    {/* Prescription Files - visible to BOTH roles; upload only for doctor */}
                    <div className="mt-2">
                      <div className="font-medium text-gray-700 mb-1">Prescription Files:</div>
                      <div className="flex flex-col gap-1 mb-2">
                        {(appointment.prescriptionFiles || []).length > 0 ? (
                          (appointment.prescriptionFiles || []).map((url, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <a href={`${backendBaseUrl}${url}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline text-sm flex-1">File {idx + 1}</a>
                              {user?.role === 'doctor' && (
                                <button
                                  className="text-red-600 text-xs hover:underline"
                                  onClick={async () => {
                                    try {
                                      const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${appointment._id}/prescription-file`, {
                                        method: 'DELETE',
                                        headers: {
                                          'Content-Type': 'application/json',
                                          'Authorization': `Bearer ${token}`
                                        },
                                        body: JSON.stringify({ file: url })
                                      });
                                      if (res.ok) {
                                        await fetchAppointments();
                                      }
                                    } catch {}
                                  }}
                                >Delete</button>
                              )}
                            </div>
                          ))
                        ) : (
                          <span className="text-gray-400 text-sm">No files uploaded</span>
                        )}
                      </div>
                      {user?.role === 'doctor' && (
                        <form
                          onSubmit={async e => {
                            e.preventDefault();
                            setUploading(true);
                            setUploadError('');
                            const file = prescriptionFileInputRefs.current[appointment._id]?.files?.[0];
                            if (!file) { setUploadError('Select a file'); setUploading(false); return; }
                            const formData = new FormData();
                            formData.append('file', file);
                            try {
                              const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${appointment._id}/upload-prescription`, {
                                method: 'POST',
                                headers: { 'Authorization': `Bearer ${token}` },
                                body: formData
                              });
                              if (res.ok) {
                                await fetchAppointments();
                              } else {
                                const data = await res.json();
                                setUploadError(data.message || 'Upload failed');
                              }
                            } catch (e) {
                              setUploadError('Network error');
                            }
                            setUploading(false);
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="file"
                            ref={el => (prescriptionFileInputRefs.current[appointment._id] = el)}
                            className="border rounded px-2 py-1 text-sm"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                            disabled={uploading}
                          />
                          <button type="submit" className="bg-blue-500 text-white px-2 py-1 rounded text-sm" disabled={uploading}>
                            {uploading ? 'Uploading...' : 'Upload Prescription File'}
                          </button>
                          {uploadError && <span className="text-red-600 text-xs ml-2">{uploadError}</span>}
                        </form>
                      )}

                      {user?.role === 'patient' && (appointment.prescription?.trim() || (appointment.prescriptionFiles || []).length > 0) && (
                        <div className="mt-2 space-y-2">
                          <button
                            className="bg-indigo-600 text-white px-3 py-1 rounded text-sm hover:bg-indigo-700"
                            onClick={() => summarizePrescriptionForAppointment(appointment._id, appointment.prescriptionFiles?.[0])}
                          >
                            Summarize Prescription
                          </button>

                          {(appointment.prescriptionFiles || []).length > 1 && (
                            <div className="flex flex-wrap gap-2">
                              {(appointment.prescriptionFiles || []).map((url, idx) => (
                                <button
                                  key={`summary-file-${idx}`}
                                  className="text-xs px-2 py-1 border border-indigo-200 text-indigo-700 rounded hover:bg-indigo-50"
                                  onClick={() => summarizePrescriptionForAppointment(appointment._id, url)}
                                >
                                  Summarize File {idx + 1}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-end mt-2 space-x-2">
                      {user?.role === 'doctor' && (
                        <button
                          className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 text-sm"
                          onClick={() => {
                            setPrescriptionAppointment(appointment);
                            setPrescriptionText(appointment.prescription || '');
                            setPrescriptionOpen(true);
                          }}
                        >
                          {appointment.prescription ? 'Edit Prescription' : 'Write Prescription'}
                        </button>
                      )}
                      <button
                        className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 text-sm"
                        onClick={() => {
                          setChatAppointment(appointment);
                          setChatOpen(true);
                        }}
                      >
                        Chat
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  {user?.role === 'doctor' ? 'No upcoming patient appointments' : 'No upcoming appointments'}
                </p>
                {user?.role === 'patient' && (
                  <button 
                    onClick={() => navigate('/book-appointment')}
                    className="mt-2 text-primary-600 hover:text-primary-700 text-sm font-medium"
                  >
                    Book an appointment
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Recent Patient Records */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">
                {user?.role === 'doctor' ? 'Recent Patient Records' : 'Medical History'}
              </h2>
              <button 
                onClick={() => navigate(user?.role === 'doctor' ? '/medical-records' : '/health-records')}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                View All
              </button>
            </div>
            {loadingRecords ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Loading records...</p>
              </div>
            ) : recentRecords.length > 0 ? (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 scrollbar-hide" style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                '&::-webkit-scrollbar': {
                  display: 'none'
                }
              }}>
                {recentRecords.map((record) => (
                  <div 
                    key={record._id} 
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow duration-200 cursor-pointer"
                    onClick={() => navigate(user?.role === 'doctor' ? `/medical-records?id=${record._id}` : `/health-records?id=${record._id}`)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">
                        {user?.role === 'doctor' ? record.patient?.name : record.doctor?.name}
                      </h3>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Completed
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      {user?.role === 'doctor' ? 'Patient' : record.doctor?.doctorInfo?.specialization}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(record.appointmentDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{record.appointmentTime}</span>
                      </div>
                    </div>
                    {record.diagnosis && (
                      <div className="mt-2 text-sm text-gray-600">
                        <span className="font-medium">Diagnosis:</span> {record.diagnosis}
                      </div>
                    )}
                    {record.prescription && (
                      <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                        <span className="font-medium text-green-700">Prescription:</span>
                        <div className="text-gray-800 whitespace-pre-line">{record.prescription}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  {user?.role === 'doctor' 
                    ? 'No completed appointments with medical records yet' 
                    : 'No completed appointments with medical records yet'}
                </p>
                {user?.role === 'patient' && (
                  <button 
                    onClick={() => navigate('/book-appointment')}
                    className="mt-2 text-primary-600 hover:text-primary-700 text-sm font-medium"
                  >
                    Book an appointment
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Health Summary */}
        <div className="card mt-8 w-full overflow-visible">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            {user?.role === 'doctor' ? 'Professional Summary' : 'Health Summary'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            <div className="flex flex-col items-center text-center p-6 rounded-lg h-full min-h-[160px]">
              <div className="bg-blue-100 p-4 rounded-lg mb-3 w-full flex justify-center min-h-[64px]">
                <Heart className="h-8 w-8 text-blue-600 mx-auto" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">
                {user?.role === 'doctor' ? 'Total Patients' : 'Total Appointments'}
              </h3>
              <p className="text-3xl md:text-4xl font-bold text-blue-600 leading-tight break-words">{user?.role === 'doctor' ? (summary?.totalPatients ?? '-') : (summary?.totalAppointments ?? '-')}</p>
            </div>
            <div className="flex flex-col items-center text-center p-6 rounded-lg h-full min-h-[160px]">
              <div className="bg-green-100 p-4 rounded-lg mb-3 w-full flex justify-center min-h-[64px]">
                <FileText className="h-8 w-8 text-green-600 mx-auto" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">
                {user?.role === 'doctor' ? 'Medical Records' : 'Health Records'}
              </h3>
              <p className="text-3xl md:text-4xl font-bold text-green-600 leading-tight break-words">{user?.role === 'doctor' ? (summary?.medicalRecords ?? '-') : (summary?.healthRecords ?? '-')}</p>
            </div>
            <div className="flex flex-col items-center text-center p-6 rounded-lg h-full min-h-[160px]">
              <div className="bg-purple-100 p-4 rounded-lg mb-3 w-full flex justify-center min-h-[64px]">
                <Pill className="h-8 w-8 text-purple-600 mx-auto" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">
                {user?.role === 'doctor' ? 'Prescriptions' : 'Medicine Orders'}
              </h3>
              <p className="text-3xl md:text-4xl font-bold text-purple-600 leading-tight break-words">{user?.role === 'doctor' ? (summary?.prescriptions ?? '-') : (summary?.prescriptions ?? '-')}</p>
            </div>
          </div>
        </div>

        {user?.role === 'patient' && <HealthRiskPrediction token={token} />}

        {user?.role === 'patient' && <MedicalChatbot token={token} userId={user?._id} />}
      </div>

      {/* Chat Modal */}
      {chatOpen && chatAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-4 max-w-lg w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={() => setChatOpen(false)}
            >
              ×
            </button>
            <h2 className="text-lg font-semibold mb-2">Chat with {user.role === 'doctor' ? chatAppointment.patient?.name : chatAppointment.doctor?.name}</h2>
            <Chat
              appointmentId={chatAppointment._id}
              currentUser={{ _id: user._id, name: user.name, token, role: user.role }}
              otherUser={user.role === 'doctor' ? chatAppointment.patient : chatAppointment.doctor}
            />
          </div>
        </div>
      )}

      {/* Prescription Modal */}
      {prescriptionOpen && prescriptionAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-4 max-w-lg w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={() => setPrescriptionOpen(false)}
            >
              ×
            </button>
            <h2 className="text-lg font-semibold mb-2">{prescriptionAppointment.prescription ? 'Edit' : 'Write'} Prescription</h2>
            <textarea
              className="w-full border rounded p-2 mb-2 min-h-[100px]"
              value={prescriptionText}
              onChange={e => setPrescriptionText(e.target.value)}
              placeholder="Enter prescription details..."
            />
            {prescriptionError && <div className="text-red-600 mb-2">{prescriptionError}</div>}
            <div className="flex justify-end space-x-2">
              <button
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
                onClick={() => setPrescriptionOpen(false)}
              >Cancel</button>
              <button
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                disabled={prescriptionLoading}
                onClick={async () => {
                  setPrescriptionLoading(true);
                  setPrescriptionError('');
                  try {
                    const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${prescriptionAppointment._id}/prescription`, {
                      method: 'PATCH',
                      headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                      },
                      body: JSON.stringify({ prescription: prescriptionText })
                    });
                    if (res.ok) {
                      setPrescriptionOpen(false);
                      // Refresh appointments
                      await fetchAppointments();
                    } else {
                      const data = await res.json();
                      setPrescriptionError(data.message || 'Failed to update prescription');
                    }
                  } catch (e) {
                    setPrescriptionError('Network error');
                  }
                  setPrescriptionLoading(false);
                }}
              >{prescriptionLoading ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {prescriptionSummaryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-4 max-w-2xl w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={() => setPrescriptionSummaryOpen(false)}
            >
              ×
            </button>
            <h2 className="text-lg font-semibold mb-2">Prescription Summary (OCR + AI)</h2>
            <p className="text-xs text-gray-500 mb-3">Source: {prescriptionSummarySource || 'Prescription text'}</p>

            {prescriptionSummaryLoading ? (
              <div className="py-8 text-center text-gray-500">Generating summary...</div>
            ) : prescriptionSummaryError ? (
              <div className="text-red-600">{prescriptionSummaryError}</div>
            ) : (
              <div className="max-h-[60vh] overflow-y-auto whitespace-pre-line bg-gray-50 border border-gray-200 rounded p-3 text-sm text-gray-800">
                {prescriptionSummaryText}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard; 
import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, Clock, Stethoscope, FileText } from 'lucide-react';

const HealthRecords = () => {
  const { user, token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const backendBaseUrl = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments?limit=100`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setAppointments(data.data || []);
        } else {
          setError('Failed to load records');
        }
      } catch (e) {
        setError('Network error');
      }
      setLoading(false);
    };
    if (user && user.role === 'patient' && token) fetchAppointments();
  }, [user, token]);

  if (!user || user.role !== 'patient') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-5xl mx-auto px-4">Only patients can access Health Records.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">My Health Records</h1>
          <p className="text-gray-600">View your appointments, prescriptions, and uploaded reports.</p>
        </div>

        {loading ? (
          <div className="text-center py-10 text-gray-500">Loading...</div>
        ) : error ? (
          <div className="text-center py-10 text-red-600">{error}</div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-10 text-gray-500">No records found.</div>
        ) : (
          <div className="space-y-4">
            {appointments.map(appt => (
              <div key={appt._id} className="card">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <Stethoscope className="h-5 w-5 text-primary-600" />
                    <div>
                      <div className="font-semibold text-gray-900">{appt.doctor?.name}</div>
                      <div className="text-sm text-gray-600">{appt.doctor?.doctorInfo?.specialization}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <div className="flex items-center gap-1"><Calendar className="h-4 w-4" /> {new Date(appt.appointmentDate).toLocaleDateString()}</div>
                    <div className="flex items-center gap-1"><Clock className="h-4 w-4" /> {appt.appointmentTime}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-sm"><span className="font-medium">Status:</span> {appt.status}</div>
                  <div className="text-sm"><span className="font-medium">Prescription (text):</span> {appt.prescription ? <span className="whitespace-pre-line">{appt.prescription}</span> : <span className="text-gray-400">Not set</span>}</div>

                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-1">Prescription Files from Doctor:</div>
                    <div className="flex flex-wrap gap-2">
                      {(appt.prescriptionFiles || []).length > 0 ? (
                        appt.prescriptionFiles.map((u, i) => (
                          <a key={i} href={`${backendBaseUrl}${u}`} target="_blank" rel="noreferrer" className="text-blue-600 underline text-sm flex items-center gap-1">
                            <FileText className="h-4 w-4" /> File {i+1}
                          </a>
                        ))
                      ) : (
                        <span className="text-gray-400 text-sm">No files</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-1">My Uploaded Reports:</div>
                    <div className="flex flex-wrap gap-2">
                      {(appt.medicalReports || []).length > 0 ? (
                        appt.medicalReports.map((u, i) => (
                          <a key={i} href={`${backendBaseUrl}${u}`} target="_blank" rel="noreferrer" className="text-blue-600 underline text-sm flex items-center gap-1">
                            <FileText className="h-4 w-4" /> Report {i+1}
                          </a>
                        ))
                      ) : (
                        <span className="text-gray-400 text-sm">No reports</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HealthRecords;
import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Search, Calendar, Clock, User, FileText } from 'lucide-react';

const MedicalRecords = () => {
  const { user, token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ diagnosis: '', notes: '', prescription: '', status: 'scheduled' });

  const backendBaseUrl = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

  const fetchAppointments = async () => {
    setLoading(true);
    setError('');
    try {
      console.log('Fetching medical records...');
      // Get all appointments with any status
      const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments?limit=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        console.log('Received appointments:', data.data?.length);
        
        // Sort appointments to show those with medical records first
        const sortedAppointments = (data.data || []).sort((a, b) => {
          const aHasRecords = (a.medicalReports?.length > 0 || a.prescriptionFiles?.length > 0 || a.diagnosis || a.prescription);
          const bHasRecords = (b.medicalReports?.length > 0 || b.prescriptionFiles?.length > 0 || b.diagnosis || b.prescription);
          if (aHasRecords && !bHasRecords) return -1;
          if (!aHasRecords && bHasRecords) return 1;
          return new Date(b.appointmentDate) - new Date(a.appointmentDate);
        });
        
        console.log('Appointments with records:', sortedAppointments.filter(a => 
          a.medicalReports?.length > 0 || a.prescriptionFiles?.length > 0 || a.diagnosis || a.prescription
        ).length);
        
        setAppointments(sortedAppointments);
      } else {
        setError('Failed to load records');
      }
    } catch (e) {
      setError('Network error');
      console.error('Error fetching appointments:', e);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.role === 'doctor' && token) {
      console.log('Fetching appointments for doctor:', user.id);
      fetchAppointments();
    }
  }, [token, user?.role]);

  useEffect(() => {
    if (appointments.length > 0) {
      console.log('Loaded appointments:', appointments.length);
      console.log('Sample appointment:', appointments[0]);
    }
  }, [appointments]);

  if (!user || user.role !== 'doctor') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4">Only doctors can access Medical Records.</div>
      </div>
    );
  }

  const filtered = appointments.filter(a => {
    const searchLower = search.toLowerCase();
    return (
      (a.patient?.name || '').toLowerCase().includes(searchLower) ||
      (a.patient?.email || '').toLowerCase().includes(searchLower) ||
      (a.symptoms || '').toLowerCase().includes(searchLower) ||
      (a.diagnosis || '').toLowerCase().includes(searchLower) ||
      (a.prescription || '').toLowerCase().includes(searchLower)
    );
  });

  const downloadFile = async (filePath) => {
    try {
      window.open(`${backendBaseUrl}${filePath}`, '_blank');
    } catch (error) {
      console.error('Error downloading file:', error);
    }
  };

  const startEdit = (appt) => {
    setEditingId(appt._id);
    setForm({
      diagnosis: appt.diagnosis || '',
      notes: appt.notes || '',
      prescription: appt.prescription || '',
      status: appt.status || 'scheduled'
    });
  };

  const saveRecord = async (id) => {
    try {
      const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/appointments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        setEditingId(null);
        await fetchAppointments();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to update');
      }
    } catch {
      alert('Network error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Medical Records</h1>
          <p className="text-gray-600">View and update patient records for your appointments.</p>
        </div>

        <div className="card mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name or email"
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        {(() => {
          if (loading) {
            return <div className="text-center py-10 text-gray-500">Loading records...</div>;
          }
          if (error) {
            return <div className="text-center py-10 text-red-600">{error}</div>;
          }
          if (filtered.length === 0) {
            return <div className="text-center py-10 text-gray-500">No records found.</div>;
          }
          return (
            <div className="space-y-4">
              {filtered.map(appt => (
                <div key={appt._id} className="card">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <User className="h-5 w-5 text-primary-600" />
                      <div>
                        <div className="font-semibold text-gray-900">{appt.patient?.name}</div>
                        <div className="text-sm text-gray-600">{appt.patient?.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1"><Calendar className="h-4 w-4" /> {new Date(appt.appointmentDate).toLocaleDateString()}</div>
                      <div className="flex items-center gap-1"><Clock className="h-4 w-4" /> {appt.appointmentTime}</div>
                    </div>
                  </div>

                  {/* Medical Records Section */}
                  <div className="mt-4 space-y-4">
                    {/* Medical Reports */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                        <FileText className="w-4 h-4 mr-2" />
                        Medical Reports
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(appt.medicalReports || []).length > 0 ? (
                          appt.medicalReports.map((report, i) => (
                            <button
                              key={i}
                              onClick={() => downloadFile(report)}
                              className="inline-flex items-center px-3 py-1 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
                            >
                              <FileText className="w-4 h-4 mr-2" />
                              Medical Report {i + 1}
                            </button>
                          ))
                        ) : (
                          <span className="text-gray-400 text-sm">No medical reports uploaded</span>
                        )}
                      </div>
                    </div>

                    {/* Prescription Files */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                        <FileText className="w-4 h-4 mr-2" />
                        Prescription Files
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(appt.prescriptionFiles || []).length > 0 ? (
                          appt.prescriptionFiles.map((prescription, i) => (
                            <button
                              key={i}
                              onClick={() => downloadFile(prescription)}
                              className="inline-flex items-center px-3 py-1 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
                            >
                              <FileText className="w-4 h-4 mr-2" />
                              Prescription {i + 1}
                            </button>
                          ))
                        ) : (
                          <span className="text-gray-400 text-sm">No prescription files uploaded</span>
                        )}
                      </div>
                    </div>

                    {/* Text Prescription & Diagnosis */}
                    {(appt.prescription || appt.diagnosis) && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        {appt.diagnosis && (
                          <div className="mb-3">
                            <div className="text-sm font-medium text-gray-700 mb-1">Diagnosis:</div>
                            <div className="text-sm text-gray-600">{appt.diagnosis}</div>
                          </div>
                        )}
                        {appt.prescription && (
                          <div>
                            <div className="text-sm font-medium text-gray-700 mb-1">Prescription:</div>
                            <div className="text-sm text-gray-600 whitespace-pre-line">{appt.prescription}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Edit form */}
                  {editingId === appt._id ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-gray-700">Diagnosis</label>
                        <textarea className="w-full border rounded p-2" value={form.diagnosis} onChange={e=>setForm({...form, diagnosis: e.target.value})} />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700">Notes</label>
                        <textarea className="w-full border rounded p-2" value={form.notes} onChange={e=>setForm({...form, notes: e.target.value})} />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700">Prescription (text)</label>
                        <textarea className="w-full border rounded p-2" value={form.prescription} onChange={e=>setForm({...form, prescription: e.target.value})} />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700">Status</label>
                        <select className="w-full border rounded p-2" value={form.status} onChange={e=>setForm({...form, status: e.target.value})}>
                          <option value="scheduled">Scheduled</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                          <option value="no-show">No Show</option>
                        </select>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button className="px-3 py-2 bg-gray-200 rounded" onClick={()=>setEditingId(null)}>Cancel</button>
                        <button className="px-3 py-2 bg-primary-600 text-white rounded" onClick={()=>saveRecord(appt._id)}>Save</button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="text-sm"><span className="font-medium">Diagnosis:</span> {appt.diagnosis || <span className="text-gray-400">Not set</span>}</div>
                      <div className="text-sm"><span className="font-medium">Notes:</span> {appt.notes || <span className="text-gray-400">Not set</span>}</div>
                      <div className="text-sm"><span className="font-medium">Prescription:</span> {appt.prescription ? <span className="whitespace-pre-line">{appt.prescription}</span> : <span className="text-gray-400">Not set</span>}</div>
                      <div className="text-sm"><span className="font-medium">Status:</span> {appt.status}</div>
                      <div className="flex justify-end">
                        <button className="px-3 py-2 bg-primary-50 text-primary-700 rounded hover:bg-primary-100 flex items-center gap-2" onClick={()=>startEdit(appt)}>
                          <FileText className="h-4 w-4" /> Update Record
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default MedicalRecords;
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const formatDateDDMMYYYY = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value || '');
  }
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

const AdminPanel = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [addingDoctor, setAddingDoctor] = useState(false);

  const [removingDoctorId, setRemovingDoctorId] = useState(null);
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const loadAdminData = async () => {
      setLoading(true);
      setError('');
      try {
        const [doctorsRes, appointmentsRes] = await Promise.all([
          axiosInstance.get('/doctors'),
          axiosInstance.get('/appointments'),
        ]);
        if (!active) return;
        setDoctors(doctorsRes.data?.doctors || []);
        setAppointments(appointmentsRes.data?.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(
          err.response?.data?.message || 'Unable to load admin panel data.'
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAdminData();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');
    setAddingDoctor(true);

    try {
      const res = await axiosInstance.post('/doctors', {
        name: name.trim(),
        specialization: specialization.trim(),
        consultationFee: Number(consultationFee),
        email: email.trim(),
        password,
      });
      const createdDoctor = res.data.doctor;
      setDoctors((prev) => [...prev, createdDoctor].sort((a, b) => a.name.localeCompare(b.name)));
      setName('');
      setSpecialization('');
      setConsultationFee('');
      setEmail('');
      setPassword('');
      setActionSuccess(`Doctor ${createdDoctor.name} added successfully.`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        err.response?.data?.message || 'Failed to add new doctor.'
      );
    } finally {
      setAddingDoctor(false);
    }
  };

  const handleRemoveDoctor = async (doctor) => {
    setActionError('');
    setActionSuccess('');
    setRemovingDoctorId(doctor._id);

    try {
      await axiosInstance.delete(`/doctors/${doctor._id}`);
      setDoctors((prev) => prev.filter((doc) => doc._id !== doctor._id));
      setActionSuccess(`Doctor ${doctor.name} removed successfully.`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        err.response?.data?.message || 'Failed to remove doctor.'
      );
    } finally {
      setRemovingDoctorId(null);
    }
  };

  const handleAdvanceStatus = async (appointment) => {
    const nextStatus = NEXT_STATUS[appointment.status];
    if (!nextStatus) return;

    setActionError('');
    setActionSuccess('');
    setUpdatingAppointmentId(appointment._id);

    try {
      const res = await axiosInstance.patch(`/appointments/${appointment._id}/status`, {
        status: nextStatus,
      });
      const updated = res.data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        err.response?.data?.message || 'Failed to advance appointment status.'
      );
    } finally {
      setUpdatingAppointmentId(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="border-2 border-slate-950 bg-white p-4">
        <h1 className="text-xl font-bold uppercase tracking-tight text-slate-950">
          Admin Panel
        </h1>
        <p className="mt-1 text-sm text-slate-700">
          Add or remove clinic doctors and oversee all patient appointments.
        </p>
      </div>

      {loading && (
        <div className="border-2 border-slate-950 bg-white p-4">
          <LoadingSpinner label="Loading clinic overview..." />
        </div>
      )}

      {(addingDoctor || removingDoctorId || updatingAppointmentId) && (
        <div className="border-2 border-slate-950 bg-white p-3">
          <LoadingSpinner label="Processing request..." />
        </div>
      )}

      {error && (
        <div
          className="border-2 border-red-900 bg-red-50 p-4 text-sm font-semibold text-red-900"
          role="alert"
        >
          {error}
        </div>
      )}

      {actionError && (
        <div
          className="border-2 border-red-900 bg-red-50 p-4 text-sm font-semibold text-red-900"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div
          className="border-2 border-green-900 bg-green-50 p-4 text-sm font-semibold text-green-900"
          role="status"
        >
          {actionSuccess}
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="border-2 border-slate-950 bg-white p-4">
            <h2 className="text-base font-bold uppercase text-slate-950">
              Add New Doctor
            </h2>
            <form onSubmit={handleAddDoctor} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label
                  htmlFor="add-doctor-name"
                  className="block text-xs font-bold uppercase text-slate-900"
                >
                  Name
                </label>
                <input
                  id="add-doctor-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Full Name"
                  className="mt-1 w-full border-2 border-slate-950 bg-white px-2.5 py-1.5 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="add-doctor-speciality"
                  className="block text-xs font-bold uppercase text-slate-900"
                >
                  Speciality
                </label>
                <input
                  id="add-doctor-speciality"
                  type="text"
                  required
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="e.g. Pediatrics"
                  className="mt-1 w-full border-2 border-slate-950 bg-white px-2.5 py-1.5 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="add-doctor-fee"
                  className="block text-xs font-bold uppercase text-slate-900"
                >
                  Fee
                </label>
                <input
                  id="add-doctor-fee"
                  type="number"
                  required
                  min={100}
                  max={5000}
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                  placeholder="500"
                  className="mt-1 w-full border-2 border-slate-950 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="add-doctor-email"
                  className="block text-xs font-bold uppercase text-slate-900"
                >
                  Email
                </label>
                <input
                  id="add-doctor-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="doctor@medislot.com"
                  className="mt-1 w-full border-2 border-slate-950 bg-white px-2.5 py-1.5 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="add-doctor-password"
                  className="block text-xs font-bold uppercase text-slate-900"
                >
                  Password
                </label>
                <input
                  id="add-doctor-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="mt-1 w-full border-2 border-slate-950 bg-white px-2.5 py-1.5 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-5">
                <button
                  type="submit"
                  disabled={addingDoctor}
                  className="cursor-pointer border-2 border-slate-950 bg-slate-950 px-4 py-2 text-xs font-bold uppercase text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                >
                  {addingDoctor ? 'Adding Doctor...' : 'Add New Doctor'}
                </button>
              </div>
            </form>
          </div>

          <div className="border-2 border-slate-950 bg-white p-4">
            <h2 className="text-base font-bold uppercase text-slate-950">
              Clinic Doctors
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse border border-slate-950 text-left text-sm">
                <thead className="bg-stone-100">
                  <tr>
                    <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                      Doctor
                    </th>
                    <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                      Speciality
                    </th>
                    <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                      Fee
                    </th>
                    <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                      Status
                    </th>
                    <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => (
                    <tr key={doc._id}>
                      <td className="border border-slate-950 px-3 py-2 font-semibold">
                        {doc.name}
                      </td>
                      <td className="border border-slate-950 px-3 py-2">
                        {doc.specialization}
                      </td>
                      <td className="border border-slate-950 px-3 py-2 font-mono">
                        ₹{doc.consultationFee}
                      </td>
                      <td className="border border-slate-950 px-3 py-2 font-bold uppercase">
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </td>
                      <td className="border border-slate-950 px-3 py-2">
                        <button
                          type="button"
                          disabled={removingDoctorId === doc._id}
                          onClick={() => handleRemoveDoctor(doc)}
                          className="cursor-pointer border-2 border-red-900 bg-red-700 px-3 py-1 text-xs font-bold uppercase text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                        >
                          {removingDoctorId === doc._id ? 'Removing...' : 'Remove'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-2 border-slate-950 bg-white p-4">
            <h2 className="text-base font-bold uppercase text-slate-950">
              All Clinic Appointments
            </h2>
            {appointments.length === 0 ? (
              <p className="mt-3 text-sm text-slate-700">No appointments recorded yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse border border-slate-950 text-left text-sm">
                  <thead className="bg-stone-100">
                    <tr>
                      <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                        No.
                      </th>
                      <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                        Patient
                      </th>
                      <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                        Doctor
                      </th>
                      <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                        Date / Slot
                      </th>
                      <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                        Type
                      </th>
                      <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                        Status
                      </th>
                      <th className="border border-slate-950 px-3 py-2 font-bold uppercase">
                        Next Step
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => {
                      const nextStatus = NEXT_STATUS[appt.status];
                      return (
                        <tr key={appt._id}>
                          <td className="border border-slate-950 px-3 py-2 font-mono font-bold">
                            {appt.appointmentNo}
                          </td>
                          <td className="border border-slate-950 px-3 py-2">
                            {appt.patientId?.name || 'Patient'}
                          </td>
                          <td className="border border-slate-950 px-3 py-2">
                            {appt.doctorId?.name || 'Removed Doctor'}
                          </td>
                          <td className="border border-slate-950 px-3 py-2 font-mono">
                            {formatDateDDMMYYYY(appt.date)} {appt.timeSlot}
                          </td>
                          <td className="border border-slate-950 px-3 py-2 uppercase">
                            {appt.visitType}
                          </td>
                          <td className="border border-slate-950 px-3 py-2 font-bold uppercase">
                            {appt.status}
                          </td>
                          <td className="border border-slate-950 px-3 py-2">
                            {nextStatus ? (
                              <button
                                type="button"
                                disabled={updatingAppointmentId === appt._id}
                                onClick={() => handleAdvanceStatus(appt)}
                                className="cursor-pointer border-2 border-slate-950 bg-blue-800 px-3 py-1 text-xs font-bold uppercase text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                              >
                                Advance to {nextStatus}
                              </button>
                            ) : (
                              <span className="text-xs font-semibold uppercase text-slate-600">
                                Final
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default AdminPanel;

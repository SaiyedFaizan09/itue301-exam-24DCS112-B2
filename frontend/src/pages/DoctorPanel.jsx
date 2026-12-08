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

const DoctorPanel = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [doctorProfile, setDoctorProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;

    const loadDoctorData = async () => {
      setLoading(true);
      setError('');
      try {
        const [profileRes, appointmentsRes] = await Promise.all([
          axiosInstance.get('/doctors/me'),
          axiosInstance.get('/appointments'),
        ]);
        if (!active) return;
        setDoctorProfile(profileRes.data?.doctor || null);
        setAppointments(appointmentsRes.data?.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(
          err.response?.data?.message || 'Unable to load doctor panel data.'
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadDoctorData();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  const handleToggleOwnAvailability = async () => {
    if (!doctorProfile) return;
    setActionError('');
    setTogglingAvailability(true);

    try {
      const res = await axiosInstance.patch(`/doctors/${doctorProfile._id}`);
      setDoctorProfile(res.data.doctor);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        err.response?.data?.message || 'Failed to update your availability.'
      );
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleAdvanceStatus = async (appointment) => {
    const nextStatus = NEXT_STATUS[appointment.status];
    if (!nextStatus) return;

    setActionError('');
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
          Doctor Panel
        </h1>
        <p className="mt-1 text-sm text-slate-700">
          Manage your own availability and progress your scheduled patient visits step by step.
        </p>
      </div>

      {loading && (
        <div className="border-2 border-slate-950 bg-white p-4">
          <LoadingSpinner label="Loading your schedule..." />
        </div>
      )}

      {(togglingAvailability || updatingAppointmentId) && (
        <div className="border-2 border-slate-950 bg-white p-3">
          <LoadingSpinner label="Updating record..." />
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

      {!loading && !error && doctorProfile && (
        <>
          <div className="border-2 border-slate-950 bg-white p-4">
            <h2 className="text-base font-bold uppercase text-slate-950">
              My Availability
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
                  <tr>
                    <td className="border border-slate-950 px-3 py-2 font-semibold">
                      {doctorProfile.name}
                    </td>
                    <td className="border border-slate-950 px-3 py-2">
                      {doctorProfile.specialization}
                    </td>
                    <td className="border border-slate-950 px-3 py-2 font-mono">
                      ₹{doctorProfile.consultationFee}
                    </td>
                    <td className="border border-slate-950 px-3 py-2 font-bold uppercase">
                      {doctorProfile.isAvailable ? 'Available' : 'Unavailable'}
                    </td>
                    <td className="border border-slate-950 px-3 py-2">
                      <button
                        type="button"
                        disabled={togglingAvailability}
                        onClick={handleToggleOwnAvailability}
                        className="cursor-pointer border-2 border-slate-950 bg-slate-950 px-3 py-1 text-xs font-bold uppercase text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
                      >
                        {doctorProfile.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-2 border-slate-950 bg-white p-4">
            <h2 className="text-base font-bold uppercase text-slate-950">
              My Appointments
            </h2>
            {appointments.length === 0 ? (
              <p className="mt-3 text-sm text-slate-700">
                No appointments assigned to you yet.
              </p>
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

export default DoctorPanel;

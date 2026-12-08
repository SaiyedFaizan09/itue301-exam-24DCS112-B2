import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';
import LoadingSpinner from '../components/LoadingSpinner';

const STATUS_FILTERS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_FILTERS = ['All', 'in-person', 'video'];

const MyAppointmentsPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingNo, setCancellingNo] = useState(null);
  const [cancelError, setCancelError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let active = true;

    const loadAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axiosInstance.get('/appointments/my', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!active) return;
        setAppointments(res.data?.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!target) return;

    setCancelError('');
    setCancellingNo(appointmentNo);

    try {
      const res = await axiosInstance.patch(
        `/appointments/${target._id}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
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
      setCancelError(
        err.response?.data?.message || 'Unable to cancel appointment. Please try again.'
      );
    } finally {
      setCancellingNo(null);
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus = statusFilter === 'All' || appt.status === statusFilter;
    const matchesVisitType =
      visitTypeFilter === 'All' || appt.visitType === visitTypeFilter;
    return matchesStatus && matchesVisitType;
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4 border-2 border-slate-950 bg-white p-4">
        <div>
          <h1 className="text-xl font-bold uppercase tracking-tight text-slate-950">
            My Appointments
          </h1>
          <p className="text-sm text-slate-700">
            Track scheduled visits, fees, and statuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-bold uppercase text-slate-900"
            >
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mt-1 border-2 border-slate-950 bg-white px-2.5 py-1.5 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
            >
              {STATUS_FILTERS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-visit-type"
              className="block text-xs font-bold uppercase text-slate-900"
            >
              Visit Type
            </label>
            <select
              id="filter-visit-type"
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
              className="mt-1 border-2 border-slate-950 bg-white px-2.5 py-1.5 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
            >
              {VISIT_TYPE_FILTERS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && (
        <div className="border-2 border-slate-950 bg-white p-4">
          <LoadingSpinner label="Loading appointments..." />
        </div>
      )}

      {cancellingNo && (
        <div className="border-2 border-slate-950 bg-white p-3">
          <LoadingSpinner label={`Cancelling ${cancellingNo}...`} />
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

      {cancelError && (
        <div
          className="border-2 border-red-900 bg-red-50 p-4 text-sm font-semibold text-red-900"
          role="alert"
        >
          {cancelError}
        </div>
      )}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="border-2 border-slate-950 bg-white p-6 text-sm font-medium text-slate-700">
          No appointments match the selected filters.
        </div>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Unknown Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
              isCancelling={cancellingNo === appt.appointmentNo}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default MyAppointmentsPage;

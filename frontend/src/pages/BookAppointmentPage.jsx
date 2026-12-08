import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import LoadingSpinner from '../components/LoadingSpinner';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayISO = () => new Date().toISOString().slice(0, 10);

const BookAppointmentPage = () => {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorFetchError, setDoctorFetchError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedAppointment, setBookedAppointment] = useState(null);

  useEffect(() => {
    let active = true;

    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      setDoctorFetchError('');
      try {
        const res = await axiosInstance.get('/doctors');
        if (!active) return;
        const list = res.data?.doctors || [];
        setDoctors(list);
        if (list.length > 0) {
          const firstAvailable = list.find((doc) => doc.isAvailable) || list[0];
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (!active) return;
        setDoctorFetchError(
          err.response?.data?.message || 'Unable to load doctors list.'
        );
      } finally {
        if (active) {
          setLoadingDoctors(false);
        }
      }
    };

    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derived directly during render from selected doctor and visitType (no separate state)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedAppointment(null);
    setSubmitting(true);

    try {
      const res = await axiosInstance.post('/appointments', {
        doctorId,
        date,
        timeSlot,
        visitType,
      });
      setBookedAppointment(res.data.appointment);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || 'Failed to book appointment. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-xl border-2 border-slate-950 bg-white p-6">
      <h1 className="text-xl font-bold uppercase tracking-tight text-slate-950">
        Book Clinic Appointment
      </h1>
      <p className="mt-1 text-sm text-slate-700">
        Select a specialist, date, time slot, and visit mode. Video consultations carry a 20% fee discount.
      </p>

      {loadingDoctors && (
        <div className="mt-4 border border-slate-300 bg-stone-50 p-3">
          <LoadingSpinner label="Loading doctors..." />
        </div>
      )}

      {doctorFetchError && (
        <div
          className="mt-4 border-2 border-red-900 bg-red-50 p-3 text-sm font-semibold text-red-900"
          role="alert"
        >
          {doctorFetchError}
        </div>
      )}

      {submitError && (
        <div
          className="mt-4 border-2 border-red-900 bg-red-50 p-3 text-sm font-semibold text-red-900"
          role="alert"
        >
          {submitError}
        </div>
      )}

      {bookedAppointment && (
        <div
          className="mt-4 border-2 border-green-900 bg-green-50 p-4 text-sm text-green-950"
          role="status"
        >
          <p className="font-bold uppercase">Appointment Confirmed</p>
          <p className="mt-1">
            Appointment No:{' '}
            <span className="font-mono font-bold">{bookedAppointment.appointmentNo}</span>
          </p>
          <p className="mt-2">
            <Link
              to="/my-appointments"
              className="font-bold underline focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
            >
              View in My Appointments
            </Link>
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="book-doctor"
            className="block text-xs font-bold uppercase text-slate-900"
          >
            Doctor
          </label>
          <select
            id="book-doctor"
            required
            disabled={loadingDoctors || doctors.length === 0}
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            className="mt-1 w-full border-2 border-slate-950 bg-white px-3 py-2 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
          >
            {doctors.length === 0 ? (
              <option value="">No doctors available</option>
            ) : (
              doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} — {doc.specialization} (₹{doc.consultationFee}){' '}
                  {doc.isAvailable ? '' : '[Unavailable]'}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="book-date"
              className="block text-xs font-bold uppercase text-slate-900"
            >
              Appointment Date
            </label>
            <input
              id="book-date"
              type="date"
              required
              min={getTodayISO()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full border-2 border-slate-950 bg-white px-3 py-2 font-mono text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
            />
          </div>

          <div>
            <label
              htmlFor="book-slot"
              className="block text-xs font-bold uppercase text-slate-900"
            >
              Time Slot
            </label>
            <select
              id="book-slot"
              required
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="mt-1 w-full border-2 border-slate-950 bg-white px-3 py-2 font-mono text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="book-visit-type"
            className="block text-xs font-bold uppercase text-slate-900"
          >
            Visit Type
          </label>
          <select
            id="book-visit-type"
            required
            value={visitType}
            onChange={(e) => setVisitType(e.target.value)}
            className="mt-1 w-full border-2 border-slate-950 bg-white px-3 py-2 text-sm text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
          >
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </div>

        <div className="border-2 border-slate-950 bg-stone-100 p-3 text-sm font-bold text-slate-950">
          {payableFee !== null ? `Payable fee: ₹${payableFee}` : 'Payable fee: —'}
        </div>

        <button
          type="submit"
          disabled={submitting || loadingDoctors || !doctorId}
          className="w-full cursor-pointer border-2 border-slate-950 bg-slate-950 px-4 py-2.5 text-sm font-bold uppercase text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
        >
          {submitting ? 'Booking Appointment...' : 'Confirm Appointment'}
        </button>

        {submitting && (
          <div>
            <LoadingSpinner label="Submitting booking..." />
          </div>
        )}
      </form>
    </section>
  );
};

export default BookAppointmentPage;

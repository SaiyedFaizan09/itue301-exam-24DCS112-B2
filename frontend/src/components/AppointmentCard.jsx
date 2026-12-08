import React from 'react';

const STATUS_BADGE_CLASSES = {
  booked: 'bg-blue-100 text-blue-900 border-blue-800',
  'checked-in': 'bg-teal-100 text-teal-900 border-teal-800',
  'in-consultation': 'bg-orange-100 text-orange-900 border-orange-800',
  completed: 'bg-green-100 text-green-900 border-green-800',
  cancelled: 'bg-gray-200 text-gray-800 border-gray-700',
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

const AppointmentCard = ({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  isCancelling = false,
}) => {
  const statusClass =
    STATUS_BADGE_CLASSES[status] || 'bg-gray-200 text-gray-900 border-gray-800';

  return (
    <article className="border-2 border-slate-950 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Appointment No
          </p>
          <p className="font-mono text-base font-bold text-slate-950">{appointmentNo}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {visitType === 'video' && (
            <span className="border border-slate-950 bg-slate-950 px-2 py-0.5 text-xs font-bold uppercase text-white">
              VIDEO
            </span>
          )}
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${statusClass}`}
          >
            {status}
          </span>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs font-bold uppercase text-slate-600">Doctor</dt>
          <dd className="font-semibold text-slate-950">{doctorName}</dd>
        </div>

        <div>
          <dt className="text-xs font-bold uppercase text-slate-600">Date</dt>
          <dd className="font-mono font-semibold text-slate-950">
            {formatDateDDMMYYYY(date)}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-bold uppercase text-slate-600">Time Slot</dt>
          <dd className="font-mono font-semibold text-slate-950">{timeSlot}</dd>
        </div>

        <div>
          <dt className="text-xs font-bold uppercase text-slate-600">Visit Type</dt>
          <dd className="font-semibold text-slate-950">{visitType}</dd>
        </div>

        <div>
          <dt className="text-xs font-bold uppercase text-slate-600">Fee</dt>
          <dd className="font-mono font-semibold text-slate-950">₹{fee}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <div className="mt-4 border-t border-slate-300 pt-3">
          <button
            type="button"
            disabled={isCancelling}
            onClick={() => onCancel(appointmentNo)}
            className="cursor-pointer border-2 border-red-900 bg-red-700 px-3 py-1.5 text-xs font-bold uppercase text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
          >
            {isCancelling ? 'Cancelling...' : 'Cancel'}
          </button>
        </div>
      )}
    </article>
  );
};

export default AppointmentCard;

import React from 'react';

const LoadingSpinner = ({ label = 'Loading...' }) => {
  return (
    <div
      className="inline-flex items-center gap-2 text-sm font-medium text-slate-900"
      role="status"
      aria-live="polite"
    >
      <span
        className="medislot-spinner inline-block h-4 w-4 rounded-full border-2 border-slate-900 border-t-transparent"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
};

export default LoadingSpinner;

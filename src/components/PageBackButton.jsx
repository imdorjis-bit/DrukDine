import React from 'react';
import { MdArrowBack } from 'react-icons/md';

const PageBackButton = ({ fallbackAction = null, label = 'Back' }) => {
  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }

    if (fallbackAction) {
      fallbackAction();
      return;
    }

    window.location.href = '/';
  };

  return (
    <button
      type="button"
      className="page-back-btn"
      onClick={handleBack}
      aria-label={label}
    >
      <MdArrowBack />
      <span>{label}</span>
    </button>
  );
};

export default PageBackButton;

import React from 'react';

const TermsAgreement = ({ checked, onChange, disabled = false, accountType = 'customer' }) => {
  const isRestaurant = accountType === 'restaurant';

  return (
    <div className="terms-card">
      <div className="terms-header">
        <h3>Terms and Conditions</h3>
        <p>Please review before creating your DrukDine account.</p>
      </div>

      <div className="terms-scroll">
        <ol>
          <li><strong>Account responsibility.</strong> You must provide accurate registration details and keep your login information secure.</li>
          <li><strong>Reservations.</strong> Customer reservations are created as pending requests. A valid booking QR code is generated only after the restaurant confirms the reservation.</li>
          <li><strong>QR check-in and checkout.</strong> Confirmed QR codes may be scanned by restaurant owners to verify table details. Checkout scans can mark the reservation completed and free the table for future bookings.</li>
          <li><strong>Availability.</strong> Table availability depends on restaurant-managed tables, time slots, reservation status, and selected guest count. Availability may change until the booking is confirmed.</li>
          <li><strong>Communication.</strong> DrukDine may send OTP, reservation confirmation, approval, and account-related emails using the email address you provide.</li>
          <li><strong>Cancellations and status changes.</strong> Customers may cancel their own reservations. Restaurant owners may confirm, cancel, complete, or mark reservations as no-show based on actual service.</li>
          {isRestaurant && (
            <li><strong>Restaurant approval and management.</strong> Restaurant registrations require admin review. Approved restaurant owners are responsible for accurate menu, table, time slot, image, and restaurant information.</li>
          )}
          <li><strong>Fair use.</strong> Do not misuse the system, submit false reservations, upload inappropriate content, interfere with other accounts, or attempt unauthorized access.</li>
          <li><strong>Service changes.</strong> DrukDine may update features, workflows, and operational rules to improve reservation handling and platform security.</li>
        </ol>
      </div>

      <label className="terms-check">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          disabled={disabled}
        />
        <span>I have read and agree to the DrukDine Terms and Conditions.</span>
      </label>
    </div>
  );
};

export default TermsAgreement;

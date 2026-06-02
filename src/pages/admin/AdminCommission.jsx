import React, { useEffect, useState } from 'react';
import { MdPayments } from 'react-icons/md';
import { commissionAPI } from '../../services/api';
import { showError, showSuccess } from '../../utils/alert';
import { formatPrice } from '../../utils/commission';

const AdminCommission = () => {
  const [commissionSummary, setCommissionSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCommission = async () => {
    setLoading(true);
    const response = await commissionAPI.summary();
    if (response.success) {
      setCommissionSummary(response.data);
    } else {
      showError(response.message || 'Failed to load commission records.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadCommission();
  }, []);

  const handleMarkPaid = async (paymentId) => {
    const response = await commissionAPI.markPaid(paymentId);
    if (response.success) {
      showSuccess('Commission marked as paid.');
      loadCommission();
    } else {
      showError(response.message || 'Failed to mark commission as paid.');
    }
  };

  if (loading) {
    return <div className="admin-loading">Loading commission records...</div>;
  }

  const totals = commissionSummary?.totals || {};
  const commissionRows = commissionSummary?.commissions || [];
  const reservationFeeTotal = Number(totals.reservation_fee_amount || totals.gross_amount || 0);
  const platformCommission = Number(totals.paid_amount || 0);

  return (
    <div className="admin-commission reports-page">
      <div className="reports-hero">
        <div>
          <span className="reports-eyebrow"><MdPayments /> Commission</span>
          <h1>Platform Commission</h1>
          <p>Track the 20% monthly platform commission from completed reservation fees.</p>
        </div>
        <div className="reports-hero-icon">
          <MdPayments />
        </div>
      </div>

      <div className="reports-stat-grid">
        <div className="reports-stat-card">
          <MdPayments />
          <span>Reservation Fee Base</span>
          <strong>Nu. {formatPrice(reservationFeeTotal)}</strong>
        </div>
        <div className="reports-stat-card">
          <MdPayments />
          <span>Commission Earned</span>
          <strong>Nu. {formatPrice(platformCommission)}</strong>
        </div>
      </div>

      <section className="reports-panel commission-panel">
        <div className="reports-panel-header">
          <h2>Monthly Commission Records</h2>
          <span>Unpaid records past the 3-day grace period can deactivate owners automatically.</span>
        </div>
        <div className="commission-table">
          <div className="commission-row commission-row-head">
            <span>Restaurant</span>
            <span>Month</span>
            <span>Reservation Fee</span>
            <span>Commission</span>
            <span>Due</span>
            <span>Status</span>
            <span>Action</span>
          </div>
          {commissionRows.length === 0 ? (
            <p className="reports-empty">No commission records yet.</p>
          ) : commissionRows.map((row) => (
            <div className="commission-row" key={row.payment_id}>
              <span>{row.restaurant_name}</span>
              <span>{new Date(row.period_start).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
              <span>Nu. {formatPrice(row.reservation_fee_amount || row.gross_amount || 0)}</span>
              <span>Nu. {formatPrice(row.commission_amount)}</span>
              <span>{new Date(row.due_date).toLocaleDateString('en-GB')}</span>
              <span className={`report-status ${row.status}`}>{row.status}</span>
              <span>
                {row.status === 'paid' ? (
                  'Paid'
                ) : (
                  <button className="btn-confirm" onClick={() => handleMarkPaid(row.payment_id)}>
                    Mark Paid
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AdminCommission;

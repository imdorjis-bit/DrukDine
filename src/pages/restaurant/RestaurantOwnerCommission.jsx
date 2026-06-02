import React, { useEffect, useState } from 'react';
import { MdPayments } from 'react-icons/md';
import { commissionAPI } from '../../services/api';
import { formatPrice } from '../../utils/commission';

const RestaurantOwnerCommission = () => {
  const [commissionSummary, setCommissionSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCommission = async () => {
      setLoading(true);
      const response = await commissionAPI.summary();
      if (response.success) {
        setCommissionSummary(response.data);
      }
      setLoading(false);
    };

    loadCommission();
  }, []);

  if (loading) {
    return <div className="owner-loading">Loading commission records...</div>;
  }

  const totals = commissionSummary?.totals || {};
  const commissionRows = commissionSummary?.commissions || [];
  const reservationFeeTotal = Number(totals.reservation_fee_amount || totals.gross_amount || 0);
  const paidToPlatform = Number(totals.paid_amount || 0);
  const ownerBalance = reservationFeeTotal - Number(totals.commission_amount || 0);

  return (
    <div className="owner-commission owner-reports reports-page">
      <div className="reports-hero">
        <div>
          <span className="reports-eyebrow"><MdPayments /> Commission</span>
          <h1>Monthly Commission</h1>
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
          <span>Paid to Platform (20%)</span>
          <strong>Nu. {formatPrice(paidToPlatform)}</strong>
        </div>
        <div className="reports-stat-card">
          <MdPayments />
          <span>Owner Balance</span>
          <strong>Nu. {formatPrice(ownerBalance)}</strong>
        </div>
      </div>

      <section className="reports-panel commission-panel">
        <div className="reports-panel-header">
          <h2>Monthly Platform Commission</h2>
          <span>20% of completed reservation fees. Pay by the 3-day grace period to keep the account active.</span>
        </div>
        <div className="commission-table">
          <div className="commission-row commission-row-head">
            <span>Month</span>
            <span>Reservation Fee</span>
            <span>Commission</span>
            <span>Due Date</span>
            <span>Status</span>
          </div>
          {commissionRows.length === 0 ? (
            <p className="reports-empty">No commission dues yet.</p>
          ) : commissionRows.map((row) => (
            <div className="commission-row" key={row.payment_id}>
              <span>{new Date(row.period_start).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
              <span>Nu. {formatPrice(row.reservation_fee_amount || row.gross_amount || 0)}</span>
              <span>Nu. {formatPrice(row.commission_amount)}</span>
              <span>{new Date(row.due_date).toLocaleDateString('en-GB')}</span>
              <span className={`report-status ${row.status}`}>{row.status}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default RestaurantOwnerCommission;

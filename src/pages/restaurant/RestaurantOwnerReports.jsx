import React, { useEffect, useMemo, useState } from 'react';
import {
  MdAssessment,
  MdCalendarToday,
  MdCheckCircle,
  MdEventSeat,
  MdPeople,
  MdSchedule,
  MdTrendingUp,
} from 'react-icons/md';
import { reservationAPI } from '../../services/api';

const statusLabels = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No Show',
};

const RestaurantOwnerReports = ({ restaurantId }) => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReports = async () => {
      setLoading(true);
      const response = await reservationAPI.getRestaurantReservations(restaurantId);
      if (response.success) {
        setReservations(response.data?.reservations || []);
      }

      setLoading(false);
    };

    if (restaurantId) {
      loadReports();
    }
  }, [restaurantId]);

  const report = useMemo(() => {
    const todayKey = new Date().toISOString().split('T')[0];
    const byStatus = reservations.reduce((acc, reservation) => {
      const status = reservation.status || 'pending';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    const dayMap = reservations.reduce((acc, reservation) => {
      const key = reservation.reservation_date || 'Unknown';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const slotMap = reservations.reduce((acc, reservation) => {
      const key = `${String(reservation.start_time || '').substring(0, 5)} - ${String(reservation.end_time || '').substring(0, 5)}`;
      if (!acc[key]) acc[key] = { label: key, total: 0, guests: 0 };
      acc[key].total += 1;
      acc[key].guests += Number(reservation.guest_count || 0);
      return acc;
    }, {});

    const tableMap = reservations.reduce((acc, reservation) => {
      const key = reservation.table_number ? `Table ${reservation.table_number}` : 'Auto Assigned';
      if (!acc[key]) acc[key] = { label: key, total: 0, guests: 0 };
      acc[key].total += 1;
      acc[key].guests += Number(reservation.guest_count || 0);
      return acc;
    }, {});

    const totalGuests = reservations.reduce((sum, reservation) => (
      sum + Number(reservation.guest_count || 0)
    ), 0);

    return {
      total: reservations.length,
      today: reservations.filter((r) => r.reservation_date === todayKey).length,
      confirmed: byStatus.confirmed || 0,
      completed: byStatus.completed || 0,
      pending: byStatus.pending || 0,
      totalGuests,
      averageGuests: reservations.length ? (totalGuests / reservations.length).toFixed(1) : '0.0',
      byStatus,
      dailyTrend: Object.entries(dayMap)
        .sort(([a], [b]) => String(a).localeCompare(String(b)))
        .slice(-7)
        .map(([date, total]) => ({ date, total })),
      busiestSlots: Object.values(slotMap)
        .sort((a, b) => b.total - a.total)
        .slice(0, 5),
      tablePerformance: Object.values(tableMap)
        .sort((a, b) => b.total - a.total)
        .slice(0, 5),
    };
  }, [reservations]);

  const maxTrend = Math.max(...report.dailyTrend.map((item) => item.total), 1);
  const maxSlot = Math.max(...report.busiestSlots.map((item) => item.total), 1);
  const maxTable = Math.max(...report.tablePerformance.map((item) => item.total), 1);

  if (loading) {
    return <div className="owner-loading">Loading reports...</div>;
  }

  return (
    <div className="owner-reports reports-page">
      <div className="reports-hero">
        <div>
          <span className="reports-eyebrow"><MdAssessment /> Reports</span>
          <h1>Restaurant Reports</h1>
        </div>
        <div className="reports-hero-icon">
          <MdTrendingUp />
        </div>
      </div>

      <div className="reports-stat-grid">
        <div className="reports-stat-card">
          <MdCalendarToday />
          <span>Today</span>
          <strong>{report.today}</strong>
        </div>
        <div className="reports-stat-card">
          <MdCheckCircle />
          <span>Confirmed</span>
          <strong>{report.confirmed}</strong>
        </div>
        <div className="reports-stat-card">
          <MdPeople />
          <span>Total Guests</span>
          <strong>{report.totalGuests}</strong>
        </div>
        <div className="reports-stat-card">
          <MdEventSeat />
          <span>Avg Guests</span>
          <strong>{report.averageGuests}</strong>
        </div>
      </div>

      <div className="reports-grid">
        <section className="reports-panel">
          <div className="reports-panel-header">
            <h2>Status Breakdown</h2>
            <span>{report.total} reservations</span>
          </div>
          <div className="reports-bars">
            {Object.entries(statusLabels).map(([status, label]) => {
              const count = report.byStatus[status] || 0;
              const percentage = report.total ? Math.round((count / report.total) * 100) : 0;
              return (
                <div className="reports-bar-row" key={status}>
                  <div>
                    <strong>{label}</strong>
                    <span>{count} bookings</span>
                  </div>
                  <div className="reports-bar-track">
                    <span style={{ width: `${percentage}%` }} />
                  </div>
                  <em>{percentage}%</em>
                </div>
              );
            })}
          </div>
        </section>

        <section className="reports-panel">
          <div className="reports-panel-header">
            <h2>Last 7 Booking Dates</h2>
            <span>Reservation trend</span>
          </div>
          <div className="reports-trend">
            {report.dailyTrend.length === 0 ? (
              <p className="reports-empty">No reservation data yet.</p>
            ) : report.dailyTrend.map((item) => (
              <div className="trend-column" key={item.date}>
                <div style={{ height: `${Math.max((item.total / maxTrend) * 100, 8)}%` }} />
                <strong>{item.total}</strong>
                <span>{new Date(item.date).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="reports-grid">
        <section className="reports-panel">
          <div className="reports-panel-header">
            <h2>Busiest Time Slots</h2>
            <span>Most booked times</span>
          </div>
          <div className="reports-ranked-list">
            {report.busiestSlots.length === 0 ? (
              <p className="reports-empty">No time slot data yet.</p>
            ) : report.busiestSlots.map((slot, index) => (
              <div className="ranked-item" key={slot.label}>
                <div className="rank-number">{index + 1}</div>
                <MdSchedule />
                <div>
                  <strong>{slot.label}</strong>
                  <span>{slot.guests} guests</span>
                </div>
                <div className="rank-meter">
                  <span style={{ width: `${(slot.total / maxSlot) * 100}%` }} />
                </div>
                <em>{slot.total}</em>
              </div>
            ))}
          </div>
        </section>

        <section className="reports-panel">
          <div className="reports-panel-header">
            <h2>Table Usage</h2>
            <span>Most reserved tables</span>
          </div>
          <div className="reports-ranked-list">
            {report.tablePerformance.length === 0 ? (
              <p className="reports-empty">No table usage data yet.</p>
            ) : report.tablePerformance.map((table, index) => (
              <div className="ranked-item" key={table.label}>
                <div className="rank-number">{index + 1}</div>
                <MdEventSeat />
                <div>
                  <strong>{table.label}</strong>
                  <span>{table.guests} guests</span>
                </div>
                <div className="rank-meter">
                  <span style={{ width: `${(table.total / maxTable) * 100}%` }} />
                </div>
                <em>{table.total}</em>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default RestaurantOwnerReports;

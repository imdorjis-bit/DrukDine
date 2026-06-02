import React, { useEffect, useMemo, useState } from 'react';
import {
  MdAssessment,
  MdCalendarToday,
  MdEventNote,
  MdRestaurant,
  MdTrendingUp,
} from 'react-icons/md';
import { reservationAPI } from '../../services/api';

const AdminReports = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReports = async () => {
      setLoading(true);
      const response = await reservationAPI.getAllReservations();
      if (response.success) {
        setReservations(response.data?.reservations || []);
      }

      setLoading(false);
    };

    loadReports();
  }, []);

  const report = useMemo(() => {
    const restaurantMap = reservations.reduce((acc, reservation) => {
      const name = reservation.restaurant_name || 'Unknown Restaurant';
      if (!acc[name]) {
        acc[name] = {
          name,
          total: 0,
          guests: 0,
        };
      }
      acc[name].total += 1;
      acc[name].guests += Number(reservation.guest_count || 0);
      return acc;
    }, {});

    const dayMap = reservations.reduce((acc, reservation) => {
      const key = reservation.reservation_date || 'Unknown';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const dailyTrend = Object.entries(dayMap)
      .sort(([a], [b]) => String(a).localeCompare(String(b)))
      .slice(-7)
      .map(([date, total]) => ({ date, total }));

    const topRestaurants = Object.values(restaurantMap)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    const totalGuests = reservations.reduce((sum, reservation) => (
      sum + Number(reservation.guest_count || 0)
    ), 0);

    const restaurantsCount = Object.keys(restaurantMap).length;
    const averageBookingsPerRestaurant = restaurantsCount
      ? Math.round(reservations.length / restaurantsCount)
      : 0;

    return {
      total: reservations.length,
      restaurantsCount,
      averageBookingsPerRestaurant,
      totalGuests,
      dailyTrend,
      topRestaurants,
    };
  }, [reservations]);

  const maxTrend = Math.max(...report.dailyTrend.map((item) => item.total), 1);
  const maxRestaurant = Math.max(...report.topRestaurants.map((item) => item.total), 1);

  if (loading) {
    return <div className="admin-loading">Loading reports...</div>;
  }

  return (
    <div className="admin-reports reports-page">
      <div className="reports-hero">
        <div>
          <span className="reports-eyebrow"><MdAssessment /> Restaurant Report</span>
          <h1>Restaurant Performance</h1>
          <p>Overview of how restaurants are performing across the platform through booking volume and guest reach.</p>
        </div>
        <div className="reports-hero-icon">
          <MdRestaurant />
        </div>
      </div>

      <div className="reports-stat-grid">
        <div className="reports-stat-card">
          <MdRestaurant />
          <span>Restaurants with Bookings</span>
          <strong>{report.restaurantsCount}</strong>
        </div>
        <div className="reports-stat-card">
          <MdEventNote />
          <span>Total Bookings</span>
          <strong>{report.total}</strong>
        </div>
        <div className="reports-stat-card">
          <MdCalendarToday />
          <span>Total Guests</span>
          <strong>{report.totalGuests}</strong>
        </div>
        <div className="reports-stat-card">
          <MdTrendingUp />
          <span>Avg Bookings / Restaurant</span>
          <strong>{report.averageBookingsPerRestaurant}</strong>
        </div>
      </div>

      <div className="reports-grid">
        <section className="reports-panel">
          <div className="reports-panel-header">
            <h2>7-Day Booking Trend</h2>
            <span>{report.total} total bookings</span>
          </div>
          <div className="reports-trend">
            {report.dailyTrend.length === 0 ? (
              <p className="reports-empty">No booking data available yet.</p>
            ) : report.dailyTrend.map((item) => (
              <div className="trend-column" key={item.date}>
                <div style={{ height: `${Math.max((item.total / maxTrend) * 100, 8)}%` }} />
                <strong>{item.total}</strong>
                <span>{new Date(item.date).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="reports-panel">
          <div className="reports-panel-header">
            <h2>Top Restaurants</h2>
            <span>By total bookings</span>
          </div>
          <div className="reports-ranked-list">
            {report.topRestaurants.length === 0 ? (
              <p className="reports-empty">No restaurants have bookings yet.</p>
            ) : report.topRestaurants.map((restaurant, index) => (
              <div className="ranked-item" key={restaurant.name}>
                <div className="rank-number">{index + 1}</div>
                <MdRestaurant />
                <div>
                  <strong>{restaurant.name}</strong>
                  <span>{restaurant.guests} guests served</span>
                </div>
                <div className="rank-meter">
                  <span style={{ width: `${(restaurant.total / maxRestaurant) * 100}%` }} />
                </div>
                <em>{restaurant.total}</em>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminReports;

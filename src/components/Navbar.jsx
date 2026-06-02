import React from 'react';
import { IoRestaurant } from 'react-icons/io5';

const Navbar = ({ navigateTo, scrollToSection }) => {
  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-logo" onClick={() => scrollToSection?.('hero')}>
          <div className="logo-icon">
            <IoRestaurant className="logo-svg" />
          </div>
          <h1>DrukDine</h1>
        </div>

        {scrollToSection && (
          <div className="navbar-links">
            <button className="navbar-link" type="button" onClick={() => scrollToSection('popular-restaurants')}>Restaurants</button>
            <button className="navbar-link" type="button" onClick={() => scrollToSection('reviews')}>Reviews</button>
            <button className="navbar-link" type="button" onClick={() => scrollToSection('features')}>Features</button>
          </div>
        )}

        <div className="navbar-search">
          <input
            type="text"
            className="search-dropdown"
            placeholder="Search for a Restaurant"
          />
        </div>

        <div className="navbar-buttons">
          <button className="btn btn-signup" onClick={() => navigateTo('signup')}>Sign Up</button>
          <button className="btn btn-login" onClick={() => navigateTo('login')}>Login</button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

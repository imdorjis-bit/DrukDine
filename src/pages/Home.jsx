import React from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import PopularRestaurants from '../components/PopularRestaurants';
import Reviews from '../components/Reviews';
import Features from '../components/Features';
import Footer from '../components/Footer';

const Home = ({ navigateTo }) => {
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="home" id="home">
      <Navbar navigateTo={navigateTo} scrollToSection={scrollToSection} />
      <Hero onBrowse={() => navigateTo('customer')} />

      <PopularRestaurants navigateTo={navigateTo} />

      <section className="about-section">
        <div className="about-container">
          <p className="about-text">
            From the bustling streets of Thimphu<br />
            to the quiet corners of Bumthang,<br />
            DrukDine ensures your table is ready,<br />
            so you can focus on enjoying the flavors of Bhutan.
          </p>
        </div>
      </section>

      <Reviews />
      <Features />
      <Footer navigateTo={navigateTo} />
    </div>
  );
};

export default Home;

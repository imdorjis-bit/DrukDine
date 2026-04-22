import React, { useState } from 'react';

const Hero = ({ onBrowse }) => {
  const images = [
    {
      url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop',
      alt: 'Restaurant Interior'
    },
    {
      url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop',
      alt: 'Fine Dining'
    },
    {
      url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&h=400&fit=crop',
      alt: 'Restaurant Ambiance'
    },
    {
      url: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600&h=400&fit=crop',
      alt: 'Cozy Restaurant'
    }
  ];

  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const handlePrevious = () => {
    setCurrentImageIndex((prevIndex) => 
      prevIndex === 0 ? images.length - 1 : prevIndex - 1
    );
  };

  const handleNext = () => {
    setCurrentImageIndex((prevIndex) => 
      prevIndex === images.length - 1 ? 0 : prevIndex + 1
    );
  };

  return (
    <section id="hero" className="hero">
      <div className="hero-container">
        <div className="hero-content">
          <h1 className="hero-title">MORE THAN JUST<br />RESERVATIONS</h1>
          <p className="hero-description">
            From the peaks of the Himalayas, DrukDine<br />
            delivers smiles with every seat reserved.
          </p>
          {onBrowse && (
            <button className="hero-primary-btn" onClick={onBrowse}>
              Browse Restaurants
            </button>
          )}
        </div>
        
        <div className="hero-image-wrapper">
          <button className="hero-arrow hero-arrow-left" onClick={handlePrevious}>‹</button>
          <div className="hero-image">
            <img 
              src={images[currentImageIndex].url}
              alt={images[currentImageIndex].alt}
            />
          </div>
          <button className="hero-arrow hero-arrow-right" onClick={handleNext}>›</button>
        </div>
      </div>
    </section>
  );
};

export default Hero;

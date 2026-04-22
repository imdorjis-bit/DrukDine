import React, { useState } from 'react';
import { FaStar, FaUser } from 'react-icons/fa';

const Reviews = () => {
  const [currentPage, setCurrentPage] = useState(0);

  const allReviews = [
    // Page 1
    {
      id: 1,
      name: 'Choden',
      location: 'Paro',
      rating: 5,
      text: 'I love how DrukDine connects me to restaurants across different dzongkhags. The design is elegant, the process is straightforward, and I haven\'t had missing a table anymore.',
      avatar: '👤'
    },
    {
      id: 2,
      name: 'Tashi',
      location: 'Bumthang',
      rating: 5,
      text: 'Dining has become more enjoyable and smoother, thanks to DrukDine. The interface is simple, the reservation process is quick, and I love how it reflects Bhutanese hospitality. Highly recommended for anyone who enjoys eating out.',
      avatar: '👤'
    },
    {
      id: 3,
      name: 'Dorji',
      location: 'Phuntsholing',
      rating: 5,
      text: 'It\'s a bridge between diners and restaurants. I feel confident every time I book, and I appreciate how it blends convenience with Bhutanese tradition.',
      avatar: '👤'
    },
    // Page 2
    {
      id: 4,
      name: 'Pema',
      location: 'Thimphu',
      rating: 5,
      text: 'DrukDine has transformed how I plan my dining experiences. The variety of restaurants and ease of booking make it my go-to platform.',
      avatar: '👤'
    },
    {
      id: 5,
      name: 'Sonam',
      location: 'Punakha',
      rating: 4,
      text: 'Great service and user-friendly interface. I can easily find restaurants near me and make reservations without any hassle.',
      avatar: '👤'
    },
    {
      id: 6,
      name: 'Karma',
      location: 'Wangdue',
      rating: 5,
      text: 'Excellent platform for discovering new dining spots. The reservation system is seamless and saves me so much time.',
      avatar: '👤'
    },
    // Page 3
    {
      id: 7,
      name: 'Deki',
      location: 'Trongsa',
      rating: 5,
      text: 'As a food lover, DrukDine has been a blessing. I can explore authentic Bhutanese cuisine across different regions effortlessly.',
      avatar: '👤'
    },
    {
      id: 8,
      name: 'Norbu',
      location: 'Mongar',
      rating: 5,
      text: 'The convenience of booking tables in advance has made my dining experiences stress-free. Highly recommend DrukDine!',
      avatar: '👤'
    },
    {
      id: 9,
      name: 'Yangchen',
      location: 'Samtse',
      rating: 4,
      text: 'Simple, elegant, and efficient. DrukDine makes restaurant reservations a breeze.',
      avatar: '👤'
    },
    // Page 4
    {
      id: 10,
      name: 'Ugyen',
      location: 'Haa',
      rating: 5,
      text: 'I appreciate how DrukDine preserves our cultural values while offering modern convenience. A perfect blend.',
      avatar: '👤'
    },
    {
      id: 11,
      name: 'Tshering',
      location: 'Samdrup Jongkhar',
      rating: 5,
      text: 'Booking through DrukDine is always smooth. The platform is reliable and the restaurants are top-notch.',
      avatar: '👤'
    },
    {
      id: 12,
      name: 'Namgay',
      location: 'Trashigang',
      rating: 5,
      text: 'DrukDine has made exploring eastern Bhutan\'s culinary scene so much easier. Love the variety of options!',
      avatar: '👤'
    },
    // Page 5
    {
      id: 13,
      name: 'Kinley',
      location: 'Dagana',
      rating: 4,
      text: 'Great concept and execution. DrukDine helps me discover hidden gems in Bhutan\'s restaurant scene.',
      avatar: '👤'
    },
    {
      id: 14,
      name: 'Sangay',
      location: 'Zhemgang',
      rating: 5,
      text: 'The best dining reservation platform in Bhutan. Fast, efficient, and always reliable.',
      avatar: '👤'
    },
    {
      id: 15,
      name: 'Lhamo',
      location: 'Gasa',
      rating: 5,
      text: 'Even in remote areas, DrukDine connects me to wonderful dining experiences. Truly appreciate this service!',
      avatar: '👤'
    }
  ];

  const reviewsPerPage = 3;
  const totalPages = Math.ceil(allReviews.length / reviewsPerPage);
  
  const getCurrentReviews = () => {
    const startIndex = currentPage * reviewsPerPage;
    return allReviews.slice(startIndex, startIndex + reviewsPerPage);
  };

  const reviews = getCurrentReviews();

  const renderStars = (rating) => {
    return [...Array(rating)].map((_, index) => <FaStar key={index} />);
  };

  return (
    <section id="reviews" className="reviews">
      <div className="reviews-container">
        <h2 className="reviews-title">Customer experiences with DrukDine</h2>
        <div className="reviews-grid">
          {reviews.map((review) => (
            <div key={review.id} className="review-card">
              <div className="review-rating">
                {renderStars(review.rating)}
              </div>
              <p className="review-text">{review.text}</p>
              <div className="review-author">
                <span className="review-avatar"><FaUser /></span>
                <div className="review-author-info">
                  <span className="review-name">{review.name}</span>
                  <span className="review-location">{review.location}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="review-dots">
          {[...Array(totalPages)].map((_, index) => (
            <span 
              key={index}
              className={`dot ${currentPage === index ? 'active' : ''}`}
              onClick={() => setCurrentPage(index)}
            ></span>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Reviews;

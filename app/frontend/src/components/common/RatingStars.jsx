import React from 'react';
import { Star } from 'lucide-react';

const RatingStars = ({
  rating = 0,
  maxStars = 5,
  size = 16,
  interactive = false,
  onRatingChange = () => {},
}) => {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
      {[...Array(maxStars)].map((_, i) => {
        const starValue = i + 1;
        const isFilled = starValue <= Math.round(rating);

        return (
          <Star
            key={i}
            size={size}
            fill={isFilled ? '#f59e0b' : 'none'}
            color={isFilled ? '#f59e0b' : '#cbd5e1'}
            style={{
              cursor: interactive ? 'pointer' : 'inherit',
              transition: 'transform 0.1s ease',
            }}
            onClick={() => interactive && onRatingChange(starValue)}
          />
        );
      })}
    </div>
  );
};

export default RatingStars;

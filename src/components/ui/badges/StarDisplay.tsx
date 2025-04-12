import React from 'react';

interface StarDisplayProps {
  rating: string | number; // Assuming row.rating can be string or number
}

const StarDisplay: React.FC<StarDisplayProps> = ({ rating }) => {
  return (
    <>
      {[1, 2, 3, 4, 5].map((star) => (
        <button type="button" key={star} style={{ cursor: 'default' }}>
          <svg
            className={`h-5 w-5 transition-colors ${
              Number(rating) >= star ? 'text-yellow-400' : 'text-gray-300'
            }`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.176 3.617a1 1 0 00.95.69h3.8c.969 0 1.371 1.24.588 1.81l-3.073 2.234a1 1 0 00-.364 1.118l1.176 3.617c.3.921-.755 1.688-1.54 1.118l-3.073-2.234a1 1 0 00-1.176 0l-3.073 2.234c-.784.57-1.838-.197-1.539-1.118l1.175-3.617a1 1 0 00-.364-.69L2.535 9.044c-.783-.57-.38-1.81.588-1.81h3.8a1 1 0 00.95-.69l1.176-3.617z" />
          </svg>
        </button>
      ))}
    </>
  );
};

export default StarDisplay;

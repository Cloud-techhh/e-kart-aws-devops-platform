import React, { useState } from 'react';

const ProductImageGallery = ({ images = [] }) => {
  const defaultPlaceholder = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80';
  const validImages = images.length > 0 ? images.map((img) => img.image_url) : [defaultPlaceholder];
  const [selectedImage, setSelectedImage] = useState(validImages[0]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Main Preview */}
      <div
        style={{
          width: '100%',
          paddingTop: '80%',
          position: 'relative',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          backgroundColor: '#fff',
          border: '1px solid var(--border-color)',
        }}
      >
        <img
          src={selectedImage}
          alt="Product preview"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            padding: '1rem',
          }}
          onError={(e) => {
            e.target.src = defaultPlaceholder;
          }}
        />
      </div>

      {/* Thumbnails */}
      {validImages.length > 1 && (
        <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
          {validImages.map((imgUrl, index) => (
            <button
              key={index}
              onClick={() => setSelectedImage(imgUrl)}
              style={{
                width: '70px',
                height: '70px',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                border: `2px solid ${selectedImage === imgUrl ? 'var(--primary)' : 'var(--border-color)'}`,
                padding: 0,
                background: '#fff',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <img
                src={imgUrl}
                alt={`Thumbnail ${index + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => {
                  e.target.src = defaultPlaceholder;
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductImageGallery;

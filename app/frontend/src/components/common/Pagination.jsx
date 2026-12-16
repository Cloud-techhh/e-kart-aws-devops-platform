import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.5rem',
        marginTop: '2.5rem',
      }}
    >
      <button
        className="btn btn-secondary btn-sm"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        style={{ padding: '0.5rem 0.6rem' }}
      >
        <ChevronLeft size={16} />
      </button>

      {pages.map((p) => {
        // Show window around current page
        if (
          p === 1 ||
          p === totalPages ||
          (p >= currentPage - 1 && p <= currentPage + 1)
        ) {
          return (
            <button
              key={p}
              className={`btn btn-sm ${p === currentPage ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onPageChange(p)}
              style={{ minWidth: '36px', height: '36px' }}
            >
              {p}
            </button>
          );
        } else if (p === currentPage - 2 || p === currentPage + 2) {
          return (
            <span key={p} style={{ color: 'var(--text-muted)' }}>
              ...
            </span>
          );
        }
        return null;
      })}

      <button
        className="btn btn-secondary btn-sm"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        style={{ padding: '0.5rem 0.6rem' }}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
};

export default Pagination;

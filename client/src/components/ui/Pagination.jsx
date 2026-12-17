import { forwardRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = forwardRef(({ currentPage, totalPages, onPageChange, showPageNumbers = true, maxPageNumbers = 5, className = '' }, ref) => {
  if (totalPages <= 1) return null;

  const pages = [];
  const half = Math.floor(maxPageNumbers / 2);

  let start = Math.max(1, currentPage - half);
  let end = Math.min(totalPages, start + maxPageNumbers - 1);

  if (end - start + 1 < maxPageNumbers) {
    start = Math.max(1, end - maxPageNumbers + 1);
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return (
    <nav ref={ref} className={`flex items-center justify-center gap-1 ${className}`} aria-label="Pagination">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="p-2 rounded-lg text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-95"
        aria-label="Previous page"
        aria-disabled={currentPage === 1}
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {showPageNumbers && (
        <div className="flex items-center gap-1">
          {start > 1 && (
            <>
              <button
                onClick={() => onPageChange(1)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 active:scale-95 ${
                  currentPage === 1
                    ? 'bg-white dark:bg-[#160C0F] text-[#8F0417] dark:text-[#FFE8EB] border border-primary-200/80 dark:border-primary-800/60'
                    : 'text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/40'
                }`}
                aria-label="Page 1"
                aria-current={currentPage === 1 ? 'page' : undefined}
              >
                1
              </button>
              {start > 2 && (
                <span className="px-2 text-gray-400">...</span>
              )}
            </>
          )}

          {pages.map((page) => (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 active:scale-95 ${
                currentPage === page
                  ? 'bg-white dark:bg-[#160C0F] text-[#8F0417] dark:text-[#FFE8EB] border border-primary-200/80 dark:border-primary-800/60'
                  : 'text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/40'
              }`}
              aria-label={`Page ${page}`}
              aria-current={currentPage === page ? 'page' : undefined}
            >
              {page}
            </button>
          ))}

          {end < totalPages && (
            <>
              {end < totalPages - 1 && (
                <span className="px-2 text-gray-400">...</span>
              )}
              <button
                onClick={() => onPageChange(totalPages)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 active:scale-95 ${
                  currentPage === totalPages
                    ? 'bg-white dark:bg-[#160C0F] text-[#8F0417] dark:text-[#FFE8EB] border border-primary-200/80 dark:border-primary-800/60'
                    : 'text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/40'
                }`}
                aria-label={`Page ${totalPages}`}
                aria-current={currentPage === totalPages ? 'page' : undefined}
              >
                {totalPages}
              </button>
            </>
          )}
        </div>
      )}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="p-2 rounded-lg text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-95"
        aria-label="Next page"
        aria-disabled={currentPage === totalPages}
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </nav>
  );
});

Pagination.displayName = 'Pagination';

export default Pagination;
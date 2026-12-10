import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

interface PaginationControlProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  className?: string;
}

export const PaginationControl: React.FC<PaginationControlProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize = 20,
  className = '',
}) => {
  const { language } = useLanguage();
  const isRTL = language === 'Ar';

  if (totalPages <= 1) return null;

  // Generate page numbers to display with smart windowing
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, currentPage - 1);
      let end = Math.min(totalPages, currentPage + 1);

      if (currentPage <= 2) {
        start = 1;
        end = 3;
      } else if (currentPage >= totalPages - 1) {
        start = totalPages - 2;
        end = totalPages;
      }

      if (start > 1) {
        pages.push(1);
        if (start > 2) pages.push('...');
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (end < totalPages) {
        if (end < totalPages - 1) pages.push('...');
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems || currentPage * pageSize);

  const PrevIcon = isRTL ? ChevronRight : ChevronLeft;
  const NextIcon = isRTL ? ChevronLeft : ChevronRight;

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-border/30 text-xs sm:text-sm select-none ${className}`}>
      {/* Information text */}
      <div className="text-muted-foreground font-medium order-2 sm:order-1">
        {totalItems !== undefined ? (
          isRTL ? (
            <span>
              عرض <strong className="text-foreground">{startItem} - {endItem}</strong> من أصل <strong className="text-foreground">{totalItems}</strong> عنصر
            </span>
          ) : (
            <span>
              Showing <strong className="text-foreground">{startItem} - {endItem}</strong> of <strong className="text-foreground">{totalItems}</strong> items
            </span>
          )
        ) : (
          isRTL ? (
            <span>الصفحة <strong className="text-foreground">{currentPage}</strong> من <strong className="text-foreground">{totalPages}</strong></span>
          ) : (
            <span>Page <strong className="text-foreground">{currentPage}</strong> of <strong className="text-foreground">{totalPages}</strong></span>
          )
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center gap-1.5 order-1 sm:order-2">
        <Button
          variant="outline"
          size="icon"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl border-border/40 hover:bg-primary/10 hover:text-primary transition-all disabled:opacity-30"
          title={isRTL ? 'الصفحة السابقة' : 'Previous page'}
        >
          <PrevIcon className="w-4 h-4" />
        </Button>

        {/* Number Buttons */}
        <div className="flex items-center gap-1 px-1">
          {getPageNumbers().map((p, idx) => {
            if (p === '...') {
              return (
                <span key={`dots-${idx}`} className="px-1 text-muted-foreground">
                  ...
                </span>
              );
            }
            const pageNum = Number(p);
            const isActive = pageNum === currentPage;
            return (
              <Button
                key={pageNum}
                variant={isActive ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onPageChange(pageNum)}
                className={`h-8 min-w-[32px] sm:h-9 sm:min-w-[36px] px-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/30'
                    : 'text-muted-foreground hover:text-foreground hover:bg-primary/10'
                }`}
              >
                {pageNum}
              </Button>
            );
          })}
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl border-border/40 hover:bg-primary/10 hover:text-primary transition-all disabled:opacity-30"
          title={isRTL ? 'الصفحة التالية' : 'Next page'}
        >
          <NextIcon className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

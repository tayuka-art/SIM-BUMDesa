import { useState, useEffect, useMemo } from 'react';

export function usePagination<T>(items: T[] = [], pageSize: number = 50) {
  const [currentPage, setCurrentPage] = useState<number>(1);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  // Reset to page 1 if search/filter reduces the number of items
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [items.length, totalPages, currentPage]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, currentPage, pageSize]);

  const startItem = items.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, items.length);

  return {
    currentPage,
    setCurrentPage,
    totalPages,
    totalItems: items.length,
    pageSize,
    startItem,
    endItem,
    paginatedItems
  };
}

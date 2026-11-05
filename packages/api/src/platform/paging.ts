interface PageRequest {
  page: number;
  pageSize: number;
}

export function locatePage(total: number, { page, pageSize }: PageRequest) {
  const totalPages = Math.ceil(total / pageSize);

  return {
    page: Math.min(page, Math.max(totalPages, 1)),
    pageSize,
    total,
    totalPages,
  };
}

export function pageRange({ page, pageSize }: PageRequest) {
  return { limit: pageSize, offset: (page - 1) * pageSize };
}

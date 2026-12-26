exports.page = q => {
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 20, 1), 50);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  return { limit, skip: (page - 1) * limit };
};

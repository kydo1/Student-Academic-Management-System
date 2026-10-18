const toDateOnly = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value;
  return new Date(`${value}T00:00:00.000Z`);
};

const formatDateOnly = (value) => {
  if (!value) return null;
  return new Date(value).toISOString().slice(0, 10);
};

module.exports = { toDateOnly, formatDateOnly };

const { Prisma } = require('@prisma/client');

const toNumberOrNull = (value) => {
  if (value === null || value === undefined) return null;
  return Number(value);
};

const serialize = (value) => {
  if (value === null || value === undefined) return value;
  if (value instanceof Prisma.Decimal) return Number(value);
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(serialize);
  if (typeof value === 'object') {
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      if (key === 'passwordHash') continue;
      result[key] = serialize(item);
    }
    return result;
  }
  return value;
};

module.exports = { serialize, toNumberOrNull };

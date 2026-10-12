const asPlainObject = (value) => {
  if (!value) return {};
  if (typeof value.toJSON === "function") return value.toJSON();
  if (typeof value.toObject === "function") return value.toObject();
  return value;
};

const compact = (object) => Object.fromEntries(
  Object.entries(object).filter(([, value]) => value !== undefined)
);

const asId = (value) => {
  if (value === undefined || value === null) return undefined;
  return String(value);
};

const asIsoDate = (value) => {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

const roleNameOf = (source) => {
  const data = asPlainObject(source);
  return data.role || data.roleName || data.Group?.name || data.group?.name;
};

module.exports = { asPlainObject, compact, asId, asIsoDate, roleNameOf };

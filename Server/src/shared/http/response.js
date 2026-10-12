const success = (res, data, options = {}) => {
  const { status = 200, meta, message } = options;
  const body = { data };

  if (meta !== undefined) body.meta = meta;
  if (message !== undefined) body.message = message;

  return res.status(status).json(body);
};

const failure = (res, options = {}) => {
  const {
    status = 500,
    code = "INTERNAL_SERVER_ERROR",
    message = "Đã xảy ra lỗi máy chủ",
    details,
  } = options;

  const error = { code, message };
  if (details !== undefined) error.details = details;

  return res.status(status).json({ error });
};

module.exports = { success, failure };

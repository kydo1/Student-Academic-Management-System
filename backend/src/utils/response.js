const sendSuccess = (res, data, statusCode = 200, pagination) => {
  const body = { success: true, data };
  if (pagination) body.pagination = pagination;
  return res.status(statusCode).json(body);
};

const sendCreated = (res, data) => sendSuccess(res, data, 201);

const sendNoContent = (res) => res.status(204).send();

module.exports = { sendSuccess, sendCreated, sendNoContent };

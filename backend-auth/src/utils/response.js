const successResponse = (res, statusCode, intOpCode, data) => {
  return res.status(statusCode).json({
    statusCode,
    intOpCode,
    data
  });
};

const errorResponse = (res, statusCode, intOpCode, message, errors = null) => {
  return res.status(statusCode).json({
    statusCode,
    intOpCode,
    data: {
      message,
      errors
    }
  });
};

module.exports = {
  successResponse,
  errorResponse
};
const successResponse = (reply, statusCode, intOpCode, data) => {
  return reply.code(statusCode).send({
    statusCode,
    intOpCode,
    data
  });
};

const errorResponse = (reply, statusCode, intOpCode, message, errors = null) => {
  return reply.code(statusCode).send({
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
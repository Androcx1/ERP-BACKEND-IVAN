module.exports = async function (request, reply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    return reply.code(401).send({
      statusCode: 401,
      intOpCode: 'AUTH_INVALID_TOKEN',
      data: {
        message: 'Token inválido o no autorizado',
        errors: null
      }
    });
  }
};
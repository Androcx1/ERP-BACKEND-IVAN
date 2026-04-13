const jwt = require('jsonwebtoken');
const { errorResponse } = require('../utils/response');

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];

    if (!authHeader) {
      return errorResponse(
        res,
        401,
        'AUTH_TOKEN_MISSING',
        'Token no proporcionado'
      );
    }

    const token = authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return errorResponse(
        res,
        401,
        'AUTH_TOKEN_INVALID',
        'Token inválido'
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;

    next();
  } catch (error) {
    return errorResponse(
      res,
      401,
      'AUTH_TOKEN_INVALID',
      'Token inválido o expirado'
    );
  }
};

module.exports = authMiddleware;
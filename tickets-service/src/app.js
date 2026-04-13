const Fastify = require('fastify');
const cors = require('@fastify/cors');
const jwt = require('@fastify/jwt');
const ticketRoutes = require('./routes/ticket.routes');

const buildApp = async () => {
  const app = Fastify({
    logger: true
  });

  await app.register(cors);

  await app.register(jwt, {
    secret: process.env.JWT_SECRET
  });

  app.get('/', async () => {
    return { message: 'Tickets service funcionando 🚀' };
  });

  await app.register(ticketRoutes, { prefix: '/api' });

  return app;
};

module.exports = buildApp;
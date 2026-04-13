const Fastify = require('fastify');
const cors = require('@fastify/cors');
const proxy = require('@fastify/http-proxy');

const buildApp = async () => {
  const app = Fastify({
    logger: true
  });

  await app.register(cors, {
    origin: 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  });

  app.get('/', async () => {
    return {
      message: 'API Gateway funcionando 🚀'
    };
  });

  // Proxy para auth, users y groups
  await app.register(proxy, {
    upstream: process.env.AUTH_SERVICE_URL,
    prefix: '/api/auth',
    rewritePrefix: '/api/auth'
  });

  await app.register(proxy, {
    upstream: process.env.AUTH_SERVICE_URL,
    prefix: '/api/users',
    rewritePrefix: '/api/users'
  });

  await app.register(proxy, {
    upstream: process.env.AUTH_SERVICE_URL,
    prefix: '/api/groups',
    rewritePrefix: '/api/groups'
  });

  // Proxy para tickets
  await app.register(proxy, {
    upstream: process.env.TICKETS_SERVICE_URL,
    prefix: '/api/tickets',
    rewritePrefix: '/api/tickets'
  });

  return app;
};

module.exports = buildApp;
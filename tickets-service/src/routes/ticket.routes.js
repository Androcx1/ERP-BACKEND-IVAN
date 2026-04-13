const auth = require('../middlewares/auth');
const {
  createTicket,
  getTicketsByGroup,
  getTicketById,
  updateTicket,
  updateTicketStatus,
  assignTicket,
  deleteTicket,
  getTicketHistory
} = require('../controllers/ticket.controller');
const { createTicketSchema } = require('../schemas/ticket.schema');

async function ticketRoutes(fastify) {
  fastify.post('/tickets', {
    preHandler: auth,
    schema: createTicketSchema
  }, createTicket);

  fastify.get('/tickets/group/:groupId', {
    preHandler: auth
  }, getTicketsByGroup);

  fastify.get('/tickets/:id', {
    preHandler: auth
  }, getTicketById);

  fastify.put('/tickets/:id', {
    preHandler: auth
  }, updateTicket);

  fastify.put('/tickets/:id/status', {
    preHandler: auth
  }, updateTicketStatus);

  fastify.put('/tickets/:id/assign', {
    preHandler: auth
  }, assignTicket);

  fastify.delete('/tickets/:id', {
    preHandler: auth
  }, deleteTicket);

  fastify.get('/tickets/:id/history', {
    preHandler: auth
  }, getTicketHistory);
}

module.exports = ticketRoutes;
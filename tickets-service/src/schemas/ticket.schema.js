const createTicketSchema = {
  body: {
    type: 'object',
    required: ['grupo_id', 'titulo', 'estado_id', 'prioridad_id'],
    properties: {
      grupo_id: { type: 'string' },
      titulo: { type: 'string', minLength: 3, maxLength: 200 },
      descripcion: { type: ['string', 'null'] },
      asignado_id: { type: ['string', 'null'] },
      estado_id: { type: 'string' },
      prioridad_id: { type: 'string' },
      fecha_final: { type: ['string', 'null'], format: 'date-time' }
    }
  }
};

module.exports = {
  createTicketSchema
};
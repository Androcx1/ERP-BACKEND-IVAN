const pool = require('../config/db');
const { successResponse, errorResponse } = require('../utils/response');

const createTicket = async (request, reply) => {
  try {
    const {
      grupo_id,
      titulo,
      descripcion,
      asignado_id,
      estado_id,
      prioridad_id,
      fecha_final
    } = request.body;

    const autor_id = request.user.id;

    const grupoResult = await pool.query(
      `
      SELECT id
      FROM grupos
      WHERE id = $1
      LIMIT 1
      `,
      [grupo_id]
    );

    if (grupoResult.rows.length === 0) {
      return errorResponse(reply, 404, 'GROUP_NOT_FOUND', 'Grupo no encontrado');
    }

    const estadoResult = await pool.query(
      `
      SELECT id
      FROM estados
      WHERE id = $1
      LIMIT 1
      `,
      [estado_id]
    );

    if (estadoResult.rows.length === 0) {
      return errorResponse(reply, 404, 'STATE_NOT_FOUND', 'Estado no encontrado');
    }

    const prioridadResult = await pool.query(
      `
      SELECT id
      FROM prioridades
      WHERE id = $1
      LIMIT 1
      `,
      [prioridad_id]
    );

    if (prioridadResult.rows.length === 0) {
      return errorResponse(reply, 404, 'PRIORITY_NOT_FOUND', 'Prioridad no encontrada');
    }

    if (asignado_id) {
      const usuarioResult = await pool.query(
        `
        SELECT id
        FROM usuarios
        WHERE id = $1
        LIMIT 1
        `,
        [asignado_id]
      );

      if (usuarioResult.rows.length === 0) {
        return errorResponse(reply, 404, 'USER_NOT_FOUND', 'Usuario asignado no encontrado');
      }
    }

    const result = await pool.query(
      `
      INSERT INTO tickets (
        grupo_id,
        titulo,
        descripcion,
        autor_id,
        asignado_id,
        estado_id,
        prioridad_id,
        fecha_final
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING
        id,
        grupo_id,
        titulo,
        descripcion,
        autor_id,
        asignado_id,
        estado_id,
        prioridad_id,
        creado_en,
        actualizado_en,
        fecha_final
      `,
      [
        grupo_id,
        titulo,
        descripcion || null,
        autor_id,
        asignado_id || null,
        estado_id,
        prioridad_id,
        fecha_final || null
      ]
    );

    const newTicket = result.rows[0];

    await pool.query(
      `
      INSERT INTO historial_tickets (
        ticket_id,
        usuario_id,
        accion,
        detalles
      )
      VALUES ($1, $2, $3, $4)
      `,
      [
        newTicket.id,
        autor_id,
        'TICKET_CREATED',
        JSON.stringify({
          titulo: newTicket.titulo,
          grupo_id: newTicket.grupo_id,
          estado_id: newTicket.estado_id,
          prioridad_id: newTicket.prioridad_id,
          asignado_id: newTicket.asignado_id
        })
      ]
    );

    return successResponse(reply, 201, 'TICKET_CREATE_OK', newTicket);
  } catch (error) {
    request.log.error(error);
    return errorResponse(reply, 500, 'INTERNAL_SERVER_ERROR', 'Error interno al crear ticket');
  }
};

const getTicketsByGroup = async (request, reply) => {
  try {
    const { groupId } = request.params;

    const result = await pool.query(
      `
      SELECT
        t.id,
        t.grupo_id,
        t.titulo,
        t.descripcion,
        t.autor_id,
        t.asignado_id,
        t.estado_id,
        t.prioridad_id,
        t.creado_en,
        t.actualizado_en,
        t.fecha_final
      FROM tickets t
      WHERE t.grupo_id = $1
      ORDER BY t.creado_en DESC
      `,
      [groupId]
    );

    return successResponse(reply, 200, 'TICKET_LIST_BY_GROUP_OK', result.rows);
  } catch (error) {
    request.log.error(error);
    return errorResponse(reply, 500, 'INTERNAL_SERVER_ERROR', 'Error interno al listar tickets');
  }
};

const getTicketById = async (request, reply) => {
  try {
    const { id } = request.params;

    const result = await pool.query(
      `
      SELECT
        t.id,
        t.grupo_id,
        t.titulo,
        t.descripcion,
        t.autor_id,
        t.asignado_id,
        t.estado_id,
        t.prioridad_id,
        t.creado_en,
        t.actualizado_en,
        t.fecha_final
      FROM tickets t
      WHERE t.id = $1
      LIMIT 1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return errorResponse(reply, 404, 'TICKET_NOT_FOUND', 'Ticket no encontrado');
    }

    return successResponse(reply, 200, 'TICKET_GET_OK', result.rows[0]);
  } catch (error) {
    request.log.error(error);
    return errorResponse(reply, 500, 'INTERNAL_SERVER_ERROR', 'Error interno al obtener ticket');
  }
};

const updateTicket = async (request, reply) => {
  try {
    const { id } = request.params;
    const {
      titulo,
      descripcion,
      asignado_id,
      estado_id,
      prioridad_id,
      fecha_final
    } = request.body;

    const userId = request.user.id;

    const ticketResult = await pool.query(
      `
      SELECT id, titulo, descripcion, asignado_id, estado_id, prioridad_id, fecha_final
      FROM tickets
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (ticketResult.rows.length === 0) {
      return errorResponse(reply, 404, 'TICKET_NOT_FOUND', 'Ticket no encontrado');
    }

    const ticket = ticketResult.rows[0];

    if (estado_id) {
      const estadoResult = await pool.query(
        `
        SELECT id
        FROM estados
        WHERE id = $1
        LIMIT 1
        `,
        [estado_id]
      );

      if (estadoResult.rows.length === 0) {
        return errorResponse(reply, 404, 'STATE_NOT_FOUND', 'Estado no encontrado');
      }
    }

    if (prioridad_id) {
      const prioridadResult = await pool.query(
        `
        SELECT id
        FROM prioridades
        WHERE id = $1
        LIMIT 1
        `,
        [prioridad_id]
      );

      if (prioridadResult.rows.length === 0) {
        return errorResponse(reply, 404, 'PRIORITY_NOT_FOUND', 'Prioridad no encontrada');
      }
    }

    if (asignado_id) {
      const usuarioResult = await pool.query(
        `
        SELECT id
        FROM usuarios
        WHERE id = $1
        LIMIT 1
        `,
        [asignado_id]
      );

      if (usuarioResult.rows.length === 0) {
        return errorResponse(reply, 404, 'USER_NOT_FOUND', 'Usuario asignado no encontrado');
      }
    }

    const result = await pool.query(
      `
      UPDATE tickets
      SET titulo = $1,
          descripcion = $2,
          asignado_id = $3,
          estado_id = $4,
          prioridad_id = $5,
          fecha_final = $6,
          actualizado_en = now()
      WHERE id = $7
      RETURNING
        id,
        grupo_id,
        titulo,
        descripcion,
        autor_id,
        asignado_id,
        estado_id,
        prioridad_id,
        creado_en,
        actualizado_en,
        fecha_final
      `,
      [
        titulo ?? ticket.titulo,
        descripcion ?? ticket.descripcion,
        asignado_id !== undefined ? asignado_id : ticket.asignado_id,
        estado_id ?? ticket.estado_id,
        prioridad_id ?? ticket.prioridad_id,
        fecha_final !== undefined ? fecha_final : ticket.fecha_final,
        id
      ]
    );

    const updatedTicket = result.rows[0];

    await pool.query(
      `
      INSERT INTO historial_tickets (
        ticket_id,
        usuario_id,
        accion,
        detalles
      )
      VALUES ($1, $2, $3, $4)
      `,
      [
        id,
        userId,
        'TICKET_UPDATED',
        JSON.stringify({
          titulo_anterior: ticket.titulo,
          titulo_nuevo: updatedTicket.titulo,
          descripcion_anterior: ticket.descripcion,
          descripcion_nueva: updatedTicket.descripcion,
          asignado_anterior_id: ticket.asignado_id,
          asignado_nuevo_id: updatedTicket.asignado_id,
          estado_anterior_id: ticket.estado_id,
          estado_nuevo_id: updatedTicket.estado_id,
          prioridad_anterior_id: ticket.prioridad_id,
          prioridad_nueva_id: updatedTicket.prioridad_id,
          fecha_final_anterior: ticket.fecha_final,
          fecha_final_nueva: updatedTicket.fecha_final
        })
      ]
    );

    return successResponse(reply, 200, 'TICKET_UPDATED_OK', updatedTicket);
  } catch (error) {
    request.log.error(error);
    return errorResponse(reply, 500, 'INTERNAL_SERVER_ERROR', 'Error al actualizar ticket');
  }
};

const updateTicketStatus = async (request, reply) => {
  try {
    const { id } = request.params;
    const { estado_id } = request.body;
    const userId = request.user.id;

    const ticketResult = await pool.query(
      `
      SELECT id, asignado_id, estado_id
      FROM tickets
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (ticketResult.rows.length === 0) {
      return errorResponse(reply, 404, 'TICKET_NOT_FOUND', 'Ticket no encontrado');
    }

    const ticket = ticketResult.rows[0];

    if (ticket.asignado_id !== userId) {
      return errorResponse(
        reply,
        403,
        'FORBIDDEN',
        'No puedes mover este ticket'
      );
    }

    const estadoResult = await pool.query(
      `
      SELECT id FROM estados WHERE id = $1 LIMIT 1
      `,
      [estado_id]
    );

    if (estadoResult.rows.length === 0) {
      return errorResponse(reply, 404, 'STATE_NOT_FOUND', 'Estado no encontrado');
    }

    const previousStateId = ticket.estado_id;

    const result = await pool.query(
      `
      UPDATE tickets
      SET estado_id = $1,
          actualizado_en = now()
      WHERE id = $2
      RETURNING id, estado_id, actualizado_en
      `,
      [estado_id, id]
    );

    const updatedTicket = result.rows[0];

    await pool.query(
      `
      INSERT INTO historial_tickets (
        ticket_id,
        usuario_id,
        accion,
        detalles
      )
      VALUES ($1, $2, $3, $4)
      `,
      [
        id,
        userId,
        'STATUS_CHANGED',
        JSON.stringify({
          estado_anterior_id: previousStateId,
          estado_nuevo_id: estado_id
        })
      ]
    );

    return successResponse(reply, 200, 'TICKET_STATUS_UPDATED', updatedTicket);
  } catch (error) {
    request.log.error(error);
    return errorResponse(reply, 500, 'INTERNAL_SERVER_ERROR', 'Error al actualizar estado');
  }
};

const assignTicket = async (request, reply) => {
  try {
    const { id } = request.params;
    const { asignado_id } = request.body;

    const ticketResult = await pool.query(
      `
      SELECT id
      FROM tickets
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (ticketResult.rows.length === 0) {
      return errorResponse(reply, 404, 'TICKET_NOT_FOUND', 'Ticket no encontrado');
    }

    const userResult = await pool.query(
      `
      SELECT id
      FROM usuarios
      WHERE id = $1
      LIMIT 1
      `,
      [asignado_id]
    );

    if (userResult.rows.length === 0) {
      return errorResponse(reply, 404, 'USER_NOT_FOUND', 'Usuario no encontrado');
    }

    const result = await pool.query(
      `
      UPDATE tickets
      SET asignado_id = $1,
          actualizado_en = now()
      WHERE id = $2
      RETURNING id, asignado_id, actualizado_en
      `,
      [asignado_id, id]
    );

    const updatedTicket = result.rows[0];

    await pool.query(
      `
      INSERT INTO historial_tickets (
        ticket_id,
        usuario_id,
        accion,
        detalles
      )
      VALUES ($1, $2, $3, $4)
      `,
      [
        id,
        request.user.id,
        'TICKET_ASSIGNED',
        JSON.stringify({
          asignado_id
        })
      ]
    );

    return successResponse(reply, 200, 'TICKET_ASSIGNED_OK', updatedTicket);
  } catch (error) {
    request.log.error(error);
    return errorResponse(reply, 500, 'INTERNAL_SERVER_ERROR', 'Error al asignar ticket');
  }
};

const deleteTicket = async (request, reply) => {
  try {
    const { id } = request.params;
    const userId = request.user.id;

    const ticketResult = await pool.query(
      `
      SELECT id, titulo
      FROM tickets
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (ticketResult.rows.length === 0) {
      return errorResponse(reply, 404, 'TICKET_NOT_FOUND', 'Ticket no encontrado');
    }

    const ticket = ticketResult.rows[0];

    await pool.query(
      `
      INSERT INTO historial_tickets (
        ticket_id,
        usuario_id,
        accion,
        detalles
      )
      VALUES ($1, $2, $3, $4)
      `,
      [
        id,
        userId,
        'TICKET_DELETED',
        JSON.stringify({
          titulo: ticket.titulo
        })
      ]
    );

    await pool.query(
      `
      DELETE FROM tickets
      WHERE id = $1
      `,
      [id]
    );

    return successResponse(reply, 200, 'TICKET_DELETED_OK', {
      id
    });
  } catch (error) {
    request.log.error(error);
    return errorResponse(reply, 500, 'INTERNAL_SERVER_ERROR', 'Error al eliminar ticket');
  }
};

const getTicketHistory = async (request, reply) => {
  try {
    const { id } = request.params;

    const ticketResult = await pool.query(
      `
      SELECT id
      FROM tickets
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (ticketResult.rows.length === 0) {
      return errorResponse(reply, 404, 'TICKET_NOT_FOUND', 'Ticket no encontrado');
    }

    const result = await pool.query(
      `
      SELECT
        h.id,
        h.ticket_id,
        h.usuario_id,
        COALESCE(u.nombre_completo, u.username, u.email) AS usuario_nombre,
        h.accion,
        h.detalles,
        h.creado_en
      FROM historial_tickets h
      LEFT JOIN usuarios u ON u.id = h.usuario_id
      WHERE h.ticket_id = $1
      ORDER BY h.creado_en DESC
      `,
      [id]
    );

    const historyRows = result.rows;

    const enrichedHistory = await Promise.all(
      historyRows.map(async (item) => {
        let detalles = item.detalles;

        if (typeof detalles === 'string') {
          try {
            detalles = JSON.parse(detalles);
          } catch {
            detalles = { raw: detalles };
          }
        }

        if (!detalles || typeof detalles !== 'object') {
          detalles = {};
        }

        // Resolver estados
        if (detalles.estado_anterior_id) {
          const estadoAnteriorResult = await pool.query(
            `SELECT nombre FROM estados WHERE id = $1 LIMIT 1`,
            [detalles.estado_anterior_id]
          );
          detalles.estado_anterior_nombre =
            estadoAnteriorResult.rows[0]?.nombre ?? detalles.estado_anterior_id;
        }

        if (detalles.estado_nuevo_id) {
          const estadoNuevoResult = await pool.query(
            `SELECT nombre FROM estados WHERE id = $1 LIMIT 1`,
            [detalles.estado_nuevo_id]
          );
          detalles.estado_nuevo_nombre =
            estadoNuevoResult.rows[0]?.nombre ?? detalles.estado_nuevo_id;
        }

        // Resolver prioridad
        if (detalles.prioridad_anterior_id) {
          const prioridadAnteriorResult = await pool.query(
            `SELECT nombre FROM prioridades WHERE id = $1 LIMIT 1`,
            [detalles.prioridad_anterior_id]
          );
          detalles.prioridad_anterior_nombre =
            prioridadAnteriorResult.rows[0]?.nombre ?? detalles.prioridad_anterior_id;
        }

        if (detalles.prioridad_nueva_id) {
          const prioridadNuevaResult = await pool.query(
            `SELECT nombre FROM prioridades WHERE id = $1 LIMIT 1`,
            [detalles.prioridad_nueva_id]
          );
          detalles.prioridad_nueva_nombre =
            prioridadNuevaResult.rows[0]?.nombre ?? detalles.prioridad_nueva_id;
        }

        // Resolver asignado
        if (detalles.asignado_id) {
          const asignadoResult = await pool.query(
            `
            SELECT COALESCE(nombre_completo, username, email) AS nombre
            FROM usuarios
            WHERE id = $1
            LIMIT 1
            `,
            [detalles.asignado_id]
          );
          detalles.asignado_nombre =
            asignadoResult.rows[0]?.nombre ?? detalles.asignado_id;
        }

        if (detalles.asignado_anterior_id) {
          const asignadoAnteriorResult = await pool.query(
            `
            SELECT COALESCE(nombre_completo, username, email) AS nombre
            FROM usuarios
            WHERE id = $1
            LIMIT 1
            `,
            [detalles.asignado_anterior_id]
          );
          detalles.asignado_anterior_nombre =
            asignadoAnteriorResult.rows[0]?.nombre ?? detalles.asignado_anterior_id;
        }

        if (detalles.asignado_nuevo_id) {
          const asignadoNuevoResult = await pool.query(
            `
            SELECT COALESCE(nombre_completo, username, email) AS nombre
            FROM usuarios
            WHERE id = $1
            LIMIT 1
            `,
            [detalles.asignado_nuevo_id]
          );
          detalles.asignado_nuevo_nombre =
            asignadoNuevoResult.rows[0]?.nombre ?? detalles.asignado_nuevo_id;
        }

        return {
          ...item,
          usuario: item.usuario_nombre || item.usuario_id,
          detalles
        };
      })
    );

    return successResponse(reply, 200, 'TICKET_HISTORY_OK', enrichedHistory);
  } catch (error) {
    request.log.error(error);
    return errorResponse(reply, 500, 'INTERNAL_SERVER_ERROR', 'Error al obtener historial del ticket');
  }
};

module.exports = {
  createTicket,
  getTicketsByGroup,
  getTicketById,
  updateTicket,
  updateTicketStatus,
  assignTicket,
  deleteTicket,
  getTicketHistory
};
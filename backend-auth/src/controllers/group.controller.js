const pool = require('../config/db');
const { successResponse, errorResponse } = require('../utils/response');

const createGroup = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;
    const creador_id = req.user.id;

    const groupExists = await pool.query(
      `
      SELECT id
      FROM grupos
      WHERE LOWER(nombre) = LOWER($1)
      LIMIT 1
      `,
      [nombre]
    );

    if (groupExists.rows.length > 0) {
      return errorResponse(
        res,
        409,
        'GROUP_ALREADY_EXISTS',
        'Ya existe un grupo con ese nombre'
      );
    }

    const result = await pool.query(
      `
      INSERT INTO grupos (nombre, descripcion, creador_id)
      VALUES ($1, $2, $3)
      RETURNING id, nombre, descripcion, creador_id, creado_en, actualizado_en
      `,
      [nombre, descripcion || null, creador_id]
    );

    return successResponse(res, 201, 'GROUP_CREATE_OK', result.rows[0]);
  } catch (error) {
    console.error('Error en createGroup:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al crear grupo'
    );
  }
};

const getGroups = async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT id, nombre, descripcion, creador_id, creado_en, actualizado_en
      FROM grupos
      ORDER BY creado_en DESC
      `
    );

    return successResponse(res, 200, 'GROUP_LIST_OK', result.rows);
  } catch (error) {
    console.error('Error en getGroups:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al listar grupos'
    );
  }
};

const getGroupById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT id, nombre, descripcion, creador_id, creado_en, actualizado_en
      FROM grupos
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'GROUP_NOT_FOUND',
        'Grupo no encontrado'
      );
    }

    return successResponse(res, 200, 'GROUP_GET_OK', result.rows[0]);
  } catch (error) {
    console.error('Error en getGroupById:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al obtener grupo'
    );
  }
};

const updateGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;

    const groupResult = await pool.query(
      `
      SELECT id
      FROM grupos
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (groupResult.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'GROUP_NOT_FOUND',
        'Grupo no encontrado'
      );
    }

    if (nombre) {
      const duplicateResult = await pool.query(
        `
        SELECT id
        FROM grupos
        WHERE id <> $1
          AND LOWER(nombre) = LOWER($2)
        LIMIT 1
        `,
        [id, nombre]
      );

      if (duplicateResult.rows.length > 0) {
        return errorResponse(
          res,
          409,
          'GROUP_ALREADY_EXISTS',
          'Ya existe otro grupo con ese nombre'
        );
      }
    }

    const result = await pool.query(
      `
      UPDATE grupos
      SET
        nombre = COALESCE($1, nombre),
        descripcion = COALESCE($2, descripcion),
        actualizado_en = now()
      WHERE id = $3
      RETURNING id, nombre, descripcion, creador_id, creado_en, actualizado_en
      `,
      [nombre ?? null, descripcion ?? null, id]
    );

    return successResponse(res, 200, 'GROUP_UPDATE_OK', result.rows[0]);
  } catch (error) {
    console.error('Error en updateGroup:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al actualizar grupo'
    );
  }
};

const deleteGroup = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      DELETE FROM grupos
      WHERE id = $1
      RETURNING id, nombre
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'GROUP_NOT_FOUND',
        'Grupo no encontrado'
      );
    }

    return successResponse(res, 200, 'GROUP_DELETE_OK', {
      message: 'Grupo eliminado correctamente',
      group: result.rows[0]
    });
  } catch (error) {
    console.error('Error en deleteGroup:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al eliminar grupo'
    );
  }
};

const addMember = async (req, res) => {
  try {
    const { id } = req.params; // grupo_id
    const { userId } = req.body;

    const group = await pool.query(
      `
      SELECT id
      FROM grupos
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (group.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'GROUP_NOT_FOUND',
        'Grupo no encontrado'
      );
    }

    const user = await pool.query(
      `
      SELECT id
      FROM usuarios
      WHERE id = $1
      LIMIT 1
      `,
      [userId]
    );

    if (user.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'USER_NOT_FOUND',
        'Usuario no encontrado'
      );
    }

    const exists = await pool.query(
      `
      SELECT grupo_id, usuario_id
      FROM grupo_miembros
      WHERE grupo_id = $1 AND usuario_id = $2
      LIMIT 1
      `,
      [id, userId]
    );

    if (exists.rows.length > 0) {
      return errorResponse(
        res,
        409,
        'MEMBER_ALREADY_EXISTS',
        'El usuario ya pertenece a este grupo'
      );
    }

    const result = await pool.query(
      `
      INSERT INTO grupo_miembros (grupo_id, usuario_id)
      VALUES ($1, $2)
      RETURNING grupo_id, usuario_id, fecha_unido
      `,
      [id, userId]
    );

    return successResponse(res, 201, 'GROUP_MEMBER_ADDED', {
      message: 'Usuario agregado al grupo correctamente',
      membership: result.rows[0]
    });
  } catch (error) {
    console.error('Error en addMember:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al agregar miembro al grupo'
    );
  }
};

const getMembers = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await pool.query(
      `
      SELECT id
      FROM grupos
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (group.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'GROUP_NOT_FOUND',
        'Grupo no encontrado'
      );
    }

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.username,
        u.email,
        u.nombre_completo,
        u.telefono,
        u.direccion,
        u.rol,
        u.activo,
        gm.fecha_unido
      FROM grupo_miembros gm
      JOIN usuarios u ON gm.usuario_id = u.id
      WHERE gm.grupo_id = $1
      ORDER BY gm.fecha_unido ASC
      `,
      [id]
    );

    return successResponse(res, 200, 'GROUP_MEMBERS_LIST_OK', result.rows);
  } catch (error) {
    console.error('Error en getMembers:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al listar miembros del grupo'
    );
  }
};

const removeMember = async (req, res) => {
  try {
    const { id, userId } = req.params;

    const result = await pool.query(
      `
      DELETE FROM grupo_miembros
      WHERE grupo_id = $1 AND usuario_id = $2
      RETURNING grupo_id, usuario_id
      `,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'MEMBER_NOT_FOUND',
        'El usuario no pertenece a este grupo'
      );
    }

    return successResponse(res, 200, 'GROUP_MEMBER_REMOVED', {
      message: 'Usuario eliminado del grupo correctamente',
      membership: result.rows[0]
    });
  } catch (error) {
    console.error('Error en removeMember:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al eliminar miembro del grupo'
    );
  }
};

const assignGroupPermission = async (req, res) => {
  try {
    const { id } = req.params; // grupo_id
    const { userId, permissionId } = req.body;

    const group = await pool.query(
      `
      SELECT id
      FROM grupos
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (group.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'GROUP_NOT_FOUND',
        'Grupo no encontrado'
      );
    }

    const user = await pool.query(
      `
      SELECT id
      FROM usuarios
      WHERE id = $1
      LIMIT 1
      `,
      [userId]
    );

    if (user.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'USER_NOT_FOUND',
        'Usuario no encontrado'
      );
    }

    const permission = await pool.query(
      `
      SELECT id, clave, nombre
      FROM permisos
      WHERE id = $1
      LIMIT 1
      `,
      [permissionId]
    );

    if (permission.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'PERMISSION_NOT_FOUND',
        'Permiso no encontrado'
      );
    }

    const exists = await pool.query(
      `
      SELECT grupo_id, usuario_id, permiso_id
      FROM grupo_usuario_permisos
      WHERE grupo_id = $1
        AND usuario_id = $2
        AND permiso_id = $3
      LIMIT 1
      `,
      [id, userId, permissionId]
    );

    if (exists.rows.length > 0) {
      return errorResponse(
        res,
        409,
        'GROUP_PERMISSION_ALREADY_ASSIGNED',
        'Ese permiso ya está asignado al usuario en este grupo'
      );
    }

    const result = await pool.query(
      `
      INSERT INTO grupo_usuario_permisos (grupo_id, usuario_id, permiso_id)
      VALUES ($1, $2, $3)
      RETURNING grupo_id, usuario_id, permiso_id, asignado_en
      `,
      [id, userId, permissionId]
    );

    return successResponse(res, 201, 'GROUP_PERMISSION_ASSIGNED', {
      message: 'Permiso asignado correctamente al usuario dentro del grupo',
      assignment: result.rows[0],
      permission: permission.rows[0]
    });
  } catch (error) {
    console.error('Error en assignGroupPermission:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al asignar permiso por grupo'
    );
  }
};

const getUserGroupPermissions = async (req, res) => {
  try {
    const { id, userId } = req.params;

    const group = await pool.query(
      `
      SELECT id
      FROM grupos
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (group.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'GROUP_NOT_FOUND',
        'Grupo no encontrado'
      );
    }

    const user = await pool.query(
      `
      SELECT id
      FROM usuarios
      WHERE id = $1
      LIMIT 1
      `,
      [userId]
    );

    if (user.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'USER_NOT_FOUND',
        'Usuario no encontrado'
      );
    }

    const result = await pool.query(
      `
      SELECT
        p.id,
        p.clave,
        p.nombre,
        p.descripcion,
        gup.asignado_en
      FROM grupo_usuario_permisos gup
      JOIN permisos p ON gup.permiso_id = p.id
      WHERE gup.grupo_id = $1
        AND gup.usuario_id = $2
      ORDER BY p.clave ASC
      `,
      [id, userId]
    );

    return successResponse(res, 200, 'GROUP_PERMISSIONS_LIST_OK', result.rows);
  } catch (error) {
    console.error('Error en getUserGroupPermissions:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al consultar permisos del usuario en el grupo'
    );
  }
};

const removeGroupPermission = async (req, res) => {
  try {
    const { id, userId, permissionId } = req.params;

    const result = await pool.query(
      `
      DELETE FROM grupo_usuario_permisos
      WHERE grupo_id = $1
        AND usuario_id = $2
        AND permiso_id = $3
      RETURNING grupo_id, usuario_id, permiso_id
      `,
      [id, userId, permissionId]
    );

    if (result.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'GROUP_PERMISSION_NOT_FOUND',
        'Ese permiso no está asignado a ese usuario en ese grupo'
      );
    }

    return successResponse(res, 200, 'GROUP_PERMISSION_REMOVED', {
      message: 'Permiso removido correctamente del usuario en el grupo',
      assignment: result.rows[0]
    });
  } catch (error) {
    console.error('Error en removeGroupPermission:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al remover permiso por grupo'
    );
  }
};

module.exports = {
  createGroup,
  getGroups,
  getGroupById,
  updateGroup,
  deleteGroup,
  addMember,
  getMembers,
  removeMember,
  assignGroupPermission,
  getUserGroupPermissions,
  removeGroupPermission
};
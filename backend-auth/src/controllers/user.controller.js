const pool = require('../config/db');
const bcrypt = require('bcrypt');
const { successResponse, errorResponse } = require('../utils/response');

const getPermissionsByUserId = async (userId) => {
  const result = await pool.query(
    `
    SELECT
      COALESCE(
        json_agg(p.clave ORDER BY p.clave) FILTER (WHERE p.clave IS NOT NULL),
        '[]'::json
      ) AS permissions
    FROM usuario_permisos up
    LEFT JOIN permisos p
      ON p.id = up.permiso_id
    WHERE up.usuario_id = $1
    `,
    [userId]
  );

  return result.rows[0]?.permissions || [];
};

const syncUserPermissions = async (client, userId, permissions = []) => {
  await client.query(
    `
    DELETE FROM usuario_permisos
    WHERE usuario_id = $1
    `,
    [userId]
  );

  if (!Array.isArray(permissions) || permissions.length === 0) {
    return [];
  }

  const permisosResult = await client.query(
    `
    SELECT id, clave
    FROM permisos
    WHERE clave = ANY($1::text[])
    `,
    [permissions]
  );

  for (const permiso of permisosResult.rows) {
    await client.query(
      `
      INSERT INTO usuario_permisos (usuario_id, permiso_id)
      VALUES ($1, $2)
      `,
      [userId, permiso.id]
    );
  }

  return permisosResult.rows.map((permiso) => permiso.clave);
};

const addUser = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      username,
      email,
      password,
      nombre_completo,
      telefono,
      direccion,
      fecha_nacimiento,
      rol,
      activo,
      permissions = []
    } = req.body;

    const userExists = await client.query(
      `
      SELECT id
      FROM usuarios
      WHERE LOWER(username) = LOWER($1)
         OR LOWER(email) = LOWER($2)
      LIMIT 1
      `,
      [username, email]
    );

    if (userExists.rows.length > 0) {
      return errorResponse(
        res,
        409,
        'USER_ALREADY_EXISTS',
        'El username o el email ya están registrados'
      );
    }

    await client.query('BEGIN');

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await client.query(
      `
      INSERT INTO usuarios (
        username,
        email,
        password_hash,
        nombre_completo,
        telefono,
        direccion,
        fecha_nacimiento,
        rol,
        activo
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING
        id,
        username,
        email,
        nombre_completo,
        telefono,
        direccion,
        fecha_nacimiento,
        rol,
        activo,
        creado_en,
        actualizado_en
      `,
      [
        username,
        email,
        hashedPassword,
        nombre_completo,
        telefono || null,
        direccion || null,
        fecha_nacimiento || null,
        rol || 'usuario',
        activo !== undefined ? activo : true
      ]
    );

    const newUser = result.rows[0];

    const savedPermissions = await syncUserPermissions(
      client,
      newUser.id,
      permissions
    );

    await client.query('COMMIT');

    return successResponse(res, 201, 'USER_CREATE_OK', {
      ...newUser,
      permissions: savedPermissions
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error en addUser:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al crear usuario'
    );
  } finally {
    client.release();
  }
};

const getUsers = async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        u.id,
        u.username,
        u.email,
        u.nombre_completo,
        u.telefono,
        u.direccion,
        u.fecha_nacimiento,
        u.rol,
        u.activo,
        u.last_login,
        u.creado_en,
        u.actualizado_en,
        COALESCE(
          json_agg(p.clave ORDER BY p.clave) FILTER (WHERE p.clave IS NOT NULL),
          '[]'::json
        ) AS permissions
      FROM usuarios u
      LEFT JOIN usuario_permisos up
        ON up.usuario_id = u.id
      LEFT JOIN permisos p
        ON p.id = up.permiso_id
      GROUP BY
        u.id,
        u.username,
        u.email,
        u.nombre_completo,
        u.telefono,
        u.direccion,
        u.fecha_nacimiento,
        u.rol,
        u.activo,
        u.last_login,
        u.creado_en,
        u.actualizado_en
      ORDER BY u.creado_en DESC
      `
    );

    return successResponse(res, 200, 'USER_LIST_OK', result.rows);
  } catch (error) {
    console.error('Error en getUsers:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al listar usuarios'
    );
  }
};

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.username,
        u.email,
        u.nombre_completo,
        u.telefono,
        u.direccion,
        u.fecha_nacimiento,
        u.rol,
        u.activo,
        u.last_login,
        u.creado_en,
        u.actualizado_en,
        COALESCE(
          json_agg(p.clave ORDER BY p.clave) FILTER (WHERE p.clave IS NOT NULL),
          '[]'::json
        ) AS permissions
      FROM usuarios u
      LEFT JOIN usuario_permisos up
        ON up.usuario_id = u.id
      LEFT JOIN permisos p
        ON p.id = up.permiso_id
      WHERE u.id = $1
      GROUP BY
        u.id,
        u.username,
        u.email,
        u.nombre_completo,
        u.telefono,
        u.direccion,
        u.fecha_nacimiento,
        u.rol,
        u.activo,
        u.last_login,
        u.creado_en,
        u.actualizado_en
      LIMIT 1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'USER_NOT_FOUND',
        'Usuario no encontrado'
      );
    }

    return successResponse(res, 200, 'USER_GET_OK', result.rows[0]);
  } catch (error) {
    console.error('Error en getUserById:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al obtener usuario'
    );
  }
};

const updateUser = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const {
      username,
      email,
      password,
      nombre_completo,
      telefono,
      direccion,
      fecha_nacimiento,
      rol,
      activo,
      permissions = []
    } = req.body;

    const userResult = await client.query(
      `
      SELECT id, username, email
      FROM usuarios
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (userResult.rows.length === 0) {
      return errorResponse(
        res,
        404,
        'USER_NOT_FOUND',
        'Usuario no encontrado'
      );
    }

    if (username || email) {
      const duplicateResult = await client.query(
        `
        SELECT id
        FROM usuarios
        WHERE id <> $1
          AND (
            LOWER(username) = LOWER($2)
            OR LOWER(email) = LOWER($3)
          )
        LIMIT 1
        `,
        [id, username || '', email || '']
      );

      if (duplicateResult.rows.length > 0) {
        return errorResponse(
          res,
          409,
          'USER_ALREADY_EXISTS',
          'El username o el email ya están registrados en otro usuario'
        );
      }
    }

    await client.query('BEGIN');

    let hashedPassword = null;

    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const result = await client.query(
      `
      UPDATE usuarios
      SET
        username = COALESCE($1, username),
        email = COALESCE($2, email),
        password_hash = COALESCE($3, password_hash),
        nombre_completo = COALESCE($4, nombre_completo),
        telefono = COALESCE($5, telefono),
        direccion = COALESCE($6, direccion),
        fecha_nacimiento = COALESCE($7, fecha_nacimiento),
        rol = COALESCE($8, rol),
        activo = COALESCE($9, activo),
        actualizado_en = now()
      WHERE id = $10
      RETURNING
        id,
        username,
        email,
        nombre_completo,
        telefono,
        direccion,
        fecha_nacimiento,
        rol,
        activo,
        last_login,
        creado_en,
        actualizado_en
      `,
      [
        username ?? null,
        email ?? null,
        hashedPassword,
        nombre_completo ?? null,
        telefono ?? null,
        direccion ?? null,
        fecha_nacimiento ?? null,
        rol ?? null,
        activo ?? null,
        id
      ]
    );

    const updatedUser = result.rows[0];

    const savedPermissions = await syncUserPermissions(
      client,
      id,
      permissions
    );

    await client.query('COMMIT');

    return successResponse(res, 200, 'USER_UPDATE_OK', {
      ...updatedUser,
      permissions: savedPermissions
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error en updateUser:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al actualizar usuario'
    );
  } finally {
    client.release();
  }
};

const deleteUser = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;

    await client.query('BEGIN');

    await client.query(
      `
      DELETE FROM usuario_permisos
      WHERE usuario_id = $1
      `,
      [id]
    );

    const result = await client.query(
      `
      DELETE FROM usuarios
      WHERE id = $1
      RETURNING id, username, email
      `,
      [id]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return errorResponse(
        res,
        404,
        'USER_NOT_FOUND',
        'Usuario no encontrado'
      );
    }

    await client.query('COMMIT');

    return successResponse(res, 200, 'USER_DELETE_OK', {
      message: 'Usuario eliminado correctamente',
      user: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error en deleteUser:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al eliminar usuario'
    );
  } finally {
    client.release();
  }
};

module.exports = {
  addUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser
};
const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { successResponse, errorResponse } = require('../utils/response');

const testDb = async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');

    return successResponse(res, 200, 'AUTH_TEST_DB_OK', {
      message: 'Conexión a la base de datos correcta',
      serverTime: result.rows[0].now
    });
  } catch (error) {
    console.error('Error en testDb:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error al probar la conexión con la base de datos'
    );
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.username,
        u.email,
        u.password_hash,
        u.nombre_completo,
        u.rol,
        u.activo,
        COALESCE(
          json_agg(p.clave ORDER BY p.clave) FILTER (WHERE p.clave IS NOT NULL),
          '[]'::json
        ) AS permissions
      FROM usuarios u
      LEFT JOIN usuario_permisos up
        ON up.usuario_id = u.id
      LEFT JOIN permisos p
        ON p.id = up.permiso_id
      WHERE LOWER(u.email) = LOWER($1)
      GROUP BY
        u.id,
        u.username,
        u.email,
        u.password_hash,
        u.nombre_completo,
        u.rol,
        u.activo
      LIMIT 1
      `,
      [email]
    );

    if (result.rows.length === 0) {
      return errorResponse(
        res,
        401,
        'AUTH_INVALID_CREDENTIALS',
        'Correo o contraseña incorrectos'
      );
    }

    const user = result.rows[0];

    if (user.activo === false) {
      return errorResponse(
        res,
        403,
        'AUTH_USER_INACTIVE',
        'El usuario está inactivo'
      );
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return errorResponse(
        res,
        401,
        'AUTH_INVALID_CREDENTIALS',
        'Correo o contraseña incorrectos'
      );
    }

    await pool.query(
      `
      UPDATE usuarios
      SET last_login = now()
      WHERE id = $1
      `,
      [user.id]
    );

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        username: user.username,
        rol: user.rol
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    return successResponse(res, 200, 'AUTH_LOGIN_OK', {
      id: user.id,
      username: user.username,
      email: user.email,
      nombre_completo: user.nombre_completo,
      rol: user.rol,
      permissions: user.permissions || [],
      token
    });
  } catch (error) {
    console.error('Error en login:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al iniciar sesión'
    );
  }
};

const register = async (req, res) => {
  try {
    const { username, email, password, nombre_completo } = req.body;

    const userExists = await pool.query(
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

    const hashedPassword = await bcrypt.hash(password, 10);

    const insertResult = await pool.query(
      `
      INSERT INTO usuarios (
        username,
        email,
        password_hash,
        nombre_completo
      )
      VALUES ($1, $2, $3, $4)
      RETURNING id, username, email, nombre_completo, rol, activo, creado_en
      `,
      [username, email, hashedPassword, nombre_completo]
    );

    const newUser = insertResult.rows[0];

    return successResponse(res, 201, 'AUTH_REGISTER_OK', {
      ...newUser,
      permissions: []
    });
  } catch (error) {
    console.error('Error en register:', error);
    return errorResponse(
      res,
      500,
      'INTERNAL_SERVER_ERROR',
      'Error interno al registrar usuario'
    );
  }
};

module.exports = {
  testDb,
  login,
  register
};
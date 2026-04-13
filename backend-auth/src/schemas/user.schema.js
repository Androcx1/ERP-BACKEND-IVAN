const Joi = require('joi');

const createUserSchema = Joi.object({
  username: Joi.string().min(3).max(50).required().messages({
    'string.empty': 'El username es obligatorio',
    'string.min': 'El username debe tener al menos 3 caracteres',
    'string.max': 'El username no debe exceder 50 caracteres',
    'any.required': 'El username es obligatorio'
  }),
  email: Joi.string().email().required().messages({
    'string.empty': 'El email es obligatorio',
    'string.email': 'El email no es válido',
    'any.required': 'El email es obligatorio'
  }),
  password: Joi.string().min(6).max(100).required().messages({
    'string.empty': 'La contraseña es obligatoria',
    'string.min': 'La contraseña debe tener al menos 6 caracteres',
    'string.max': 'La contraseña no debe exceder 100 caracteres',
    'any.required': 'La contraseña es obligatoria'
  }),
  nombre_completo: Joi.string().min(3).max(150).required().messages({
    'string.empty': 'El nombre completo es obligatorio',
    'string.min': 'El nombre completo debe tener al menos 3 caracteres',
    'string.max': 'El nombre completo no debe exceder 150 caracteres',
    'any.required': 'El nombre completo es obligatorio'
  }),
  telefono: Joi.string().allow('', null).max(20).messages({
    'string.max': 'El teléfono no debe exceder 20 caracteres'
  }),
  direccion: Joi.string().allow('', null).max(500).messages({
    'string.max': 'La dirección no debe exceder 500 caracteres'
  }),
  fecha_nacimiento: Joi.date().iso().allow(null, '').messages({
    'date.format': 'La fecha de nacimiento debe tener formato YYYY-MM-DD'
  }),
  rol: Joi.string().valid('superadmin', 'admin', 'usuario').optional().messages({
    'any.only': 'El rol debe ser superadmin, admin o usuario'
  }),
  activo: Joi.boolean().optional()
});

const updateUserSchema = Joi.object({
  username: Joi.string().min(3).max(50).messages({
    'string.empty': 'El username no puede ir vacío',
    'string.min': 'El username debe tener al menos 3 caracteres',
    'string.max': 'El username no debe exceder 50 caracteres'
  }),
  email: Joi.string().email().messages({
    'string.empty': 'El email no puede ir vacío',
    'string.email': 'El email no es válido'
  }),
  password: Joi.string().min(6).max(100).messages({
    'string.empty': 'La contraseña no puede ir vacía',
    'string.min': 'La contraseña debe tener al menos 6 caracteres',
    'string.max': 'La contraseña no debe exceder 100 caracteres'
  }),
  nombre_completo: Joi.string().min(3).max(150).messages({
    'string.empty': 'El nombre completo no puede ir vacío',
    'string.min': 'El nombre completo debe tener al menos 3 caracteres',
    'string.max': 'El nombre completo no debe exceder 150 caracteres'
  }),
  telefono: Joi.string().allow('', null).max(20).messages({
    'string.max': 'El teléfono no debe exceder 20 caracteres'
  }),
  direccion: Joi.string().allow('', null).max(500).messages({
    'string.max': 'La dirección no debe exceder 500 caracteres'
  }),
  fecha_nacimiento: Joi.date().iso().allow(null, '').messages({
    'date.format': 'La fecha de nacimiento debe tener formato YYYY-MM-DD'
  }),
  rol: Joi.string().valid('superadmin', 'admin', 'usuario').messages({
    'any.only': 'El rol debe ser superadmin, admin o usuario'
  }),
  activo: Joi.boolean()
}).min(1).messages({
  'object.min': 'Debes enviar al menos un campo para actualizar'
});

module.exports = {
  createUserSchema,
  updateUserSchema
};
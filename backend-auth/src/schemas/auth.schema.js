const Joi = require('joi');

const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.empty': 'El email es obligatorio',
    'string.email': 'El email no es válido',
    'any.required': 'El email es obligatorio'
  }),
  password: Joi.string().min(6).required().messages({
    'string.empty': 'La contraseña es obligatoria',
    'string.min': 'La contraseña debe tener al menos 6 caracteres',
    'any.required': 'La contraseña es obligatoria'
  })
});

const registerSchema = Joi.object({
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
  nombre_completo: Joi.string().min(3).max(100).required().messages({
    'string.empty': 'El nombre completo es obligatorio',
    'string.min': 'El nombre completo debe tener al menos 3 caracteres',
    'string.max': 'El nombre completo no debe exceder 100 caracteres',
    'any.required': 'El nombre completo es obligatorio'
  })
});

module.exports = {
  loginSchema,
  registerSchema
};
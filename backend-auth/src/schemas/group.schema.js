const Joi = require('joi');

const createGroupSchema = Joi.object({
  nombre: Joi.string().min(3).max(120).required().messages({
    'string.empty': 'El nombre del grupo es obligatorio',
    'string.min': 'El nombre del grupo debe tener al menos 3 caracteres',
    'string.max': 'El nombre del grupo no debe exceder 120 caracteres',
    'any.required': 'El nombre del grupo es obligatorio'
  }),
  descripcion: Joi.string().allow('', null).max(500).messages({
    'string.max': 'La descripción no debe exceder 500 caracteres'
  })
});

const updateGroupSchema = Joi.object({
  nombre: Joi.string().min(3).max(120).messages({
    'string.empty': 'El nombre del grupo no puede ir vacío',
    'string.min': 'El nombre del grupo debe tener al menos 3 caracteres',
    'string.max': 'El nombre del grupo no debe exceder 120 caracteres'
  }),
  descripcion: Joi.string().allow('', null).max(500).messages({
    'string.max': 'La descripción no debe exceder 500 caracteres'
  })
}).min(1).messages({
  'object.min': 'Debes enviar al menos un campo para actualizar'
});

module.exports = {
  createGroupSchema,
  updateGroupSchema
};
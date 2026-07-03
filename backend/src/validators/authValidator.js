// Importamos la librería zod
const { z } = require('zod');

// Esquema de validación para login
const loginSchema = z.object({

  numero_documento: z
    .string({
      required_error: 'El número de documento es obligatorio',
      invalid_type_error: 'El número de documento es obligatorio'
    })
    .trim()
    .min(
      6,
      'El número de documento debe tener al menos 6 caracteres.'
    )
    .regex(
      /^\d+$/,
      'El número de documento solo puede contener números.'
    )
    .transform((valor) => Number(valor)),

  contrasena: z
    .string({
      required_error: 'La contraseña es obligatoria',
      invalid_type_error: 'La contraseña es obligatoria'
    })
    .min(
      6,
      'La contraseña debe tener al menos 6 caracteres.'
    )

});

module.exports = {
  loginSchema
};
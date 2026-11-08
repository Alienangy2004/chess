// server/api/auth/login.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const User = mongoose.models.User || mongoose.model('User', new mongoose.Schema({}, { strict: false, collection: 'usuarios' }));

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { email, password } = body;

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI);
  }

  try {
    // Buscar al usuario por su correo electrónico
    const usuario = await User.findOne({ email });
    if (!usuario) {
      throw createError({
        statusCode: 404,
        statusMessage: 'El correo electrónico no corresponde a ningún mago registrado.'
      });
    }

    // Desencriptar y comparar contraseñas de forma segura
    const contraseñaValida = await bcrypt.compare(password, usuario.password);
    if (!contraseñaValida) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Encantamiento incorrecto (Contraseña inválida).'
      });
    }

    // Firmar Token de sesión JWT con los datos primordiales
    const token = jwt.sign(
      { id: usuario._id, username: usuario.username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' } // Válido por una semana completa
    );

    // Retornar datos limpios al frontend
    return {
      status: 'success',
      token,
      usuario: {
        username: usuario.username,
        nivel: usuario.nivel || 1,
        xp: usuario.xp || 0
      }
    };

  } catch (error) {
    if (error.statusCode) throw error;
    throw createError({
      statusCode: 500,
      statusMessage: 'Error en el servidor al descifrar credenciales.'
    });
  }
});
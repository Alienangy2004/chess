// server/api/auth/register.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Definición estricta del esquema de usuario para MongoDB
const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  xp: { type: Number, default: 0 },
  nivel: { type: Number, default: 1 },
  victorias: { type: Number, default: 0 },
  derrotas: { type: Number, default: 0 }
}, { collection: 'usuarios', timestamps: true });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { username, email, password } = body;

  // Asegurar la conexión activa a MongoDB usando la variable de tu .env
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI);
  }

  try {
    // Verificar si el correo o el nombre de usuario ya están registrados
    const usuarioExistente = await User.findOne({ $or: [{ email }, { username }] });
    if (usuarioExistente) {
      throw createError({
        statusCode: 400,
        statusMessage: 'El nombre de usuario o el correo electrónico ya están registrados en el Ministerio.'
      });
    }

    // Encriptar la contraseña (encantamiento de protección) antes de guardarla
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Guardar en la base de datos
    const nuevoUsuario = await User.create({
      username,
      email,
      password: hashedPassword
    });

    return {
      status: 'success',
      message: 'Mago registrado con éxito en el Gran Comedor.',
      userId: nuevoUsuario._id
    };

  } catch (error) {
    // Si es un error propio de Nuxt lo relanzamos, si no, es un error de duplicado de Mongo
    if (error.statusCode) throw error;
    throw createError({
      statusCode: 500,
      statusMessage: 'Error interno al escribir en el pergamino de MongoDB: ' + error.message
    });
  }
});
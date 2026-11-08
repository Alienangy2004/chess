// server/api/auth/user.js
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

const User = mongoose.models.User || mongoose.model('User', new mongoose.Schema({}, { strict: false, collection: 'usuarios' }));

export default defineEventHandler(async (event) => {
  const authHeader = getHeader(event, 'authorization');
  if (!authHeader) {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado. Falta el token.' });
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (!mongoose.connection.readyState) {
      await mongoose.connect(process.env.MONGODB_URI);
    }

    const usuario = await User.findById(decoded.id).select('-password');
    return { status: 'success', usuario };
  } catch (error) {
    throw createError({ statusCode: 403, statusMessage: 'Token inválido o expirado.' });
  }
});
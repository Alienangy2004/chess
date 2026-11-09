// server/api/historial.js
import mongoose from 'mongoose';

const PartidaSchema = new mongoose.Schema({
  jugadorBlanco: String,
  jugadorNegro: String,
  resultado: String,
  ritmo: String,
  movimientos: Array,
  fecha: { type: Date, default: Date.now }
});

const Partida = mongoose.models.Partida || mongoose.model('Partida', PartidaSchema);

export default defineEventHandler(async () => {
  if (mongoose.connection.readyState === 0 && process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
  }

  try {
    const partidas = await Partida.find().sort({ fecha: -1 }).limit(20);
    return { status: 'success', partidas };
  } catch (error) {
    return { status: 'error', partidas: [] };
  }
});

// server.js
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", // En producción, cámbialo por la URL de tu cliente Nuxt
    methods: ["GET", "POST"]
  }
});

// Conexión a MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('🔮 Conectado exitosamente a MongoDB para Sockets'))
  .catch(err => console.error('Error conectando a MongoDB:', err));

// Esquema de Historial de Partidas
const PartidaSchema = new mongoose.Schema({
  jugadorBlanco: String,
  jugadorNegro: String,
  resultado: String, // 'w', 'b', 'd' (tablas)
  ritmo: String,
  movimientos: Array,
  fecha: { type: Date, default: Date.now }
});
const Partida = mongoose.model('Partida', PartidaSchema);

// Lógica de emparejamiento (Matchmaking)
let colaEspera = {}; // Organizado por ritmo de juego: { '1': socket, '5': socket }

io.on('connection', (socket) => {
  console.log(`🔌 Usuario conectado al Socket: ${socket.id}`);

  // Evento: Buscar Partida Online
  socket.on('buscar_partida', ({ usuario, ritmo }) => {
    socket.usuario = usuario;
    socket.ritmo = ritmo;

    // Si ya hay alguien esperando ese mismo ritmo, los unimos
    if (colaEspera[ritmo] && colaEspera[ritmo].id !== socket.id) {
      const oponente = colaEspera[ritmo];
      const salaId = `sala_${oponente.id}_${socket.id}`;

      oponente.join(salaId);
      socket.join(salaId);

      // Decidir colores aleatoriamente y notificar a cada jugador su color real
      const blanco = Math.random() > 0.5 ? oponente.id : socket.id;
      const datosComunes = {
        salaId,
        blancas: blanco === oponente.id ? oponente.usuario : socket.usuario,
        negras: blanco === socket.id ? oponente.usuario : socket.usuario
      };

      oponente.emit('partida_encontrada', {
        ...datosComunes,
        tuColor: oponente.id === blanco ? 'w' : 'b'
      });

      socket.emit('partida_encontrada', {
        ...datosComunes,
        tuColor: socket.id === blanco ? 'w' : 'b'
      });

      // Añadir la sala a los sockets para referencia rápida
      oponente.salaActiva = salaId;
      socket.salaActiva = salaId;
      oponente.colorAsignado = blanco === oponente.id ? 'w' : 'b';
      socket.colorAsignado = blanco === socket.id ? 'w' : 'b';

      colaEspera[ritmo] = null; // Limpiar cola para ese ritmo
      console.log(`🎮 Partida iniciada en sala: ${salaId}`);
    } else {
      // Si no hay nadie, se queda esperando en la cola
      colaEspera[ritmo] = socket;
      socket.emit('esperando_oponente');
    }
  });

  // Evento: Retransmitir movimiento en tiempo real
  socket.on('enviar_movimiento', (data) => {
    // Retransmite el movimiento a todos en la sala (incluye oponente y espectadores)
    socket.to(data.salaId).emit('recibir_movimiento', data);
  });

  // Evento: Unirse como Espectador
  socket.on('unirse_espectador', ({ salaId }) => {
    socket.join(salaId);
    socket.emit('espectador_conectado', { mensaje: "Modo espectador activo. Solo lectura." });
  });

  // Evento: Terminar partida y guardar en Base de Datos
  socket.on('registrar_fin_partida', async (data) => {
    if (socket.salaActiva && socket.colorAsignado === 'w') { // Solo lo registra un jugador para evitar duplicados
      try {
        await Partida.create({
          jugadorBlanco: data.blancas.nombre,
          jugadorNegro: data.negras.nombre,
          resultado: data.resultado,
          ritmo: data.ritmo,
          movimientos: data.historialMovimientos
        });
        console.log('💾 Partida guardada en el historial de forma segura.');
      } catch (err) {
        console.error('Error al guardar partida:', err);
      }
    }
  });

  socket.on('disconnect', () => {
    console.log(`❌ Usuario desconectado: ${socket.id}`);
    // Limpiar de la cola de espera si se desconecta antes de jugar
    for (let ritmo in colaEspera) {
      if (colaEspera[ritmo] && colaEspera[ritmo].id === socket.id) {
        colaEspera[ritmo] = null;
      }
    }
  });
});

const PORT = process.env.PORT_SOCKET || 3001;
httpServer.listen(PORT, () => {
  console.log(`🚀 Servidor de Sockets corriendo en http://localhost:${PORT}`);
});
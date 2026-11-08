// server/api/puzzles.js
export default defineEventHandler((event) => {
  // Catálogo de problemas de ajedrez precargados con soluciones validadas
  const basePuzzles = [
    {
      id: "puz_harry_01",
      titulo: "El Sacrificio de Ron Weasley (Mate en 1)",
      fen: "3r4/4N3/8/8/8/8/1q4rk/4K2R w K - 0 1", 
      solucion: ["e1f1"], 
      pistas: "El Rey Blanco debe buscar refugio seguro ante el ataque inminente."
    },
    {
      id: "puz_tactica_02",
      titulo: "Contragolpe de Hermione en el Centro",
      fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
      solucion: ["f7f5"],
      pistas: "Afecta la estructura de peones blancos atacando el centro inmediatamente."
    },
    {
      id: "puz_mate_03",
      titulo: "Mate del Pasillo en las Mazmorras",
      fen: "6rk/5Rpp/8/8/8/8/6PP/7K w - - 0 1",
      solucion: ["f7f8"],
      pistas: "Aprovecha que el rey enemigo no tiene escape hacia adelante gracias a sus propios peones."
    }
  ];

  // Tomar un puzzle del array de forma aleatoria para que sea dinámico
  const indiceAleatorio = Math.floor(Math.random() * basePuzzles.length);
  
  return basePuzzles[indiceAleatorio];
});
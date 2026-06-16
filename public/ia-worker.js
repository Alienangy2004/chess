// public/ia-worker.js
importScripts('https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js');

const engine = STOCKFISH();

engine.onmessage = (event) => {
    const line = event.data || event;
    if (typeof line === 'string' && line.includes('bestmove')) {
        self.postMessage(line);
    }
};

self.onmessage = (event) => {
    const data = event.data;
    
    // Si enviamos la configuración de dificultad/personalidad
    if (data.type === 'SET_DIFFICULTY') {
        if (data.level === 'principiante') {
            engine.postMessage('setoption name Skill Level value 0');
        } else if (data.level === 'intermedio') {
            engine.postMessage('setoption name Skill Level value 10');
        } else if (data.level === 'experto') {
            engine.postMessage('setoption name Skill Level value 20');
        }
        
        // Personalidades reflejadas en parámetros UCI
        if (data.personality === 'agresivo') {
            engine.postMessage('setoption name King Safety value 10'); // Desprecia un poco la seguridad de su rey
        } else if (data.personality === 'defensivo') {
            engine.postMessage('setoption name King Safety value 200'); // Prioriza máxima defensa
        }
    } else {
        // Comandos nativos (position fen..., go depth...)
        engine.postMessage(data);
    }
};
// --- CONFIGURACIÓN DEL JUEGO ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const TREN_BASE_VELOCIDAD = 1.5; // Velocidad base de los trenes

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// Elementos del DOM para la interfaz
const levelDisplay = document.getElementById('level-display');
const nextLevelButton = document.getElementById('next-level-button');

// ESTADO GLOBAL DEL JUEGO
let trains = [];
let semaphores = [];
let currentLevel = 0;
let isGameActive = false;
let animationFrameId;

// Estructura de Niveles: define cuántos trenes hay en cada nivel
const LEVELS = [
    { trains: 2, description: 'Nivel Básico' },
    { trains: 3, description: 'Tráfico Moderado' },
    { trains: 4, description: 'Tráfico Alto' },
    { trains: 5, description: 'Desafío Complejo' },
    { trains: 6, description: 'Maestro de Vías' }
];

// --- CLASES DEL JUEGO ---

/**
 * Clase Tren
 */
class Train {
    constructor(id, x, y, speed, color) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 20;
        this.speed = speed;
        this.color = color;
        this.isStopped = false;
        this.targetX = CANVAS_WIDTH + 100;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y - this.height / 2, this.width, this.height);
        
        // Etiqueta del tren
        ctx.fillStyle = 'white';
        ctx.font = '12px Arial';
        ctx.fillText(`T${this.id}`, this.x + 10, this.y + 5);
    }

    update() {
        if (!this.isStopped) {
            this.x += this.speed;
        }

        // Simulación: Si sale por la derecha, reaparece por la izquierda
        if (this.x > this.targetX) {
            this.x = -this.width;
            this.isStopped = false;
        }
    }
    
    // Función de chequeo de colisión con un semáforo
    checkCollision(semaphore) {
        const distanceToSemaphore = semaphore.x - this.x;
        const collisionZone = this.width / 2 + 10;
        
        // Si el tren está en la zona de colisión y el semáforo está en rojo
        if (distanceToSemaphore < collisionZone && distanceToSemaphore > 0) {
            if (semaphore.estado === 'rojo') {
                this.isStopped = true;
                this.color = 'orange'; // Cambia de color para indicar stop
            } else {
                this.isStopped = false;
                this.color = 'blue';
            }
        } else if (distanceToSemaphore <= 0) {
            // Cuando el tren pasa el semáforo
            this.isStopped = false;
            this.color = 'blue';
        }
    }
}

/**
 * Clase Semáforo
 */
class Semaphore {
    constructor(x, y, trackLine) {
        this.x = x;
        this.y = y;
        this.width = 10;
        this.height = 40;
        this.estado = 'rojo'; // Empieza en rojo por seguridad
        this.trackLine = trackLine; // La línea de vía que controla (para dibujar)
    }

    draw() {
        // Dibujar Poste
        ctx.fillStyle = 'black';
        ctx.fillRect(this.x, this.y, this.width, this.height); 

        // Dibujar la luz
        ctx.fillStyle = (this.estado === 'rojo') ? 'red' : 'green';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + 10, 8, 0, Math.PI * 2);
        ctx.fill();
    }
    
    toggle() {
        this.estado = (this.estado === 'rojo') ? 'verde' : 'rojo';
    }
}


// --- LÓGICA DE NIVELES Y JUEGO ---

/**
 * Configura los trenes y semáforos para el nivel actual.
 */
function setupLevel() {
    if (currentLevel >= LEVELS.length) {
        // Has completado todos los niveles
        levelDisplay.textContent = '¡Juego Completado!';
        isGameActive = false;
        nextLevelButton.style.display = 'none';
        alert('¡Felicidades! Has completado el juego.');
        return;
    }

    const levelData = LEVELS[currentLevel];
    trains = [];
    semaphores = [];
    isGameActive = true;
    
    levelDisplay.textContent = `Nivel ${currentLevel + 1}: ${levelData.description}`;
    nextLevelButton.style.display = 'none'; // Ocultar hasta que el nivel esté 'completo' (simulación)
    
    // Posiciones de Vías para un cruce simple (coordenadas Y)
    const trackY1 = CANVAS_HEIGHT / 3;
    const trackY2 = CANVAS_HEIGHT * 2 / 3;

    // Crear Semáforos (uno para cada vía, cerca del centro)
    semaphores.push(new Semaphore(350, trackY1 - 25, trackY1)); // Semáforo 1 (Vía Superior)
    semaphores.push(new Semaphore(350, trackY2 - 25, trackY2)); // Semáforo 2 (Vía Inferior)

    // Crear Trenes dinámicamente según el nivel
    for (let i = 0; i < levelData.trains; i++) {
        const startX = -Math.random() * 500; // Posición de inicio aleatoria fuera de pantalla
        const startY = (i % 2 === 0) ? trackY1 : trackY2; // Alternar entre Vía Superior e Inferior
        const color = `hsl(${i * 60}, 70%, 50%)`; // Color dinámico
        const speed = TREN_BASE_VELOCIDAD + (Math.random() * 0.5); // Velocidad ligeramente aleatoria
        
        trains.push(new Train(i + 1, startX, startY, speed, color));
    }
    
    // Reiniciar el bucle de juego
    if (!animationFrameId) {
        gameLoop();
    }
}

/**
 * Avanza al siguiente nivel.
 */
window.nextLevel = function() {
    currentLevel++;
    setupLevel();
}

/**
 * Dibuja todos los elementos en el canvas.
 */
function draw() {
    // 1. Limpiar el canvas
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // 2. Dibujar Vías (usamos las Y del semáforo para dibujar las líneas)
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 10;
    semaphores.forEach(s => {
        ctx.beginPath();
        ctx.moveTo(0, s.trackLine);
        ctx.lineTo(CANVAS_WIDTH, s.trackLine);
        ctx.stroke();
    });

    // 3. Dibujar Trenes
    trains.forEach(train => train.draw());

    // 4. Dibujar Semáforos
    semaphores.forEach(semaphore => semaphore.draw());
}

/**
 * Actualiza la lógica del juego.
 */
function update() {
    if (!isGameActive) return;
    
    // 1. Lógica de Trenes y Colisiones con Semáforos
    trains.forEach(train => {
        // Mueve el tren
        train.update();
        
        // Comprueba si colisiona con el semáforo de su vía
        const trackY = train.y;
        const semaphoreOnTrack = semaphores.find(s => s.trackLine === trackY);
        
        if (semaphoreOnTrack) {
            train.checkCollision(semaphoreOnTrack);
        }
    });
    
    // Lógica para simular "Fin de Nivel":
    // Si todos los trenes han pasado al menos una vez (es una simplificación)
    const allTrainsHavePassed = trains.every(t => t.x > CANVAS_WIDTH / 2); // Simulación
    if (allTrainsHavePassed && trains.length > 0) {
        // En un juego real, la condición sería más compleja. Aquí simulamos
        // que una vez que todos arrancan y pasan, el nivel termina.
        // Puedes cambiar esto para que termine cuando cumplan un objetivo.
        // isGameActive = false;
        // nextLevelButton.style.display = 'block';
    }
    
    // Para este ejemplo, lo mantendremos en un bucle infinito por nivel
}


// --- LÓGICA DE INTERACCIÓN (CLICK) ---
canvas.addEventListener('click', function(event) {
    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    semaphores.forEach(s => {
        // Verificar si el clic fue dentro del área del semáforo
        if (mouseX >= s.x && mouseX <= s.x + s.width &&
            mouseY >= s.y && mouseY <= s.y + s.height) {
            
            s.toggle();
            console.log(`Semáforo en (${s.x}, ${s.trackLine}) cambiado a: ${s.estado}`);
        }
    });
});


// --- BUCLE PRINCIPAL DEL JUEGO (GAME LOOP) ---
function gameLoop() {
    update(); 
    draw();   
    animationFrameId = requestAnimationFrame(gameLoop);
}

// Iniciar el juego en el Nivel 1
setupLevel();

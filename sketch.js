// Variabili globali per l'ambiente
let gridSize = 10; // Dimensione della griglia
let cellSize = 40; // Dimensione di ogni cella in pixel
let canvasWidth = gridSize * cellSize;
let canvasHeight = gridSize * cellSize;

// Posizioni
let agentPos = { x: 0, y: 0 };
let goalPos = { x: 9, y: 9 };
let obstacles = [
    { x: 3, y: 3 }, { x: 4, y: 3 }, { x: 5, y: 3 },
    { x: 6, y: 6 }, { x: 7, y: 6 }, { x: 8, y: 6 },
    { x: 2, y: 7 }, { x: 3, y: 7 }, { x: 4, y: 7 }
];

// Q-Learning parametri
let qTable = {};
let learningRate = 0.1;
let discountFactor = 0.95;
let epsilon = 1.0;
let epsilonMin = 0.01;
let epsilonDecay = 0.995;

// Azioni possibili: su, giù, sinistra, destra
const actions = [
    { x: 0, y: -1, name: 'su' },    // 0
    { x: 0, y: 1, name: 'giù' },    // 1
    { x: -1, y: 0, name: 'sinistra' }, // 2
    { x: 1, y: 0, name: 'destra' }     // 3
];

// Variabili per il controllo del training
let isTraining = false;
let isInference = false;
let episodeCount = 0;
let maxEpisodes = 1000;
let stepCount = 0;
let maxSteps = 100;
let scores = [];
let successes = 0;

// Variabili per l'interfaccia
let trainBtn, inferenceBtn, resetBtn;

function setup() {
    let canvas = createCanvas(canvasWidth, canvasHeight);
    canvas.parent('canvas-container');

    // Inizializza Q-table
    initializeQTable();

    // Configurazione pulsanti
    trainBtn = select('#trainBtn');
    inferenceBtn = select('#inferenceBtn');
    resetBtn = select('#resetBtn');

    trainBtn.mousePressed(startTraining);
    inferenceBtn.mousePressed(startInference);
    resetBtn.mousePressed(resetEnvironment);

    updateStats();
}

function draw() {
    background(240);

    // Disegna la griglia
    drawGrid();

    // Disegna ostacoli
    drawObstacles();

    // Disegna l'obiettivo
    drawGoal();

    // Disegna l'agente
    drawAgent();

    // Esegui step di training o inferenza
    if (isTraining) {
        trainingStep();
    } else if (isInference) {
        inferenceStep();
    }
}

function drawGrid() {
    stroke(200);
    strokeWeight(1);

    // Linee verticali
    for (let x = 0; x <= gridSize; x++) {
        line(x * cellSize, 0, x * cellSize, canvasHeight);
    }

    // Linee orizzontali
    for (let y = 0; y <= gridSize; y++) {
        line(0, y * cellSize, canvasWidth, y * cellSize);
    }
}

function drawAgent() {
    fill(255, 50, 50); // Rosso
    noStroke();
    ellipse(
        agentPos.x * cellSize + cellSize / 2,
        agentPos.y * cellSize + cellSize / 2,
        cellSize * 0.8,
        cellSize * 0.8
    );
}

function drawGoal() {
    fill(50, 255, 50); // Verde
    noStroke();
    ellipse(
        goalPos.x * cellSize + cellSize / 2,
        goalPos.y * cellSize + cellSize / 2,
        cellSize * 0.8,
        cellSize * 0.8
    );
}

function drawObstacles() {
    fill(50, 50, 50); // Nero
    noStroke();

    for (let obstacle of obstacles) {
        ellipse(
            obstacle.x * cellSize + cellSize / 2,
            obstacle.y * cellSize + cellSize / 2,
            cellSize * 0.8,
            cellSize * 0.8
        );
    }
}

function initializeQTable() {
    qTable = {};

    for (let x = 0; x < gridSize; x++) {
        for (let y = 0; y < gridSize; y++) {
            let state = getStateString(x, y);
            qTable[state] = [0, 0, 0, 0]; // 4 azioni
        }
    }
}

function getStateString(x, y) {
    return `${x},${y}`;
}

function isValidPosition(x, y) {
    // Controlla se la posizione è dentro i limiti
    if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) {
        return false;
    }

    // Controlla se la posizione è un ostacolo
    for (let obstacle of obstacles) {
        if (obstacle.x === x && obstacle.y === y) {
            return false;
        }
    }

    return true;
}

function getReward(x, y) {
    // Ricompensa per raggiungere l'obiettivo
    if (x === goalPos.x && y === goalPos.y) {
        return 100;
    }

    // Penalità per uscire dai limiti o colpire ostacoli
    if (!isValidPosition(x, y)) {
        return -10;
    }

    // Piccola penalità per ogni passo (incoraggia soluzioni più rapide)
    return -1;
}

function chooseAction(state) {
    if (isTraining && Math.random() < epsilon) {
        // Esplorazione: azione casuale
        return Math.floor(Math.random() * actions.length);
    } else {
        // Exploitation: migliore azione conosciuta
        let qValues = qTable[state];
        let maxQ = Math.max(...qValues);
        let bestActions = [];

        for (let i = 0; i < qValues.length; i++) {
            if (qValues[i] === maxQ) {
                bestActions.push(i);
            }
        }

        return bestActions[Math.floor(Math.random() * bestActions.length)];
    }
}

function startTraining() {
    isTraining = true;
    isInference = false;
    episodeCount = 0;
    stepCount = 0;
    scores = [];
    successes = 0;
    epsilon = 1.0;

    trainBtn.html('Training in corso...');
    trainBtn.attribute('disabled', true);
    inferenceBtn.attribute('disabled', true);

    resetAgent();
    updateStats();
}

function startInference() {
    isTraining = false;
    isInference = true;
    epsilon = 0; // Nessuna esplorazione durante l'inferenza

    inferenceBtn.html('Inferenza in corso...');
    trainBtn.attribute('disabled', true);
    inferenceBtn.attribute('disabled', true);

    resetAgent();
    updateStats();
}

function resetEnvironment() {
    isTraining = false;
    isInference = false;
    episodeCount = 0;
    stepCount = 0;
    scores = [];
    successes = 0;
    epsilon = 1.0;

    initializeQTable();
    resetAgent();

    trainBtn.html('Inizia Training');
    trainBtn.removeAttribute('disabled');
    inferenceBtn.html('Mostra Inferenza');
    inferenceBtn.attribute('disabled', true);

    updateStats();
}

function resetAgent() {
    agentPos.x = 0;
    agentPos.y = 0;
    stepCount = 0;
}

function trainingStep() {
    if (episodeCount >= maxEpisodes) {
        // Training completato
        isTraining = false;
        trainBtn.html('Training Completato');
        inferenceBtn.removeAttribute('disabled');
        updateStats();
        return;
    }


    let currentState = getStateString(agentPos.x, agentPos.y);
    let action = chooseAction(currentState);
    let newX = agentPos.x + actions[action].x;
    let newY = agentPos.y + actions[action].y;
    let reward = getReward(newX, newY);

    // Aggiorna posizione se valida
    if (isValidPosition(newX, newY)) {
        agentPos.x = newX;
        agentPos.y = newY;
    }

    let newState = getStateString(agentPos.x, agentPos.y);

    // Aggiornamento Q-value
    let oldQ = qTable[currentState][action];
    let maxNewQ = Math.max(...qTable[newState]);
    let newQ = oldQ + learningRate * (reward + discountFactor * maxNewQ - oldQ);
    qTable[currentState][action] = newQ;

    stepCount++;

    // Controlla se l'episodio è finito
    let episodeEnded = false;
    if (agentPos.x === goalPos.x && agentPos.y === goalPos.y) {
        successes++;
        scores.push(stepCount);
        episodeEnded = true;
    } else if (stepCount >= maxSteps) {
        scores.push(-stepCount);
        episodeEnded = true;
    }

    if (episodeEnded) {
        episodeCount++;
        resetAgent();

        // Decay epsilon
        epsilon = Math.max(epsilonMin, epsilon * epsilonDecay);

        updateStats();
    }
}

function inferenceStep() {
    if (frameCount % 10 !== 0) return; // Più lento per l'inferenza

    let currentState = getStateString(agentPos.x, agentPos.y);
    let action = chooseAction(currentState);
    let newX = agentPos.x + actions[action].x;
    let newY = agentPos.y + actions[action].y;

    // Aggiorna posizione se valida
    if (isValidPosition(newX, newY)) {
        agentPos.x = newX;
        agentPos.y = newY;
    }

    stepCount++;

    // Se raggiunge l'obiettivo o supera i passi massimi, ricomincia
    if ((agentPos.x === goalPos.x && agentPos.y === goalPos.y) || stepCount >= maxSteps) {
        setTimeout(() => resetAgent(), 1000);
    }

    updateStats();
}

function updateStats() {
    select('#episode').html(episodeCount);

    if (scores.length > 0) {
        let avgScore = scores.slice(-100).reduce((a, b) => a + b, 0) / Math.min(scores.length, 100);
        select('#avgScore').html(avgScore.toFixed(2));
    }

    let successRate = episodeCount > 0 ? (successes / episodeCount * 100) : 0;
    select('#successRate').html(successRate.toFixed(1) + '%');

    select('#epsilon').html(epsilon.toFixed(3));

    let mode = 'Pronto';
    if (isTraining) mode = 'Training';
    else if (isInference) mode = 'Inferenza';
    select('#mode').html(mode);
}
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

// Variabili per la pausa in inferenza
let isPaused = false;
let pauseStartTime = 0;
let pauseDuration = 3000; // 3 secondi

// Variabili per il percorso dell'agente
let pathTrail = {}; // Mappa delle celle visitate con intensità
let maxTrailIntensity = 10; // Massima intensità per cella

// Variabili per l'interfaccia
let trainBtn, inferenceBtn, resetBtn, saveBtn, loadBtn;

// Variabile per tracciare se la Q-table è stata caricata
let qTableLoaded = false;

function setup() {
    let canvas = createCanvas(canvasWidth, canvasHeight);
    canvas.parent('canvas-container');

    // Inizializza Q-table
    initializeQTable();

    // Prova a caricare Q-table salvata all'avvio
    loadQTableFromStorage();

    // Configurazione pulsanti
    trainBtn = select('#trainBtn');
    inferenceBtn = select('#inferenceBtn');
    resetBtn = select('#resetBtn');
    saveBtn = select('#saveBtn');
    loadBtn = select('#loadBtn');

    trainBtn.mousePressed(startTraining);
    inferenceBtn.mousePressed(startInference);
    resetBtn.mousePressed(resetEnvironment);
    saveBtn.mousePressed(saveQTable);
    loadBtn.mousePressed(loadQTable);

    updateStats();
}

function draw() {
    background(240);

    // Disegna la griglia
    drawGrid();

    // Disegna il percorso dell'agente
    drawPathTrail();

    // Disegna ostacoli
    drawObstacles();

    // Disegna l'obiettivo
    drawGoal();

    // Disegna l'agente
    drawAgent();
    
    // Disegna messaggio di pausa se necessario
    if (isPaused) {
        drawPauseMessage();
    }

    // Esegui step di training o inferenza
    if (isTraining) {
        trainingStep();
    } else if (isInference && !isPaused) {
        inferenceStep();
    } else if (isInference && isPaused) {
        handleInferencePause();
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

function drawPathTrail() {
    // Disegna il percorso con opacità basata sull'intensità
    for (let posKey in pathTrail) {
        let [x, y] = posKey.split(',').map(Number);
        let intensity = pathTrail[posKey];

        // Calcola l'opacità basata sull'intensità (0-255)
        let opacity = map(intensity, 1, maxTrailIntensity, 30, 150);

        // Colore diverso per training e inferenza
        if (isTraining) {
            fill(255, 100, 100, opacity); // Rosso trasparente per training
        } else if (isInference) {
            fill(100, 100, 255, opacity); // Blu trasparente per inferenza
        } else {
            fill(150, 150, 150, opacity); // Grigio per altri stati
        }

        noStroke();
        rect(x * cellSize + 2, y * cellSize + 2, cellSize - 4, cellSize - 4, 3);
    }
}

function addToPathTrail(x, y) {
    let posKey = `${x},${y}`;

    if (pathTrail[posKey]) {
        // Incrementa l'intensità se già visitato (max = maxTrailIntensity)
        pathTrail[posKey] = Math.min(pathTrail[posKey] + 1, maxTrailIntensity);
    } else {
        // Nuova posizione visitata
        pathTrail[posKey] = 1;
    }
}

function clearPathTrail() {
    pathTrail = {};
}

function drawPauseMessage() {
    // Sovrapponi un messaggio di successo
    fill(0, 200, 0, 200); // Verde semi-trasparente
    noStroke();
    rect(0, 0, canvasWidth, canvasHeight);
    
    // Testo di successo
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(32);
    text('🎯 OBIETTIVO RAGGIUNTO!', canvasWidth / 2, canvasHeight / 2 - 30);
    
    // Countdown
    let remainingTime = Math.ceil((pauseDuration - (millis() - pauseStartTime)) / 1000);
    textSize(20);
    text(`Riavvio in ${remainingTime} secondi...`, canvasWidth / 2, canvasHeight / 2 + 20);
}

function handleInferencePause() {
    // Controlla se la pausa è finita
    if (millis() - pauseStartTime >= pauseDuration) {
        isPaused = false;
        resetAgent();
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
    // Se c'è una Q-table caricata, chiedi conferma
    if (qTableLoaded && confirm('Hai una Q-table già addestrata. Vuoi sovrascriverla con un nuovo training?')) {
        qTableLoaded = false;
        initializeQTable();
    } else if (qTableLoaded) {
        return; // Annulla il training
    }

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
    isPaused = false; // Reset della pausa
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
    isPaused = false; // Reset della pausa
    episodeCount = 0;
    stepCount = 0;
    scores = [];
    successes = 0;
    epsilon = 1.0;
    qTableLoaded = false;

    initializeQTable();
    resetAgent();

    trainBtn.html('Inizia Training');
    trainBtn.removeAttribute('disabled');
    inferenceBtn.html('Mostra Inferenza');
    inferenceBtn.attribute('disabled', true);

    // Rimuove i dati salvati nel localStorage
    localStorage.removeItem('qTableData');

    updateStats();
}

function resetAgent() {
    agentPos.x = 0;
    agentPos.y = 0;
    stepCount = 0;
    clearPathTrail(); // Pulisce il percorso ad ogni nuovo episodio
    addToPathTrail(agentPos.x, agentPos.y); // Segna la posizione iniziale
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

    // Aggiungi la posizione corrente al percorso
    addToPathTrail(agentPos.x, agentPos.y);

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

    // Aggiungi la posizione corrente al percorso
    addToPathTrail(agentPos.x, agentPos.y);

    stepCount++;

    // Se raggiunge l'obiettivo, attiva la pausa
    if (agentPos.x === goalPos.x && agentPos.y === goalPos.y) {
        isPaused = true;
        pauseStartTime = millis();
    } else if (stepCount >= maxSteps) {
        // Se supera i passi massimi senza raggiungere l'obiettivo, ricomincia subito
        resetAgent();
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

    // Aggiorna stato Q-table
    let qTableStatus = qTableLoaded ? 'Caricata' : 'Non caricata';
    select('#qTableStatus').html(qTableStatus);
}

// Funzioni per salvare e caricare la Q-table
function saveQTable() {
    if (!qTable || Object.keys(qTable).length === 0) {
        alert('Nessuna Q-table da salvare! Esegui prima il training.');
        return;
    }

    let qTableData = {
        qTable: qTable,
        episodeCount: episodeCount,
        successes: successes,
        scores: scores,
        timestamp: new Date().toISOString()
    };

    // Salva nel localStorage
    localStorage.setItem('qTableData', JSON.stringify(qTableData));

    // Scarica anche come file JSON
    let dataStr = JSON.stringify(qTableData, null, 2);
    let dataBlob = new Blob([dataStr], { type: 'application/json' });
    let url = URL.createObjectURL(dataBlob);

    let link = document.createElement('a');
    link.href = url;
    link.download = `q-table-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    alert('Q-table salvata con successo! File scaricato e salvato nel browser.');
}

function loadQTable() {
    // Crea un input file nascosto
    let input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = function (event) {
        let file = event.target.files[0];
        if (!file) return;

        let reader = new FileReader();
        reader.onload = function (e) {
            try {
                let qTableData = JSON.parse(e.target.result);

                if (qTableData.qTable) {
                    qTable = qTableData.qTable;
                    episodeCount = qTableData.episodeCount || 0;
                    successes = qTableData.successes || 0;
                    scores = qTableData.scores || [];
                    qTableLoaded = true;

                    // Abilita il pulsante inferenza se la Q-table è caricata
                    inferenceBtn.removeAttribute('disabled');

                    alert(`Q-table caricata con successo!\nEpisodi: ${episodeCount}\nSuccessi: ${successes}\nData: ${qTableData.timestamp || 'Sconosciuta'}`);
                    updateStats();
                } else {
                    alert('File non valido! Il file deve contenere una Q-table.');
                }
            } catch (error) {
                alert('Errore nel caricamento del file: ' + error.message);
            }
        };
        reader.readAsText(file);
    };

    input.click();
}

function loadQTableFromStorage() {
    try {
        let savedData = localStorage.getItem('qTableData');
        if (savedData) {
            let qTableData = JSON.parse(savedData);

            if (qTableData.qTable) {
                qTable = qTableData.qTable;
                episodeCount = qTableData.episodeCount || 0;
                successes = qTableData.successes || 0;
                scores = qTableData.scores || [];
                qTableLoaded = true;

                // Abilita il pulsante inferenza se la Q-table è caricata
                inferenceBtn.removeAttribute('disabled');

                console.log(`Q-table caricata automaticamente dal browser! Episodi: ${episodeCount}, Successi: ${successes}`);
            }
        }
    } catch (error) {
        console.log('Nessuna Q-table salvata trovata nel browser.');
    }
}
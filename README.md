# Q-Learning con p5.js

Un progetto di reinforcement learning che dimostra come un agente impara a raggiungere un obiettivo usando l'algoritmo Q-learning.

## Caratteristiche

- **Ambiente**: Griglia 10x10 con agente, obiettivo e ostacoli
- **Algoritmo**: Q-learning con Q-table
- **Visualizzazione**: Interfaccia grafica in tempo reale
- **Controlli**: Pulsanti per training e inferenza
- **Statistiche**: Monitoraggio del progresso dell'apprendimento

## Come usare

1. Apri `index.html` nel browser
2. Clicca "Inizia Training" per far imparare l'agente
3. Attendi che il training sia completato (1000 episodi)
4. Clicca "Mostra Inferenza" per vedere l'agente applicare la conoscenza appresa
5. Usa "Reset" per ricominciare da capo

## Elementi dell'ambiente

- 🔴 **Agente** (cerchio rosso): Deve imparare a raggiungere l'obiettivo
- 🟢 **Obiettivo** (cerchio verde): Da raggiungere per ottenere ricompensa (+100)
- ⚫ **Ostacoli** (cerchi neri): Da evitare (penalità -10)
- ⬜ **Spazio libero**: Movimento consentito (penalità -1 per step)

## Parametri Q-learning

- **Learning Rate**: 0.1
- **Discount Factor**: 0.95
- **Epsilon iniziale**: 1.0 (esplorazione al 100%)
- **Epsilon finale**: 0.01 (esplorazione all'1%)
- **Epsilon Decay**: 0.995
- **Max Episodi**: 1000
- **Max Steps per episodio**: 100

## Funzionamento

### Training
Durante il training, l'agente:
1. Esplora l'ambiente con azioni casuali (esplorazione)
2. Impara gradualmente le azioni migliori (exploitation)
3. Aggiorna la Q-table con le ricompense ricevute
4. Riduce gradualmente l'esplorazione (epsilon decay)

### Inferenza
Durante l'inferenza, l'agente:
1. Usa solo la conoscenza appresa (epsilon = 0)
2. Sceglie sempre l'azione con il Q-value più alto
3. Dimostra il comportamento ottimale appreso

## Statistiche monitorate

- **Episodio corrente**: Numero di episodi completati
- **Punteggio medio**: Media degli ultimi 100 episodi
- **Tasso di successo**: Percentuale di episodi che raggiungono l'obiettivo
- **Epsilon**: Livello attuale di esplorazione
- **Modalità**: Stato corrente (Pronto/Training/Inferenza)

## Struttura del codice

### `sketch.js`
Contiene tutta la logica del Q-learning:
- Gestione dell'ambiente e rendering
- Implementazione dell'algoritmo Q-learning
- Controllo dei pulsanti e aggiornamento delle statistiche
- Logiche di training e inferenza

### `index.html`
Interfaccia utente con:
- Canvas p5.js per la visualizzazione
- Pulsanti di controllo
- Pannello delle statistiche
- Styling CSS

## Come funziona il Q-learning

Il Q-learning è un algoritmo di reinforcement learning che impara una funzione Q(s,a) che rappresenta la "qualità" di eseguire l'azione `a` nello stato `s`.

### Formula di aggiornamento:
```
Q(s,a) = Q(s,a) + α × [r + γ × max(Q(s',a')) - Q(s,a)]
```

Dove:
- `α` = learning rate (quanto velocemente si apprende)
- `r` = ricompensa immediata
- `γ` = discount factor (importanza delle ricompense future)
- `s'` = nuovo stato
- `a'` = possibili azioni nel nuovo stato

### Strategia ε-greedy:
- Con probabilità `ε`: scegli azione casuale (esplorazione)
- Con probabilità `1-ε`: scegli migliore azione conosciuta (exploitation)

L'agente inizia con molta esplorazione (ε=1.0) e gradualmente riduce l'esplorazione man mano che impara (ε→0.01).

## Personalizzazione

Puoi modificare facilmente:
- Dimensione della griglia (`gridSize`)
- Posizioni di agente, obiettivo e ostacoli
- Parametri di Q-learning (learning rate, discount factor, ecc.)
- Ricompense e penalità
- Velocità di visualizzazione

## Tecnologie utilizzate

- **p5.js**: Libreria per la visualizzazione e l'animazione
- **HTML/CSS/JavaScript**: Interfaccia utente e logica
- **Q-learning**: Algoritmo di reinforcement learning
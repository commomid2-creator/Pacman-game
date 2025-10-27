// Game configuration
const GRID_SIZE = 21;
const CELL_SIZE = 30;
const INITIAL_LIVES = 3;
const PRISON_TIME = 15000; // 15 seconds
const PRISON_LOCATION = { x: 10, y: 10 }; // Center of the map

// Game state
let score = 0;
let lives = INITIAL_LIVES;
let gameBoard = [];
let pacmanPosition = { x: 1, y: 1 };
let ghosts = [
    { x: 10, y: 10, class: 'ghost-red', vulnerable: false, imprisoned: true, emotion: 'normal' },
    { x: 10, y: 10, class: 'ghost-pink', vulnerable: false, imprisoned: true, emotion: 'normal' },
    { x: 10, y: 10, class: 'ghost-blue', vulnerable: false, imprisoned: true, emotion: 'normal' }
];
let dotsRemaining = 0;
let gameInterval = null;
let isGameRunning = false;
let isPaused = false;
let powerPelletActive = false;
let powerPelletTimer = null;

// Initialize the game board
function initializeBoard() {
    const board = document.getElementById('game-board');
    
    // Create the maze layout (1 for walls, 0 for paths, 2 for power pellets)
    const mazeLayout = [
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,1],
        [1,2,1,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,1,2,1],
        [1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1],
        [1,1,1,0,1,1,1,1,1,0,1,0,1,1,1,1,1,0,1,1,1],
        [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1],
        [1,0,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,0,1],
        [1,0,0,0,1,0,1,0,0,0,0,0,0,0,1,0,1,0,0,0,1],
        [1,1,1,0,1,0,1,0,1,1,1,1,1,0,1,0,1,0,1,1,1],
        [1,0,0,0,0,0,0,0,1,3,3,3,1,0,0,0,0,0,0,0,1],
        [1,0,1,1,1,1,1,0,1,3,3,3,1,0,1,1,1,1,1,0,1],
        [1,0,0,0,0,0,0,0,1,3,3,3,1,0,0,0,0,0,0,0,1],
        [1,1,1,0,1,0,1,0,1,1,1,1,1,0,1,0,1,0,1,1,1],
        [1,0,0,0,1,0,1,0,0,0,0,0,0,0,1,0,1,0,0,0,1],
        [1,0,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,0,1],
        [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1],
        [1,1,1,0,1,1,1,1,1,0,1,0,1,1,1,1,1,0,1,1,1],
        [1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1],
        [1,2,1,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,1,2,1],
        [1,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ];  // 3 represents prison cells

    gameBoard = mazeLayout;
    dotsRemaining = 0;

    // Create the visual board
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            
            if (mazeLayout[y][x] === 1) {
                cell.classList.add('wall');
            } else if (!(x === pacmanPosition.x && y === pacmanPosition.y) && 
                      !ghosts.some(ghost => ghost.x === x && ghost.y === y)) {
                cell.classList.add('dot');
                if (mazeLayout[y][x] === 2) {
                    cell.classList.add('power-pellet');
                }
                dotsRemaining++;
            }
            
            board.appendChild(cell);
        }
    }

    // Place initial Pac-Man
    updatePacmanPosition(pacmanPosition.x, pacmanPosition.y);
    // Place initial Ghosts
    ghosts.forEach(ghost => updateGhostPosition(ghost));
}

// Update the display
function updateDisplay() {
    document.getElementById('score').textContent = score;
    document.getElementById('lives').textContent = lives;
}

// Update Pac-Man's position
function updatePacmanPosition(x, y) {
    const cells = document.querySelectorAll('.cell');
    cells.forEach(cell => cell.classList.remove('pacman'));
    const index = y * GRID_SIZE + x;
    cells[index].classList.add('pacman');
    
    // Check if there's a dot or power pellet
    if (cells[index].classList.contains('dot')) {
        const isPowerPellet = cells[index].classList.contains('power-pellet');
        cells[index].classList.remove('dot', 'power-pellet');
        
        if (isPowerPellet) {
            activatePowerPellet();
            score += 50;
        } else {
            score += 10;
        }
        
        dotsRemaining--;
        updateDisplay();
        
        // Check win condition
        if (dotsRemaining === 0) {
            alert('Congratulations! You won!');
            resetGame();
        }
    }
}

// Update Ghost's position
function updateGhostPosition(ghost) {
    const cells = document.querySelectorAll('.cell');
    cells.forEach(cell => {
        cell.classList.remove(ghost.class);
        cell.classList.remove('vulnerable');
    });
    const index = ghost.y * GRID_SIZE + ghost.x;
    cells[index].classList.add('ghost', ghost.class);
    if (ghost.vulnerable) {
        cells[index].classList.add('vulnerable');
    }
}

// Activate power pellet
function activatePowerPellet() {
    powerPelletActive = true;
    ghosts.forEach(ghost => {
        ghost.vulnerable = true;
        updateGhostPosition(ghost);
    });

    // Clear existing timer if it exists
    if (powerPelletTimer) {
        clearTimeout(powerPelletTimer);
    }

    // Set timer to deactivate power pellet after 10 seconds
    powerPelletTimer = setTimeout(() => {
        powerPelletActive = false;
        ghosts.forEach(ghost => {
            ghost.vulnerable = false;
            updateGhostPosition(ghost);
        });
    }, 10000);
}

// Move ghosts
function moveGhosts() {
    ghosts.forEach(ghost => {
        if (ghost.imprisoned) return; // Don't move if in prison
        
        const dx = pacmanPosition.x - ghost.x;
        const dy = pacmanPosition.y - ghost.y;
        
        let newX = ghost.x;
        let newY = ghost.y;

        // Movement behavior based on ghost state
        if (ghost.vulnerable) {
            // Scared movement - try to move away from Pac-Man
            updateGhostEmotion(ghost, 'scared');
            if (Math.random() < 0.5) {
                if (dx !== 0) newX -= dx > 0 ? 1 : -1;
            } else {
                if (dy !== 0) newY -= dy > 0 ? 1 : -1;
            }
        } else {
            // Normal movement - chase Pac-Man
            updateGhostEmotion(ghost, 'angry');
            if (Math.random() < 0.5) {
                if (dx !== 0) newX += dx > 0 ? 1 : -1;
            } else {
                if (dy !== 0) newY += dy > 0 ? 1 : -1;
            }
        }

        // Check if the new position is valid
        if (!gameBoard[newY][newX]) {
            ghost.x = newX;
            ghost.y = newY;
        }

        updateGhostPosition(ghost);
        
        // Check collision with Pac-Man
        if (ghost.x === pacmanPosition.x && ghost.y === pacmanPosition.y) {
            handleGhostCollision(ghost);
        }
    });
}

// Handle ghost collision
function handleGhostCollision(ghost) {
    if (ghost.vulnerable) {
        // Eat the ghost
        score += 200;
        updateDisplay();
        // Send ghost to prison
        ghost.x = PRISON_LOCATION.x;
        ghost.y = PRISON_LOCATION.y;
        ghost.imprisoned = true;
        updateGhostEmotion(ghost, 'scared');
        updateGhostPosition(ghost);
        
        // Release after 5 seconds
        setTimeout(() => {
            if (ghost.imprisoned) {
                ghost.imprisoned = false;
                updateGhostEmotion(ghost, 'angry');
            }
        }, 5000);
    } else {
        lives--;
        updateDisplay();
        // Show scared emotion on Pac-Man
        const pacmanCell = document.querySelector('.pacman');
        pacmanCell.classList.add('scared');
        
        if (lives <= 0) {
            alert('Game Over!');
            resetGame();
            return;
        }
        
        // Reset positions
        pacmanPosition = { x: 1, y: 1 };
        ghosts = [
            { x: 13, y: 13, class: 'ghost-red', vulnerable: false },
            { x: 13, y: 1, class: 'ghost-pink', vulnerable: false },
            { x: 1, y: 13, class: 'ghost-blue', vulnerable: false }
        ];
        updatePacmanPosition(pacmanPosition.x, pacmanPosition.y);
        ghosts.forEach(ghost => updateGhostPosition(ghost));
    }
}

// Reset the game
function resetGame() {
    score = 0;
    lives = INITIAL_LIVES;
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    initializeBoard();
    updateDisplay();
}

// Handle movement
function handleMove(direction) {
    if (!isGameRunning || isPaused) return;
    
    let newX = pacmanPosition.x;
    let newY = pacmanPosition.y;
    
    switch (direction) {
        case 'up':
            newY--;
            break;
        case 'down':
            newY++;
            break;
        case 'left':
            newX--;
            break;
        case 'right':
            newX++;
            break;
        default:
            return;
    }
    
    // Check if the new position is valid (not a wall)
    if (!gameBoard[newY][newX]) {
        pacmanPosition.x = newX;
        pacmanPosition.y = newY;
        updatePacmanPosition(newX, newY);
    }
}

// Handle keyboard input
document.addEventListener('keydown', (e) => {
    switch (e.key) {
        case 'ArrowUp':
            handleMove('up');
            break;
        case 'ArrowDown':
            handleMove('down');
            break;
        case 'ArrowLeft':
            handleMove('left');
            break;
        case 'ArrowRight':
            handleMove('right');
            break;
    }
});

// Setup on-screen controls
function setupDirectionControls() {
    const controls = {
        'upBtn': 'up',
        'downBtn': 'down',
        'leftBtn': 'left',
        'rightBtn': 'right'
    };

    // Add touch and click events for each control button
    for (const [btnId, direction] of Object.entries(controls)) {
        const button = document.getElementById(btnId);
        
        // Handle both touch and click events
        ['click', 'touchstart'].forEach(eventType => {
            button.addEventListener(eventType, (e) => {
                e.preventDefault(); // Prevent default touch behavior
                handleMove(direction);
            });
        });
    }
}

// Initialize controls
setupDirectionControls();

// Manage ghost emotions
function updateGhostEmotion(ghost, emotion) {
    ghost.emotion = emotion;
    const cells = document.querySelectorAll('.cell');
    const index = ghost.y * GRID_SIZE + ghost.x;
    const cell = cells[index];
    
    // Remove all emotion classes
    cell.classList.remove('normal', 'scared', 'angry', 'happy');
    cell.classList.add(emotion);
}

// Release ghosts from prison
function releaseGhostsFromPrison() {
    ghosts.forEach((ghost, index) => {
        if (ghost.imprisoned) {
            ghost.imprisoned = false;
            // Set different starting positions for each ghost
            const startPositions = [
                { x: 1, y: 1 },
                { x: GRID_SIZE - 2, y: 1 },
                { x: 1, y: GRID_SIZE - 2 }
            ];
            ghost.x = startPositions[index].x;
            ghost.y = startPositions[index].y;
            updateGhostPosition(ghost);
            updateGhostEmotion(ghost, 'angry');
        }
    });
}

// Start the game
function startGame() {
    if (!isGameRunning) {
        isGameRunning = true;
        isPaused = false;
        initializeBoard();
        updateDisplay();
        gameInterval = setInterval(moveGhosts, 500);
        document.getElementById('startBtn').textContent = 'Restart Game';
        document.getElementById('pauseBtn').disabled = false;
        
        // Enable keyboard controls
        document.addEventListener('keydown', handleKeyPress);
        
        // Release ghosts after 15 seconds
        setTimeout(releaseGhostsFromPrison, PRISON_TIME);
    } else {
        resetGame();
    }
}

function pauseGame() {
    if (!isPaused) {
        // Pause the game
        clearInterval(gameInterval);
        isPaused = true;
        document.getElementById('pauseBtn').textContent = 'Resume';
        document.removeEventListener('keydown', handleKeyPress);
    } else {
        // Resume the game
        gameInterval = setInterval(moveGhosts, 500);
        isPaused = false;
        document.getElementById('pauseBtn').textContent = 'Pause';
        document.addEventListener('keydown', handleKeyPress);
    }
}

// Extract keyboard handling to a named function
function handleKeyPress(e) {
    let newX = pacmanPosition.x;
    let newY = pacmanPosition.y;
    
    switch (e.key) {
        case 'ArrowUp':
            newY--;
            break;
        case 'ArrowDown':
            newY++;
            break;
        case 'ArrowLeft':
            newX--;
            break;
        case 'ArrowRight':
            newX++;
            break;
        default:
            return;
    }
    
    // Check if the new position is valid (not a wall)
    if (!gameBoard[newY][newX]) {
        pacmanPosition.x = newX;
        pacmanPosition.y = newY;
        updatePacmanPosition(newX, newY);
    }
}

// Modified reset game function
function resetGame() {
    clearInterval(gameInterval);
    score = 0;
    lives = INITIAL_LIVES;
    isGameRunning = false;
    isPaused = false;
    document.getElementById('pauseBtn').textContent = 'Pause';
    document.getElementById('startBtn').textContent = 'Start Game';
    document.getElementById('pauseBtn').disabled = true;
    document.removeEventListener('keydown', handleKeyPress);
    const board = document.getElementById('game-board');
    board.innerHTML = '';
    initializeBoard();
    updateDisplay();
}

// Initialize the board
initializeBoard();
updateDisplay();

// Add event listeners for buttons
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('pauseBtn').addEventListener('click', pauseGame);

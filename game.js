/**
 * Main Game Logic for Cosmic Defender
 * Handles game states, input, collision detection, and rendering
 */
class CosmicDefenderGame {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.gameState = 'menu'; // 'menu', 'playing', 'paused', 'gameOver'
        this.lastTime = 0;
        this.score = 0;
        this.level = 1;
        this.highScores = this.loadHighScores();
        
        // Game entities
        this.player = null;
        this.bullets = [];
        this.asteroids = [];
        this.enemies = [];
        this.powerUps = [];
        
        // Input handling
        this.input = {
            up: false,
            down: false,
            left: false,
            right: false,
            shoot: false
        };
        
        // Mobile controls
        this.isMobile = this.detectMobile();
        this.touchControls = {
            moveActive: false,
            shootActive: false,
            moveTouch: null,
            shootTouch: null
        };
        
        // Game timing
        this.asteroidSpawnTimer = 0;
        this.enemySpawnTimer = 0;
        this.powerUpSpawnTimer = 0;
        this.waveTimer = 0;
        
        this.init();
    }

    init() {
        this.setupCanvas();
        this.setupEventListeners();
        this.initGame();
        this.gameLoop();
    }

    setupCanvas() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        
        // Handle canvas resize
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        // Regenerate background stars for new dimensions
        particleSystem.initBackgroundStars();
    }

    detectMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
               window.innerWidth <= 768;
    }

    setupEventListeners() {
        // Menu navigation
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('instructionsBtn').addEventListener('click', () => this.showInstructions());
        document.getElementById('highScoresBtn').addEventListener('click', () => this.showHighScores());
        document.getElementById('backToMenuBtn').addEventListener('click', () => this.showMainMenu());
        document.getElementById('backToMenuBtn2').addEventListener('click', () => this.showMainMenu());
        document.getElementById('clearScoresBtn').addEventListener('click', () => this.clearHighScores());
        
        // Game controls
        document.getElementById('resumeBtn').addEventListener('click', () => this.resumeGame());
        document.getElementById('mainMenuBtn').addEventListener('click', () => this.returnToMenu());
        document.getElementById('mainMenuBtn2').addEventListener('click', () => this.returnToMenu());
        document.getElementById('playAgainBtn').addEventListener('click', () => this.startGame());
        
        // Keyboard input
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));
        
        // Mobile touch controls
        if (this.isMobile) {
            this.setupTouchControls();
        }
        
        // Audio context interaction
        document.addEventListener('click', () => audioManager.resumeContext(), { once: true });
        document.addEventListener('touchstart', () => audioManager.resumeContext(), { once: true });
    }

    setupTouchControls() {
        const moveArea = document.getElementById('moveArea');
        const shootArea = document.getElementById('shootArea');
        
        // Movement control
        moveArea.addEventListener('touchstart', (e) => this.handleTouchStart(e, 'move'), { passive: false });
        moveArea.addEventListener('touchmove', (e) => this.handleTouchMove(e, 'move'), { passive: false });
        moveArea.addEventListener('touchend', (e) => this.handleTouchEnd(e, 'move'), { passive: false });
        
        // Shooting control
        shootArea.addEventListener('touchstart', (e) => this.handleTouchStart(e, 'shoot'), { passive: false });
        shootArea.addEventListener('touchend', (e) => this.handleTouchEnd(e, 'shoot'), { passive: false });
        
        // Prevent default touch behaviors
        [moveArea, shootArea].forEach(area => {
            area.addEventListener('touchstart', (e) => e.preventDefault());
            area.addEventListener('touchmove', (e) => e.preventDefault());
            area.addEventListener('touchend', (e) => e.preventDefault());
        });
    }

    handleTouchStart(e, type) {
        e.preventDefault();
        const touch = e.touches[0];
        
        if (type === 'move') {
            this.touchControls.moveActive = true;
            this.touchControls.moveTouch = touch;
            document.getElementById('moveArea').classList.add('active');
        } else if (type === 'shoot') {
            this.touchControls.shootActive = true;
            this.input.shoot = true;
            document.getElementById('shootArea').classList.add('active');
        }
    }

    handleTouchMove(e, type) {
        e.preventDefault();
        if (type === 'move' && this.touchControls.moveActive && this.player) {
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            const targetX = touch.clientX - rect.left;
            const targetY = touch.clientY - rect.top;
            
            // Calculate direction from player to touch point
            const dx = targetX - this.player.position.x;
            const dy = targetY - this.player.position.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 10) { // Dead zone
                this.input.up = dy < -20;
                this.input.down = dy > 20;
                this.input.left = dx < -20;
                this.input.right = dx > 20;
            }
        }
    }

    handleTouchEnd(e, type) {
        e.preventDefault();
        
        if (type === 'move') {
            this.touchControls.moveActive = false;
            this.touchControls.moveTouch = null;
            this.input.up = this.input.down = this.input.left = this.input.right = false;
            document.getElementById('moveArea').classList.remove('active');
        } else if (type === 'shoot') {
            this.touchControls.shootActive = false;
            this.input.shoot = false;
            document.getElementById('shootArea').classList.remove('active');
        }
    }

    handleKeyDown(e) {
        switch (e.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.input.up = true;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.input.down = true;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.input.left = true;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.input.right = true;
                break;
            case 'Space':
                this.input.shoot = true;
                e.preventDefault();
                break;
            case 'Escape':
                if (this.gameState === 'playing') {
                    this.pauseGame();
                } else if (this.gameState === 'paused') {
                    this.resumeGame();
                }
                break;
        }
    }

    handleKeyUp(e) {
        switch (e.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.input.up = false;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.input.down = false;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.input.left = false;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.input.right = false;
                break;
            case 'Space':
                this.input.shoot = false;
                break;
        }
    }

    initGame() {
        // Initialize player
        this.player = new Player(window.innerWidth / 2, window.innerHeight - 100);
        
        // Clear all entities
        this.bullets = [];
        this.asteroids = [];
        this.enemies = [];
        this.powerUps = [];
        
        // Reset game state
        this.score = 0;
        this.level = 1;
        this.asteroidSpawnTimer = 0;
        this.enemySpawnTimer = 0;
        this.powerUpSpawnTimer = 0;
        this.waveTimer = 0;
        
        // Spawn initial asteroids
        this.spawnAsteroids(3);
        
        // Clear particles
        particleSystem.clear();
        
        // Update UI
        this.updateUI();
    }

    startGame() {
        this.gameState = 'playing';
        this.initGame();
        this.showScreen('gameScreen');
    }

    pauseGame() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            document.getElementById('pauseScreen').classList.remove('hidden');
        }
    }

    resumeGame() {
        if (this.gameState === 'paused') {
            this.gameState = 'playing';
            document.getElementById('pauseScreen').classList.add('hidden');
        }
    }

    returnToMenu() {
        this.gameState = 'menu';
        this.showMainMenu();
    }

    gameOver() {
        this.gameState = 'gameOver';
        
        // Check for high score
        const isHighScore = this.addHighScore(this.score);
        
        // Update game over screen
        document.getElementById('finalScore').textContent = this.score;
        if (isHighScore) {
            document.getElementById('highScoreNotice').textContent = 'NEW HIGH SCORE!';
        } else {
            document.getElementById('highScoreNotice').textContent = '';
        }
        
        document.getElementById('gameOverScreen').classList.remove('hidden');
    }

    showMainMenu() {
        this.gameState = 'menu';
        this.showScreen('mainMenu');
    }

    showInstructions() {
        this.showScreen('instructionsScreen');
    }

    showHighScores() {
        this.updateHighScoresDisplay();
        this.showScreen('highScoresScreen');
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.add('hidden');
        });
        document.getElementById(screenId).classList.remove('hidden');
        
        // Hide overlays
        document.getElementById('pauseScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
    }

    spawnAsteroids(count) {
        for (let i = 0; i < count; i++) {
            const x = Math.random() * window.innerWidth;
            const y = -50 - Math.random() * 200;
            const size = ['small', 'medium', 'large'][Math.floor(Math.random() * 3)];
            this.asteroids.push(new Asteroid(x, y, size));
        }
    }

    spawnEnemy() {
        const x = Math.random() * window.innerWidth;
        const y = -50;
        const enemy = new Enemy(x, y);
        
        // Set movement pattern based on level
        if (this.level >= 3) {
            const patterns = ['straight', 'zigzag', 'homing'];
            enemy.movePattern = patterns[Math.floor(Math.random() * patterns.length)];
        }
        
        this.enemies.push(enemy);
    }

    spawnPowerUp() {
        const x = Math.random() * window.innerWidth;
        const y = -30;
        const types = ['rapidFire', 'shield', 'multiShot', 'health'];
        const type = types[Math.floor(Math.random() * types.length)];
        this.powerUps.push(new PowerUp(x, y, type));
    }

    updateSpawning(deltaTime) {
        // Asteroid spawning
        this.asteroidSpawnTimer += deltaTime;
        const asteroidSpawnRate = Math.max(2000 - this.level * 200, 800);
        if (this.asteroidSpawnTimer > asteroidSpawnRate) {
            this.spawnAsteroids(1);
            this.asteroidSpawnTimer = 0;
        }
        
        // Enemy spawning
        this.enemySpawnTimer += deltaTime;
        const enemySpawnRate = Math.max(8000 - this.level * 500, 3000);
        if (this.enemySpawnTimer > enemySpawnRate && this.level >= 2) {
            this.spawnEnemy();
            this.enemySpawnTimer = 0;
        }
        
        // Power-up spawning
        this.powerUpSpawnTimer += deltaTime;
        if (this.powerUpSpawnTimer > 15000) {
            if (Math.random() < 0.7) { // 70% chance
                this.spawnPowerUp();
            }
            this.powerUpSpawnTimer = 0;
        }
        
        // Level progression
        this.waveTimer += deltaTime;
        if (this.waveTimer > 30000) { // New wave every 30 seconds
            this.level++;
            this.waveTimer = 0;
            this.updateUI();
        }
    }

    updateCollisions() {
        // Player bullets vs asteroids
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            if (!bullet.isPlayerBullet) continue;
            
            for (let j = this.asteroids.length - 1; j >= 0; j--) {
                const asteroid = this.asteroids[j];
                if (bullet.checkCollision(asteroid)) {
                    this.bullets.splice(i, 1);
                    
                    const fragments = asteroid.takeDamage();
                    if (fragments !== null) {
                        this.asteroids.splice(j, 1);
                        if (fragments.length > 0) {
                            this.asteroids.push(...fragments);
                        }
                        this.addScore(this.getAsteroidScore(asteroid.sizeType));
                    }
                    break;
                }
            }
        }
        
        // Player bullets vs enemies
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            if (!bullet.isPlayerBullet) continue;
            
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];
                if (bullet.checkCollision(enemy)) {
                    this.bullets.splice(i, 1);
                    
                    if (enemy.takeDamage()) {
                        this.enemies.splice(j, 1);
                        this.addScore(200);
                    }
                    break;
                }
            }
        }
        
        // Enemy bullets vs player
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            if (bullet.isPlayerBullet) continue;
            
            if (bullet.checkCollision(this.player)) {
                this.bullets.splice(i, 1);
                if (this.player.takeDamage()) {
                    this.gameOver();
                    return;
                }
                this.updateUI();
            }
        }
        
        // Player vs asteroids
        for (let i = this.asteroids.length - 1; i >= 0; i--) {
            const asteroid = this.asteroids[i];
            if (asteroid.checkCollision(this.player)) {
                if (this.player.takeDamage()) {
                    this.gameOver();
                    return;
                }
                
                // Destroy asteroid on collision
                const fragments = asteroid.destroy();
                this.asteroids.splice(i, 1);
                if (fragments && fragments.length > 0) {
                    this.asteroids.push(...fragments);
                }
                
                this.updateUI();
            }
        }
        
        // Player vs enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (enemy.checkCollision(this.player)) {
                if (this.player.takeDamage()) {
                    this.gameOver();
                    return;
                }
                
                enemy.takeDamage(999); // Destroy enemy
                this.enemies.splice(i, 1);
                this.updateUI();
            }
        }
        
        // Player vs power-ups
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            if (powerUp.checkCollision(this.player)) {
                powerUp.apply(this.player);
                this.powerUps.splice(i, 1);
                this.updateUI();
            }
        }
    }

    getAsteroidScore(size) {
        switch (size) {
            case 'small': return 100;
            case 'medium': return 50;
            case 'large': return 20;
            default: return 50;
        }
    }

    addScore(points) {
        this.score += points;
        this.updateUI();
    }

    updateUI() {
        document.getElementById('scoreValue').textContent = this.score;
        document.getElementById('livesValue').textContent = this.player ? this.player.health : 0;
        document.getElementById('levelValue').textContent = this.level;
        
        // Update power-up indicator
        const indicator = document.getElementById('powerUpIndicator');
        if (this.player) {
            const activePowerUps = Object.keys(this.player.powerUps).filter(
                key => this.player.powerUps[key].active
            );
            
            if (activePowerUps.length > 0) {
                const powerUpName = activePowerUps[0].replace(/([A-Z])/g, ' $1').toUpperCase();
                const timeLeft = Math.ceil(this.player.powerUps[activePowerUps[0]].timeLeft / 1000);
                indicator.textContent = `${powerUpName} (${timeLeft}s)`;
                indicator.classList.add('active');
            } else {
                indicator.classList.remove('active');
            }
        } else {
            indicator.classList.remove('active');
        }
    }

    loadHighScores() {
        try {
            const scores = localStorage.getItem('cosmicDefenderHighScores');
            return scores ? JSON.parse(scores) : [];
        } catch (error) {
            console.warn('Failed to load high scores:', error);
            return [];
        }
    }

    saveHighScores() {
        try {
            localStorage.setItem('cosmicDefenderHighScores', JSON.stringify(this.highScores));
        } catch (error) {
            console.warn('Failed to save high scores:', error);
        }
    }

    addHighScore(score) {
        this.highScores.push({
            score: score,
            date: new Date().toLocaleDateString(),
            level: this.level
        });
        
        this.highScores.sort((a, b) => b.score - a.score);
        this.highScores = this.highScores.slice(0, 10); // Keep top 10
        
        this.saveHighScores();
        return this.highScores[0].score === score;
    }

    updateHighScoresDisplay() {
        const scoresList = document.getElementById('scoresList');
        scoresList.innerHTML = '';
        
        if (this.highScores.length === 0) {
            scoresList.innerHTML = '<div class="score-entry">No high scores yet!</div>';
            return;
        }
        
        this.highScores.forEach((scoreData, index) => {
            const entry = document.createElement('div');
            entry.className = 'score-entry';
            entry.innerHTML = `
                <span class="score-rank">#${index + 1}</span>
                <span class="score-points">${scoreData.score}</span>
                <span class="score-level">Wave ${scoreData.level}</span>
                <span class="score-date">${scoreData.date}</span>
            `;
            scoresList.appendChild(entry);
        });
    }

    clearHighScores() {
        this.highScores = [];
        this.saveHighScores();
        this.updateHighScoresDisplay();
    }

    update(deltaTime) {
        if (this.gameState !== 'playing') return;
        
        // Update player
        if (this.player) {
            this.player.update(deltaTime, this.input);
            
            // Handle shooting
            if (this.input.shoot && this.player.canShoot()) {
                const newBullets = this.player.shoot();
                this.bullets.push(...newBullets);
            }
        }
        
        // Update bullets
        this.bullets = this.bullets.filter(bullet => bullet.update(deltaTime));
        
        // Update asteroids
        this.asteroids = this.asteroids.filter(asteroid => asteroid.update(deltaTime));
        
        // Update enemies
        this.enemies = this.enemies.filter(enemy => {
            const alive = enemy.update(deltaTime, this.player.position);
            
            // Enemy shooting
            if (alive && enemy.canShoot() && Math.random() < 0.02) {
                const bullet = enemy.shoot(this.player.position);
                if (bullet) {
                    this.bullets.push(bullet);
                }
            }
            
            return alive;
        });
        
        // Update power-ups
        this.powerUps = this.powerUps.filter(powerUp => powerUp.update(deltaTime));
        
        // Update particles
        particleSystem.update(deltaTime);
        
        // Update spawning
        this.updateSpawning(deltaTime);
        
        // Check collisions
        this.updateCollisions();
    }

    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Render background stars
        particleSystem.renderBackgroundStars(this.ctx);
        
        if (this.gameState === 'playing' || this.gameState === 'paused') {
            // Render game entities
            if (this.player) {
                this.player.render(this.ctx);
            }
            
            this.bullets.forEach(bullet => bullet.render(this.ctx));
            this.asteroids.forEach(asteroid => asteroid.render(this.ctx));
            this.enemies.forEach(enemy => enemy.render(this.ctx));
            this.powerUps.forEach(powerUp => powerUp.render(this.ctx));
            
            // Render particles
            particleSystem.render(this.ctx);
        }
    }

    gameLoop(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    const game = new CosmicDefenderGame();
});

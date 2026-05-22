const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TANK_SIZE = 30;
const BULLET_SIZE = 5;
const WALL_SIZE = 40;
const TANK_SPEED = 2;
const BULLET_SPEED = 5;
const ENEMY_SPEED = 1;

let gameState = {
    running: false,
    paused: false,
    score: 0,
    lives: 3,
    level: 1,
    player: null,
    enemies: [],
    bullets: [],
    walls: [],
    keys: {}
};

class Tank {
    constructor(x, y, color, isPlayer = false) {
        this.x = x;
        this.y = y;
        this.width = TANK_SIZE;
        this.height = TANK_SIZE;
        this.color = color;
        this.direction = 0;
        this.speed = isPlayer ? TANK_SPEED : ENEMY_SPEED;
        this.isPlayer = isPlayer;
        this.shootCooldown = 0;
        this.health = isPlayer ? 1 : 1;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.direction);

        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

        ctx.fillStyle = this.isPlayer ? '#2ecc71' : '#c0392b';
        ctx.fillRect(-this.width / 2 + 5, -this.height / 2 + 5, this.width - 10, this.height - 10);

        ctx.fillStyle = '#34495e';
        ctx.fillRect(this.width / 2 - 5, -5, 10, 10);

        ctx.restore();

        if (this.shootCooldown > 0) {
            this.shootCooldown--;
        }
    }

    move(dx, dy) {
        const newX = this.x + dx;
        const newY = this.y + dy;

        if (newX >= 0 && newX + this.width <= canvas.width &&
            newY >= 0 && newY + this.height <= canvas.height) {

            if (!this.checkWallCollision(newX, newY)) {
                this.x = newX;
                this.y = newY;

                if (dx !== 0 || dy !== 0) {
                    this.direction = Math.atan2(dy, dx);
                }
            }
        }
    }

    checkWallCollision(x, y) {
        for (let wall of gameState.walls) {
            if (x < wall.x + wall.width &&
                x + this.width > wall.x &&
                y < wall.y + wall.height &&
                y + this.height > wall.y) {
                return true;
            }
        }
        return false;
    }

    shoot() {
        if (this.shootCooldown === 0) {
            const bulletX = this.x + this.width / 2 + Math.cos(this.direction) * (this.width / 2 + 10);
            const bulletY = this.y + this.height / 2 + Math.sin(this.direction) * (this.height / 2 + 10);

            gameState.bullets.push(new Bullet(bulletX, bulletY, this.direction, this.isPlayer));
            this.shootCooldown = 30;
        }
    }
}

class Bullet {
    constructor(x, y, direction, isPlayerBullet) {
        this.x = x;
        this.y = y;
        this.direction = direction;
        this.speed = BULLET_SPEED;
        this.size = BULLET_SIZE;
        this.isPlayerBullet = isPlayerBullet;
    }

    draw() {
        ctx.fillStyle = this.isPlayerBullet ? '#f39c12' : '#e74c3c';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }

    update() {
        this.x += Math.cos(this.direction) * this.speed;
        this.y += Math.sin(this.direction) * this.speed;
    }

    isOutOfBounds() {
        return this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height;
    }

    checkWallCollision() {
        for (let wall of gameState.walls) {
            if (this.x > wall.x && this.x < wall.x + wall.width &&
                this.y > wall.y && this.y < wall.y + wall.height) {
                return true;
            }
        }
        return false;
    }
}

class Wall {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    draw() {
        ctx.fillStyle = '#7f8c8d';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.strokeStyle = '#95a5a6';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, this.y, this.width, this.height);
    }
}

function initGame() {
    gameState.player = new Tank(canvas.width / 2, canvas.height - 50, '#27ae60', true);
    gameState.enemies = [];
    gameState.bullets = [];
    gameState.walls = [];

    createWalls();
    spawnEnemies(3 + gameState.level);
}

function createWalls() {
    const wallConfigs = [
        { x: 100, y: 100, w: WALL_SIZE, h: WALL_SIZE * 3 },
        { x: 300, y: 200, w: WALL_SIZE * 3, h: WALL_SIZE },
        { x: 500, y: 100, w: WALL_SIZE, h: WALL_SIZE * 3 },
        { x: 200, y: 400, w: WALL_SIZE * 2, h: WALL_SIZE },
        { x: 600, y: 350, w: WALL_SIZE, h: WALL_SIZE * 2 },
        { x: 400, y: 450, w: WALL_SIZE * 2, h: WALL_SIZE }
    ];

    wallConfigs.forEach(config => {
        gameState.walls.push(new Wall(config.x, config.y, config.w, config.h));
    });
}

function spawnEnemies(count) {
    for (let i = 0; i < count; i++) {
        let x, y;
        let validPosition = false;

        while (!validPosition) {
            x = Math.random() * (canvas.width - TANK_SIZE);
            y = Math.random() * (canvas.height / 2 - TANK_SIZE);

            validPosition = true;
            for (let wall of gameState.walls) {
                if (x < wall.x + wall.width && x + TANK_SIZE > wall.x &&
                    y < wall.y + wall.height && y + TANK_SIZE > wall.y) {
                    validPosition = false;
                    break;
                }
            }
        }

        gameState.enemies.push(new Tank(x, y, '#e67e22', false));
    }
}

function updateGame() {
    if (!gameState.running || gameState.paused) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    gameState.walls.forEach(wall => wall.draw());

    if (gameState.keys['ArrowUp'] || gameState.keys['w']) {
        gameState.player.move(0, -gameState.player.speed);
    }
    if (gameState.keys['ArrowDown'] || gameState.keys['s']) {
        gameState.player.move(0, gameState.player.speed);
    }
    if (gameState.keys['ArrowLeft'] || gameState.keys['a']) {
        gameState.player.move(-gameState.player.speed, 0);
    }
    if (gameState.keys['ArrowRight'] || gameState.keys['d']) {
        gameState.player.move(gameState.player.speed, 0);
    }
    if (gameState.keys[' ']) {
        gameState.player.shoot();
    }

    gameState.enemies.forEach(enemy => {
        const dx = gameState.player.x - enemy.x;
        const dy = gameState.player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            enemy.move((dx / distance) * enemy.speed, (dy / distance) * enemy.speed);
        }

        if (Math.random() < 0.02) {
            enemy.shoot();
        }

        enemy.draw();
    });

    gameState.bullets = gameState.bullets.filter(bullet => {
        bullet.update();
        bullet.draw();

        if (bullet.isOutOfBounds() || bullet.checkWallCollision()) {
            return false;
        }

        if (bullet.isPlayerBullet) {
            for (let i = gameState.enemies.length - 1; i >= 0; i--) {
                const enemy = gameState.enemies[i];
                const dx = bullet.x - (enemy.x + enemy.width / 2);
                const dy = bullet.y - (enemy.y + enemy.height / 2);
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < enemy.width / 2 + bullet.size) {
                    gameState.enemies.splice(i, 1);
                    gameState.score += 100;
                    updateScore();

                    if (gameState.enemies.length === 0) {
                        nextLevel();
                    }
                    return false;
                }
            }
        } else {
            const dx = bullet.x - (gameState.player.x + gameState.player.width / 2);
            const dy = bullet.y - (gameState.player.y + gameState.player.height / 2);
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < gameState.player.width / 2 + bullet.size) {
                gameState.lives--;
                updateLives();

                if (gameState.lives <= 0) {
                    gameOver();
                } else {
                    gameState.player.x = canvas.width / 2;
                    gameState.player.y = canvas.height - 50;
                }
                return false;
            }
        }

        return true;
    });

    gameState.player.draw();

    requestAnimationFrame(updateGame);
}

function nextLevel() {
    gameState.level++;
    updateLevel();
    gameState.bullets = [];
    spawnEnemies(3 + gameState.level);
}

function updateScore() {
    document.getElementById('score').textContent = gameState.score;
}

function updateLives() {
    document.getElementById('lives').textContent = gameState.lives;
}

function updateLevel() {
    document.getElementById('level').textContent = gameState.level;
}

function gameOver() {
    gameState.running = false;
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('gameOver').classList.remove('hidden');
}

function startGame() {
    gameState.running = true;
    gameState.paused = false;
    gameState.score = 0;
    gameState.lives = 3;
    gameState.level = 1;

    updateScore();
    updateLives();
    updateLevel();

    document.getElementById('gameOver').classList.add('hidden');

    initGame();
    updateGame();
}

document.getElementById('startBtn').addEventListener('click', startGame);

document.getElementById('pauseBtn').addEventListener('click', () => {
    if (gameState.running) {
        gameState.paused = !gameState.paused;
        document.getElementById('pauseBtn').textContent = gameState.paused ? '继续' : '暂停';
        if (!gameState.paused) {
            updateGame();
        }
    }
});

document.getElementById('restartBtn').addEventListener('click', startGame);

document.addEventListener('keydown', (e) => {
    gameState.keys[e.key] = true;

    if (e.key === 'r' || e.key === 'R') {
        startGame();
    }

    if (e.key === ' ') {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    gameState.keys[e.key] = false;
});

initGame();

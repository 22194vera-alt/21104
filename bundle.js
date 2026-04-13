// 遊戲配置
const CONFIG = {
    CANVAS_WIDTH: 600,
    CANVAS_HEIGHT: 800,
    PLAYER_SPEED: 5,
    PLAYER_FIRE_RATE: 200, 
    BULLET_SPEED: 8,
    ENEMY_SPAWN_RATE: 1500, 
    PARTICLE_COUNT: 15,
    INITIAL_LIVES: 3,
    LEVEL_UP_SCORE: 1000,
    COLORS: {
        PLAYER: '#3498db',
        ENEMY: '#e74c3c',
        BULLET: '#f1c40f',
        OCEAN: '#001f3f',
        ISLAND: '#2ecc71',
        CLOUD: 'rgba(255, 255, 255, 0.3)'
    }
};

// 工具函式
const Utils = {
    randomRange(min, max) {
        return Math.random() * (max - min) + min;
    },
    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
};

// 基礎實體
class Entity {
    constructor(x, y, width, height, color) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        this.toRemove = false;
    }
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
    update(dt) {}
}

// 玩家
class Player extends Entity {
    constructor(x, y) {
        super(x, y, 40, 40, CONFIG.COLORS.PLAYER);
        this.speed = CONFIG.PLAYER_SPEED;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.fillStyle = this.color;
        ctx.fillRect(-5, -20, 10, 40); // 機身
        ctx.fillRect(-20, -5, 40, 10); // 機翼
        ctx.fillRect(-20, -15, 6, 30); // 引擎
        ctx.fillRect(14, -15, 6, 30);
        ctx.fillStyle = '#fff';
        ctx.fillRect(-2, -10, 4, 8); // 駕駛艙
        ctx.restore();
    }
    update(keys, dt) {
        const moveAmount = this.speed * (dt / 16.67);
        if (keys['ArrowUp'] || keys['w']) this.y -= moveAmount;
        if (keys['ArrowDown'] || keys['s']) this.y += moveAmount;
        if (keys['ArrowLeft'] || keys['a']) this.x -= moveAmount;
        if (keys['ArrowRight'] || keys['d']) this.x += moveAmount;
        this.x = Math.max(0, Math.min(CONFIG.CANVAS_WIDTH - this.width, this.x));
        this.y = Math.max(0, Math.min(CONFIG.CANVAS_HEIGHT - this.height, this.y));
    }
}

// 敵人
class Enemy extends Entity {
    constructor(x, y, type = 'fist') {
        const size = type === 'bomber' ? 60 : 30;
        super(x, y, size, size, CONFIG.COLORS.ENEMY);
        this.type = type;
        this.speed = type === 'bomber' ? 1.5 : 3;
        this.health = type === 'bomber' ? 5 : 1;
        this.points = type === 'bomber' ? 500 : 100;
        this.angle = 0;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(Math.PI);
        ctx.fillStyle = this.color;
        if (this.type === 'bomber') {
            ctx.fillRect(-30, -10, 60, 20);
            ctx.fillRect(-10, -30, 20, 50);
        } else {
            ctx.beginPath();
            ctx.moveTo(0, 20);
            ctx.lineTo(-15, -10);
            ctx.lineTo(15, -10);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }
    update(dt) {
        const factor = (dt / 16.67);
        this.y += this.speed * factor;
        if (this.type === 'fist') {
            this.angle += 0.05 * factor;
            this.x += Math.sin(this.angle) * 1 * factor;
        }
        if (this.y > CONFIG.CANVAS_HEIGHT) this.toRemove = true;
    }
}

// 子彈
class Bullet extends Entity {
    constructor(x, y, speedY, speedX = 0, color = CONFIG.COLORS.BULLET) {
        super(x, y, 4, 12, color);
        this.speedY = speedY;
        this.speedX = speedX;
    }
    draw(ctx) {
        ctx.save();
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        if (this.speedX !== 0) {
            ctx.translate(this.x, this.y);
            ctx.rotate(Math.atan2(this.speedX, -this.speedY));
            ctx.fillRect(-this.width / 2, 0, this.width, this.height);
        } else {
            ctx.fillRect(this.x - this.width / 2, this.y, this.width, this.height);
        }
        ctx.restore();
    }
    update(dt) {
        const factor = (dt / 16.67);
        this.y += this.speedY * factor;
        this.x += this.speedX * factor;
        if (this.y < -20 || this.y > CONFIG.CANVAS_HEIGHT + 20 || 
            this.x < -20 || this.x > CONFIG.CANVAS_WIDTH + 20) {
            this.toRemove = true;
        }
    }
}

// 粒子
class Particle extends Entity {
    constructor(x, y, color) {
        super(x, y, Utils.randomRange(2, 5), Utils.randomRange(2, 5), color);
        this.vx = Utils.randomRange(-3, 3);
        this.vy = Utils.randomRange(-3, 3);
        this.life = 1.0;
        this.decay = Utils.randomRange(0.01, 0.03);
    }
    draw(ctx) {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.globalAlpha = 1.0;
    }
    update(dt) {
        const factor = (dt / 16.67);
        this.x += this.vx * factor;
        this.y += this.vy * factor;
        this.life -= this.decay * factor;
        if (this.life <= 0) this.toRemove = true;
    }
}

// 背景
class Background {
    constructor() {
        this.islands = [];
        this.clouds = [];
        for(let i = 0; i < 5; i++) this.islands.push(this.createIsland(Math.random() * CONFIG.CANVAS_HEIGHT));
        for(let i = 0; i < 8; i++) this.clouds.push(this.createCloud(Math.random() * CONFIG.CANVAS_HEIGHT));
    }
    createIsland(y = -100) {
        return {
            x: Math.random() * CONFIG.CANVAS_WIDTH,
            y: y,
            size: Utils.randomRange(40, 100),
            speed: 1,
            color: CONFIG.COLORS.ISLAND,
            shape: this.generateRandomShape()
        };
    }
    createCloud(y = -50) {
        return {
            x: Math.random() * CONFIG.CANVAS_WIDTH,
            y: y,
            width: Utils.randomRange(60, 150),
            height: Utils.randomRange(30, 60),
            speed: 2,
            opacity: Utils.randomRange(0.1, 0.4)
        };
    }
    generateRandomShape() {
        const points = [];
        const numPoints = 6;
        for(let i = 0; i < numPoints; i++) {
            const angle = (i / numPoints) * Math.PI * 2;
            const dist = 0.5 + Math.random() * 0.5;
            points.push({ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist });
        }
        return points;
    }
    update() {
        this.islands.forEach(island => {
            island.y += island.speed;
            if (island.y > CONFIG.CANVAS_HEIGHT + 100) Object.assign(island, this.createIsland());
        });
        this.clouds.forEach(cloud => {
            cloud.y += cloud.speed;
            if (cloud.y > CONFIG.CANVAS_HEIGHT + 100) Object.assign(cloud, this.createCloud());
        });
    }
    draw(ctx) {
        ctx.fillStyle = CONFIG.COLORS.OCEAN;
        ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
        this.islands.forEach(island => {
            ctx.save();
            ctx.translate(island.x, island.y);
            ctx.scale(island.size, island.size);
            ctx.fillStyle = island.color;
            ctx.beginPath();
            island.shape.forEach((p, i) => {
                if (i === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
            });
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        });
        this.clouds.forEach(cloud => {
            ctx.fillStyle = '#fff';
            ctx.globalAlpha = cloud.opacity;
            ctx.beginPath();
            ctx.ellipse(cloud.x, cloud.y, cloud.width/2, cloud.height/2, 0, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1.0;
    }
}

// 遊戲主體
class Game {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = CONFIG.CANVAS_WIDTH;
        this.canvas.height = CONFIG.CANVAS_HEIGHT;
        this.background = new Background();
        this.player = null;
        this.enemies = [];
        this.bullets = [];
        this.particles = [];
        this.score = 0;
        this.lives = CONFIG.INITIAL_LIVES;
        this.level = 1;
        this.isPlaying = false;
        this.isGameOver = false;
        this.keys = {};
        this.lastSpawnTime = 0;
        this.lastFireTime = 0;
        this.shakeTime = 0;
        this.shakeIntensity = 0;
        this.initEventListeners();
    }
    initEventListeners() {
        window.addEventListener('keydown', (e) => {
            if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) e.preventDefault();
            this.keys[e.key] = true;
        });
        window.addEventListener('keyup', (e) => this.keys[e.key] = false);
    }
    start() {
        this.player = new Player(CONFIG.CANVAS_WIDTH / 2 - 20, CONFIG.CANVAS_HEIGHT - 100);
        this.enemies = [];
        this.bullets = [];
        this.particles = [];
        this.score = 0;
        this.lives = CONFIG.INITIAL_LIVES;
        this.level = 1;
        this.isPlaying = true;
        this.isGameOver = false;
        this.lastTime = performance.now();
        this.updateHUD();
        this.gameLoop();
    }
    triggerShake(intensity, duration) {
        this.shakeIntensity = intensity;
        this.shakeTime = duration;
    }
    update(dt) {
        if (!this.isPlaying) return;
        this.background.update();
        this.player.update(this.keys, dt);
        const now = Date.now();
        if (this.keys[' '] && now - this.lastFireTime > CONFIG.PLAYER_FIRE_RATE) {
            this.fireBullet();
            this.lastFireTime = now;
        }
        if (now - this.lastSpawnTime > CONFIG.ENEMY_SPAWN_RATE / Math.sqrt(this.level)) {
            this.spawnEnemy();
            this.lastSpawnTime = now;
        }
        [...this.enemies, ...this.bullets, ...this.particles].forEach(e => e.update(dt));
        this.checkCollisions();
        this.enemies = this.enemies.filter(e => !e.toRemove);
        this.bullets = this.bullets.filter(b => !b.toRemove);
        this.particles = this.particles.filter(p => !p.toRemove);
        if (this.shakeTime > 0) this.shakeTime -= dt;
        if (this.score >= this.level * CONFIG.LEVEL_UP_SCORE) {
            this.level++;
            this.updateHUD();
        }
    }
    fireBullet() {
        this.bullets.push(new Bullet(this.player.x + this.player.width / 2, this.player.y, -CONFIG.BULLET_SPEED));
        this.bullets.push(new Bullet(this.player.x + this.player.width / 2, this.player.y, -CONFIG.BULLET_SPEED, -1.5));
        this.bullets.push(new Bullet(this.player.x + this.player.width / 2, this.player.y, -CONFIG.BULLET_SPEED, 1.5));
    }
    spawnEnemy() {
        const x = Math.random() * (CONFIG.CANVAS_WIDTH - 40);
        const type = Math.random() > 0.8 ? 'bomber' : 'fist';
        this.enemies.push(new Enemy(x, -60, type));
    }
    checkCollisions() {
        this.bullets.forEach(bullet => {
            this.enemies.forEach(enemy => {
                if (Utils.checkCollision(bullet, enemy)) {
                    bullet.toRemove = true;
                    enemy.health--;
                    if (enemy.health <= 0) {
                        enemy.toRemove = true;
                        this.score += enemy.points;
                        this.createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2, enemy.color);
                        this.updateHUD();
                        this.triggerShake(5, 200);
                    }
                }
            });
        });
        this.enemies.forEach(enemy => {
            if (Utils.checkCollision(enemy, this.player)) {
                enemy.toRemove = true;
                this.takeDamage();
            }
        });
    }
    takeDamage() {
        this.lives--;
        this.updateHUD();
        this.createExplosion(this.player.x + this.player.width/2, this.player.y + this.player.height/2, '#fff');
        this.triggerShake(15, 500);
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            this.player.x = CONFIG.CANVAS_WIDTH / 2 - 20;
            this.player.y = CONFIG.CANVAS_HEIGHT - 100;
        }
    }
    createExplosion(x, y, color) {
        for(let i = 0; i < CONFIG.PARTICLE_COUNT; i++) this.particles.push(new Particle(x, y, color));
    }
    updateHUD() {
        document.getElementById('score-value').innerText = this.score;
        document.getElementById('level-value').innerText = this.level;
        const livesContainer = document.getElementById('lives-container');
        livesContainer.innerHTML = '';
        for(let i = 0; i < this.lives; i++) {
            const life = document.createElement('div');
            life.className = 'life-icon';
            livesContainer.appendChild(life);
        }
    }
    gameOver() {
        this.isPlaying = false;
        this.isGameOver = true;
        document.getElementById('game-over').classList.remove('hidden');
        document.getElementById('final-score').innerText = this.score;
    }
    draw() {
        this.ctx.save();
        if (this.shakeTime > 0) {
            const sx = (Math.random() - 0.5) * this.shakeIntensity;
            const sy = (Math.random() - 0.5) * this.shakeIntensity;
            this.ctx.translate(sx, sy);
        }
        this.background.draw(this.ctx);
        if (this.player) this.player.draw(this.ctx);
        [...this.enemies, ...this.bullets, ...this.particles].forEach(e => e.draw(this.ctx));
        this.ctx.restore();
    }
    gameLoop() {
        if (this.isGameOver) return;
        const now = performance.now();
        const dt = this.lastTime ? now - this.lastTime : 16;
        this.lastTime = now;
        this.update(dt);
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 初始化
window.addEventListener('load', () => {
    const game = new Game('game-canvas');
    const gameOver = document.getElementById('game-over');
    const restartButton = document.getElementById('restart-button');
    game.start();
    restartButton.addEventListener('click', () => {
        gameOver.classList.add('hidden');
        game.start();
    });
});

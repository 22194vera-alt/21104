import { CONFIG } from './config.js';
import { Utils } from './utils.js';
import { Player, Enemy, Bullet, Particle } from './entities.js';
import { Background } from './background.js';

export class Game {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = CONFIG.CANVAS_WIDTH;
        this.canvas.height = CONFIG.CANVAS_HEIGHT;

        this.background = new Background();
        this.player = null;
        this.enemies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.particles = [];
        
        this.score = 0;
        this.lives = CONFIG.INITIAL_LIVES;
        this.level = 1;
        this.isPlaying = false;
        this.isGameOver = false;
        this.isSuccess = false;

        this.keys = {};
        this.lastSpawnTime = 0;
        this.lastFireTime = 0;
        
        // 視覺特效
        this.shakeTime = 0;
        this.shakeIntensity = 0;

        this.initEventListeners();
    }

    initEventListeners() {
        window.addEventListener('keydown', (e) => {
            if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
            }
            this.keys[e.key] = true;
        });
        window.addEventListener('keyup', (e) => this.keys[e.key] = false);
    }

    start() {
        this.player = new Player(CONFIG.CANVAS_WIDTH / 2 - 20, CONFIG.CANVAS_HEIGHT - 100);
        this.enemies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.particles = [];
        this.score = 0;
        this.lives = CONFIG.INITIAL_LIVES;
        this.level = 1;
        this.isPlaying = true;
        this.isGameOver = false;
        this.isSuccess = false;
        this.lastTime = performance.now(); // 使用當前時間初始化
        this.updateHUD();
        this.gameLoop();
    }

    triggerShake(intensity, duration) {
        this.shakeIntensity = intensity;
        this.shakeTime = duration;
    }

    update(dt) {
        if (!this.isPlaying) return;

        // 背景更新
        this.background.update();

        // 玩家更新
        this.player.update(this.keys, dt);
        
        // 自動開火
        const now = Date.now();
        if (this.keys[' '] && now - this.lastFireTime > CONFIG.PLAYER_FIRE_RATE) {
            this.fireBullet();
            this.lastFireTime = now;
        }

        // 敵人生成
        if (now - this.lastSpawnTime > CONFIG.ENEMY_SPAWN_RATE / Math.pow(this.level, 0.4)) {
            this.spawnEnemy();
            this.lastSpawnTime = now;
        }

        // 更新所有實體
        [...this.enemies, ...this.bullets, ...this.enemyBullets, ...this.particles].forEach(e => e.update(dt));

        // 碰撞檢測
        this.checkCollisions();

        // 清理要移除的實體
        this.enemies = this.enemies.filter(e => !e.toRemove);
        this.bullets = this.bullets.filter(b => !b.toRemove);
        this.enemyBullets = this.enemyBullets.filter(b => !b.toRemove);
        this.particles = this.particles.filter(p => !p.toRemove);

        // 震動遞減
        if (this.shakeTime > 0) {
            this.shakeTime -= dt;
        }

        // 檢查等級
        if (this.score >= this.level * CONFIG.LEVEL_UP_SCORE) {
            if (this.level >= 10) {
                this.win();
            } else {
                this.level++;
                this.updateHUD();
            }
        }
    }

    fireBullet() {
        // 中間子彈
        this.bullets.push(new Bullet(this.player.x + this.player.width / 2, this.player.y, -CONFIG.BULLET_SPEED));
        
        // 側邊子彈 (隨等級提升或預設三發)
        this.bullets.push(new Bullet(this.player.x + this.player.width / 2, this.player.y, -CONFIG.BULLET_SPEED, -1.5));
        this.bullets.push(new Bullet(this.player.x + this.player.width / 2, this.player.y, -CONFIG.BULLET_SPEED, 1.5));
    }

    spawnEnemy() {
        const x = Math.random() * (CONFIG.CANVAS_WIDTH - 40);
        this.enemies.push(new Enemy(x, -60, this.level));
    }

    checkCollisions() {
        // 玩家子彈 vs 敵人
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

        // 敵人 vs 玩家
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
            // 短暫無敵或閃爍邏輯可以加在這裡
            this.player.x = CONFIG.CANVAS_WIDTH / 2 - 20;
            this.player.y = CONFIG.CANVAS_HEIGHT - 100;
        }
    }

    createExplosion(x, y, color) {
        for(let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
            this.particles.push(new Particle(x, y, color));
        }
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

    win() {
        this.isPlaying = false;
        this.isSuccess = true;
        document.getElementById('game-success').classList.remove('hidden');
        document.getElementById('success-score').innerText = this.score;
    }

    draw() {
        // 處理震動
        this.ctx.save();
        if (this.shakeTime > 0) {
            const sx = (Math.random() - 0.5) * this.shakeIntensity;
            const sy = (Math.random() - 0.5) * this.shakeIntensity;
            this.ctx.translate(sx, sy);
        }

        // 背景
        this.background.draw(this.ctx);

        // 玩家
        if (this.player) this.player.draw(this.ctx);

        // 實體
        [...this.enemies, ...this.bullets, ...this.enemyBullets, ...this.particles].forEach(e => e.draw(this.ctx));

        this.ctx.restore();
    }

    gameLoop() {
        if (this.isGameOver || this.isSuccess) return;

        const now = performance.now();
        const dt = this.lastTime ? now - this.lastTime : 16;
        this.lastTime = now;

        this.update(dt);
        this.draw();

        requestAnimationFrame(() => this.gameLoop());
    }
}

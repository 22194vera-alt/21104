import { CONFIG } from './config.js';
import { Utils } from './utils.js';

export class Entity {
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

export class Player extends Entity {
    constructor(x, y) {
        super(x, y, 40, 40, CONFIG.COLORS.PLAYER);
        this.speed = CONFIG.PLAYER_SPEED;
        this.health = 100;
        this.targetX = x;
        this.targetY = y;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        // 繪製 P-38 風格飛機 (兩側引擎 + 中間座艙)
        ctx.fillStyle = this.color;
        
        // 中間機身
        ctx.fillRect(-5, -20, 10, 40);
        
        // 機翼
        ctx.fillRect(-20, -5, 40, 10);
        
        // 兩側引擎
        ctx.fillRect(-20, -15, 6, 30);
        ctx.fillRect(14, -15, 6, 30);
        
        // 裝飾色 (駕駛艙)
        ctx.fillStyle = '#fff';
        ctx.fillRect(-2, -10, 4, 8);
        
        ctx.restore();
    }

    update(keys, dt) {
        const moveAmount = this.speed * (dt / 16.67); // 標準化 60fps
        if (keys['ArrowUp'] || keys['w']) this.y -= moveAmount;
        if (keys['ArrowDown'] || keys['s']) this.y += moveAmount;
        if (keys['ArrowLeft'] || keys['a']) this.x -= moveAmount;
        if (keys['ArrowRight'] || keys['d']) this.x += moveAmount;

        // 邊界限制
        this.x = Math.max(0, Math.min(CONFIG.CANVAS_WIDTH - this.width, this.x));
        this.y = Math.max(0, Math.min(CONFIG.CANVAS_HEIGHT - this.height, this.y));
    }
}

export class Enemy extends Entity {
    constructor(x, y, level) {
        let size = 30;
        let color = CONFIG.COLORS.ENEMY;
        let speed = 3.5;
        let health = 1;
        let isDodging = false;
        let isCrazy = false;
        let type = 'normal';
        
        if (level === 2) { color = '#2ecc71'; speed = 5; }
        if (level === 3) { color = '#f39c12'; size = 50; speed = 3; }
        if (level === 4) { color = '#9b59b6'; speed = 4.5; isDodging = true; }
        if (level === 5) { color = '#1abc9c'; speed = 7; isCrazy = true; }
        if (level === 6) { color = '#e67e22'; size = 40; speed = 4; type = 'spinner'; }
        if (level === 7) { color = '#39ff14'; size = 20; speed = 9; type = 'phantom'; }
        if (level === 8) { color = '#d35400'; size = 70; speed = 1.5; type = 'tank'; }
        if (level === 9) { color = '#bdc3c7'; size = 35; speed = 5; type = 'teleport'; }
        if (level >= 10) { color = '#c0392b'; size = 60; speed = 2; type = 'boss_part'; }

        super(x, y, size, size, color);
        
        this.level = level;
        this.speed = speed;
        this.health = health;
        this.isDodging = isDodging;
        this.isCrazy = isCrazy;
        this.type = type;
        this.points = 100;
        this.angle = 0;
        this.timer = 0;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        // 保留特殊行為的視覺效果
        if (this.type === 'spinner') ctx.rotate(this.timer);
        if (this.type === 'phantom') ctx.globalAlpha = 0.3 + Math.abs(Math.sin(this.timer * 5)) * 0.7;

        ctx.fillStyle = this.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        
        const w = this.width * 0.7;
        const h = this.height;
        
        // 彈頭主體
        ctx.fillRect(-w/2, -h/2, w, h * 0.7);
        
        // 彈頭尖端 (下方)
        ctx.beginPath();
        ctx.moveTo(-w/2, h * 0.2);
        ctx.lineTo(0, h / 2);
        ctx.lineTo(w/2, h * 0.2);
        ctx.fill();
        
        // 兩側尾翼 (上方)
        ctx.beginPath();
        ctx.moveTo(-w/2, -h/2);
        ctx.lineTo(-w * 0.8, -h/2);
        ctx.lineTo(-w/2, -h/4);
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(w/2, -h/2);
        ctx.lineTo(w * 0.8, -h/2);
        ctx.lineTo(w/2, -h/4);
        ctx.fill();
        
        // 金屬高光
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(-w/6, -h/3, w/3, h/2);
        
        ctx.restore();
    }

    update(dt) {
        const factor = (dt / 16.67);
        this.timer += 0.05 * factor;
        this.y += this.speed * factor;
        
        if (this.isDodging) {
            this.x += Math.sin(this.y / 50) * 4 * factor;
        } else if (this.isCrazy) {
            this.angle += 0.1 * factor;
            this.x += Math.cos(this.angle) * 5 * factor;
        } else if (this.type === 'spinner') {
            this.x += Math.sin(this.timer) * 3 * factor;
        } else if (this.type === 'teleport') {
            if (Math.random() < 0.01) {
                this.x += (Math.random() - 0.5) * 200;
            }
        } else {
            this.angle += 0.05 * factor;
            this.x += Math.sin(this.angle) * 1.2 * factor;
        }

        if (this.y > CONFIG.CANVAS_HEIGHT) {
            this.toRemove = true;
        }
        this.x = Math.max(0, Math.min(CONFIG.CANVAS_WIDTH - this.width, this.x));
    }
}

export class Bullet extends Entity {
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
        
        // 如果有橫向速度，稍微旋轉子彈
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

export class Particle extends Entity {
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
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
        if (this.life <= 0) this.toRemove = true;
    }
}

import { CONFIG } from './config.js';
import { Utils } from './utils.js';

export class Background {
    constructor() {
        this.planets = [];
        this.stars = [];
        
        // 初始星體
        for(let i = 0; i < 3; i++) {
            this.planets.push(this.createPlanet(Math.random() * CONFIG.CANVAS_HEIGHT));
        }
        
        // 初始星星
        for(let i = 0; i < 50; i++) {
            this.stars.push(this.createStar(Math.random() * CONFIG.CANVAS_HEIGHT));
        }
    }

    createPlanet(y = -100) {
        return {
            x: Math.random() * CONFIG.CANVAS_WIDTH,
            y: y,
            size: Utils.randomRange(30, 80),
            speed: 0.5,
            color: `hsl(${Math.random() * 360}, 50%, 40%)`
        };
    }

    createStar(y = -50) {
        return {
            x: Math.random() * CONFIG.CANVAS_WIDTH,
            y: y,
            size: Utils.randomRange(1, 3),
            speed: Utils.randomRange(1, 4),
            opacity: Utils.randomRange(0.3, 1.0)
        };
    }

    update() {
        // 更新星體
        this.planets.forEach(planet => {
            planet.y += planet.speed;
            if (planet.y > CONFIG.CANVAS_HEIGHT + 100) {
                Object.assign(planet, this.createPlanet());
            }
        });

        // 更新星星
        this.stars.forEach(star => {
            star.y += star.speed;
            if (star.y > CONFIG.CANVAS_HEIGHT + 50) {
                Object.assign(star, this.createStar());
            }
        });
    }

    draw(ctx) {
        // 繪製背景 (深邃太空)
        ctx.fillStyle = CONFIG.COLORS.SPACE;
        ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

        // 繪製星星
        ctx.fillStyle = '#fff';
        this.stars.forEach(star => {
            ctx.globalAlpha = star.opacity;
            ctx.fillRect(star.x, star.y, star.size, star.size);
        });
        ctx.globalAlpha = 1.0;

        // 繪製星體
        this.planets.forEach(planet => {
            ctx.save();
            ctx.translate(planet.x, planet.y);
            
            // 星體陰影
            const gradient = ctx.createRadialGradient(0, 0, planet.size * 0.2, 0, 0, planet.size);
            gradient.addColorStop(0, planet.color);
            gradient.addColorStop(1, '#000');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(0, 0, planet.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }
}

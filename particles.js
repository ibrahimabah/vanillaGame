/**
 * Particle System for Cosmic Defender
 * Handles explosion effects, stars, and other visual particles
 */
class Particle {
    constructor(x, y, options = {}) {
        this.x = x;
        this.y = y;
        this.vx = options.vx || (Math.random() - 0.5) * 4;
        this.vy = options.vy || (Math.random() - 0.5) * 4;
        this.life = options.life || 1.0;
        this.maxLife = this.life;
        this.size = options.size || Math.random() * 3 + 1;
        this.color = options.color || '#ffffff';
        this.gravity = options.gravity || 0;
        this.friction = options.friction || 0.98;
        this.type = options.type || 'circle';
    }

    update(deltaTime) {
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        this.vy += this.gravity * deltaTime;
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.life -= deltaTime / 1000;
        
        return this.life > 0;
    }

    render(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        
        if (this.type === 'circle') {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'star') {
            this.renderStar(ctx);
        } else if (this.type === 'spark') {
            this.renderSpark(ctx);
        }
        
        ctx.restore();
    }

    renderStar(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size/2, this.y - this.size/2, this.size, this.size);
    }

    renderSpark(ctx) {
        ctx.strokeStyle = this.color;
        ctx.lineWidth = this.size;
        ctx.beginPath();
        ctx.moveTo(this.x - this.vx * 0.1, this.y - this.vy * 0.1);
        ctx.lineTo(this.x + this.vx * 0.1, this.y + this.vy * 0.1);
        ctx.stroke();
    }
}

class ParticleSystem {
    constructor() {
        this.particles = [];
        this.backgroundStars = [];
        this.initBackgroundStars();
    }

    initBackgroundStars() {
        // Create animated background stars
        for (let i = 0; i < 100; i++) {
            this.backgroundStars.push({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight,
                size: Math.random() * 2 + 0.5,
                speed: Math.random() * 0.5 + 0.1,
                brightness: Math.random() * 0.8 + 0.2,
                twinkle: Math.random() * Math.PI * 2
            });
        }
    }

    addParticle(particle) {
        this.particles.push(particle);
    }

    createExplosion(x, y, options = {}) {
        const particleCount = options.count || 20;
        const colors = options.colors || ['#ff6b6b', '#ffd93d', '#ff8e53', '#ffffff'];
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = Math.random() * 100 + 50;
            const color = colors[Math.floor(Math.random() * colors.length)];
            
            this.addParticle(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.5,
                size: Math.random() * 4 + 2,
                color: color,
                friction: 0.95,
                type: 'circle'
            }));
        }

        // Add some sparks
        for (let i = 0; i < 10; i++) {
            this.addParticle(new Particle(x, y, {
                vx: (Math.random() - 0.5) * 200,
                vy: (Math.random() - 0.5) * 200,
                life: 0.5,
                size: 2,
                color: '#ffffff',
                friction: 0.9,
                type: 'spark'
            }));
        }
    }

    createPowerUpEffect(x, y) {
        for (let i = 0; i < 15; i++) {
            const angle = (Math.PI * 2 * i) / 15;
            const speed = 30;
            
            this.addParticle(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 2.0,
                size: 3,
                color: '#00ffff',
                friction: 0.98,
                type: 'star'
            }));
        }
    }

    createThrusterEffect(x, y, angle) {
        // Create thruster particles behind the player ship
        for (let i = 0; i < 3; i++) {
            const spreadAngle = angle + (Math.random() - 0.5) * 0.5;
            const speed = Math.random() * 50 + 20;
            
            this.addParticle(new Particle(x, y, {
                vx: Math.cos(spreadAngle) * -speed,
                vy: Math.sin(spreadAngle) * -speed,
                life: 0.3,
                size: Math.random() * 2 + 1,
                color: '#00aaff',
                friction: 0.95,
                type: 'circle'
            }));
        }
    }

    createAsteroidDebris(x, y, count = 8) {
        const colors = ['#8b7355', '#a0522d', '#696969'];
        
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 80 + 20;
            const color = colors[Math.floor(Math.random() * colors.length)];
            
            this.addParticle(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 2.0,
                size: Math.random() * 3 + 1,
                color: color,
                friction: 0.97,
                gravity: 20,
                type: 'circle'
            }));
        }
    }

    update(deltaTime) {
        // Update particles
        this.particles = this.particles.filter(particle => particle.update(deltaTime));

        // Update background stars
        this.backgroundStars.forEach(star => {
            star.y += star.speed * deltaTime;
            star.twinkle += deltaTime * 0.005;
            
            // Reset star position when it goes off screen
            if (star.y > window.innerHeight + 10) {
                star.y = -10;
                star.x = Math.random() * window.innerWidth;
            }
        });
    }

    renderBackgroundStars(ctx) {
        ctx.save();
        this.backgroundStars.forEach(star => {
            const brightness = star.brightness + Math.sin(star.twinkle) * 0.3;
            ctx.globalAlpha = Math.max(0.1, brightness);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(star.x - star.size/2, star.y - star.size/2, star.size, star.size);
        });
        ctx.restore();
    }

    render(ctx) {
        this.particles.forEach(particle => particle.render(ctx));
    }

    clear() {
        this.particles = [];
    }

    getParticleCount() {
        return this.particles.length;
    }
}

// Global particle system instance
const particleSystem = new ParticleSystem();

/**
 * Game Entities for Cosmic Defender
 * Contains Player, Bullet, Asteroid, Enemy, and PowerUp classes
 */

class Vector2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    add(vector) {
        this.x += vector.x;
        this.y += vector.y;
        return this;
    }

    multiply(scalar) {
        this.x *= scalar;
        this.y *= scalar;
        return this;
    }

    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    normalize() {
        const len = this.length();
        if (len > 0) {
            this.x /= len;
            this.y /= len;
        }
        return this;
    }

    copy() {
        return new Vector2(this.x, this.y);
    }
}

class Player {
    constructor(x, y) {
        this.position = new Vector2(x, y);
        this.velocity = new Vector2();
        this.angle = -Math.PI / 2; // Pointing up
        this.size = 15;
        this.speed = 300;
        this.maxSpeed = 400;
        this.friction = 0.95;
        this.health = 3;
        this.maxHealth = 3;
        this.invulnerable = false;
        this.invulnerabilityTime = 0;
        this.lastShot = 0;
        this.shootCooldown = 150; // milliseconds
        this.powerUps = {
            rapidFire: { active: false, timeLeft: 0 },
            shield: { active: false, timeLeft: 0 },
            multiShot: { active: false, timeLeft: 0 }
        };
        this.thrusterActive = false;
    }

    update(deltaTime, input) {
        this.handleInput(input, deltaTime);
        this.updatePosition(deltaTime);
        this.updatePowerUps(deltaTime);
        this.updateInvulnerability(deltaTime);
        this.constrainToScreen();
    }

    handleInput(input, deltaTime) {
        const acceleration = 600;
        this.thrusterActive = false;

        // Movement
        if (input.up) {
            this.velocity.y -= acceleration * deltaTime / 1000;
            this.thrusterActive = true;
        }
        if (input.down) {
            this.velocity.y += acceleration * deltaTime / 1000;
        }
        if (input.left) {
            this.velocity.x -= acceleration * deltaTime / 1000;
        }
        if (input.right) {
            this.velocity.x += acceleration * deltaTime / 1000;
        }

        // Limit max speed
        const speed = this.velocity.length();
        if (speed > this.maxSpeed) {
            this.velocity.normalize().multiply(this.maxSpeed);
        }

        // Shooting
        if (input.shoot && this.canShoot()) {
            this.shoot();
        }
    }

    updatePosition(deltaTime) {
        this.position.add(this.velocity.copy().multiply(deltaTime / 1000));
        this.velocity.multiply(this.friction);

        // Create thruster effect
        if (this.thrusterActive) {
            const thrusterX = this.position.x - Math.cos(this.angle) * this.size;
            const thrusterY = this.position.y - Math.sin(this.angle) * this.size;
            particleSystem.createThrusterEffect(thrusterX, thrusterY, this.angle);
        }
    }

    updatePowerUps(deltaTime) {
        Object.keys(this.powerUps).forEach(key => {
            const powerUp = this.powerUps[key];
            if (powerUp.active) {
                powerUp.timeLeft -= deltaTime;
                if (powerUp.timeLeft <= 0) {
                    powerUp.active = false;
                    powerUp.timeLeft = 0;
                }
            }
        });
    }

    updateInvulnerability(deltaTime) {
        if (this.invulnerable) {
            this.invulnerabilityTime -= deltaTime;
            if (this.invulnerabilityTime <= 0) {
                this.invulnerable = false;
            }
        }
    }

    constrainToScreen() {
        const margin = this.size;
        this.position.x = Math.max(margin, Math.min(window.innerWidth - margin, this.position.x));
        this.position.y = Math.max(margin, Math.min(window.innerHeight - margin, this.position.y));
    }

    canShoot() {
        const now = Date.now();
        const cooldown = this.powerUps.rapidFire.active ? this.shootCooldown / 3 : this.shootCooldown;
        return now - this.lastShot > cooldown;
    }

    shoot() {
        this.lastShot = Date.now();
        const bullets = [];

        if (this.powerUps.multiShot.active) {
            // Triple shot
            for (let i = -1; i <= 1; i++) {
                const angle = this.angle + i * 0.3;
                bullets.push(new Bullet(
                    this.position.x + Math.cos(angle) * this.size,
                    this.position.y + Math.sin(angle) * this.size,
                    angle,
                    true
                ));
            }
        } else {
            // Single shot
            bullets.push(new Bullet(
                this.position.x + Math.cos(this.angle) * this.size,
                this.position.y + Math.sin(this.angle) * this.size,
                this.angle,
                true
            ));
        }

        audioManager.play('laser');
        return bullets;
    }

    takeDamage(amount = 1) {
        if (this.invulnerable || this.powerUps.shield.active) return false;

        this.health -= amount;
        this.invulnerable = true;
        this.invulnerabilityTime = 2000; // 2 seconds of invulnerability

        if (this.health <= 0) {
            this.health = 0;
            return true; // Player died
        }

        audioManager.play('hit');
        return false;
    }

    activatePowerUp(type, duration = 10000) {
        if (this.powerUps[type]) {
            this.powerUps[type].active = true;
            this.powerUps[type].timeLeft = duration;
            audioManager.play('powerUp');
        }
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.angle + Math.PI / 2);

        // Flash when invulnerable
        if (this.invulnerable && Math.floor(Date.now() / 100) % 2) {
            ctx.globalAlpha = 0.5;
        }

        // Draw shield effect
        if (this.powerUps.shield.active) {
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, this.size + 5, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Draw ship
        ctx.fillStyle = '#00aaff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(0, -this.size);
        ctx.lineTo(-this.size * 0.6, this.size * 0.8);
        ctx.lineTo(0, this.size * 0.4);
        ctx.lineTo(this.size * 0.6, this.size * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }
}

class Bullet {
    constructor(x, y, angle, isPlayerBullet = true) {
        this.position = new Vector2(x, y);
        this.velocity = new Vector2(
            Math.cos(angle) * (isPlayerBullet ? 600 : 300),
            Math.sin(angle) * (isPlayerBullet ? 600 : 300)
        );
        this.size = isPlayerBullet ? 3 : 4;
        this.isPlayerBullet = isPlayerBullet;
        this.life = 2000; // 2 seconds
        this.damage = 1;
    }

    update(deltaTime) {
        this.position.add(this.velocity.copy().multiply(deltaTime / 1000));
        this.life -= deltaTime;

        // Remove if off screen or expired
        return this.life > 0 && 
               this.position.x > -50 && this.position.x < window.innerWidth + 50 &&
               this.position.y > -50 && this.position.y < window.innerHeight + 50;
    }

    render(ctx) {
        ctx.save();
        ctx.fillStyle = this.isPlayerBullet ? '#00ffff' : '#ff6b6b';
        ctx.shadowColor = this.isPlayerBullet ? '#00ffff' : '#ff6b6b';
        ctx.shadowBlur = 5;
        
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }

    checkCollision(entity) {
        const dx = this.position.x - entity.position.x;
        const dy = this.position.y - entity.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < this.size + entity.size;
    }
}

class Asteroid {
    constructor(x, y, size = 'large') {
        this.position = new Vector2(x, y);
        this.sizeType = size;
        this.size = this.getSizeValue(size);
        this.velocity = new Vector2(
            (Math.random() - 0.5) * 100,
            Math.random() * 50 + 50
        );
        this.rotation = 0;
        this.rotationSpeed = (Math.random() - 0.5) * 0.005;
        this.health = this.getHealthValue(size);
        this.maxHealth = this.health;
        this.vertices = this.generateVertices();
    }

    getSizeValue(size) {
        switch (size) {
            case 'small': return 15;
            case 'medium': return 25;
            case 'large': return 40;
            default: return 25;
        }
    }

    getHealthValue(size) {
        switch (size) {
            case 'small': return 1;
            case 'medium': return 2;
            case 'large': return 3;
            default: return 2;
        }
    }

    generateVertices() {
        const vertices = [];
        const points = 8;
        for (let i = 0; i < points; i++) {
            const angle = (i / points) * Math.PI * 2;
            const radius = this.size * (0.8 + Math.random() * 0.4);
            vertices.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius
            });
        }
        return vertices;
    }

    update(deltaTime) {
        this.position.add(this.velocity.copy().multiply(deltaTime / 1000));
        this.rotation += this.rotationSpeed * deltaTime;

        // Wrap around screen
        if (this.position.x < -this.size) {
            this.position.x = window.innerWidth + this.size;
        } else if (this.position.x > window.innerWidth + this.size) {
            this.position.x = -this.size;
        }

        if (this.position.y > window.innerHeight + this.size) {
            this.position.y = -this.size;
            this.position.x = Math.random() * window.innerWidth;
        }

        return true;
    }

    takeDamage(amount = 1) {
        this.health -= amount;
        if (this.health <= 0) {
            return this.destroy();
        }
        return null;
    }

    destroy() {
        particleSystem.createExplosion(this.position.x, this.position.y, { count: 15 });
        particleSystem.createAsteroidDebris(this.position.x, this.position.y, 6);
        audioManager.play('explosion');

        // Return smaller asteroids if this was a large one
        const fragments = [];
        if (this.sizeType === 'large') {
            for (let i = 0; i < 2; i++) {
                const fragment = new Asteroid(this.position.x, this.position.y, 'medium');
                fragment.velocity = new Vector2(
                    (Math.random() - 0.5) * 150,
                    (Math.random() - 0.5) * 150
                );
                fragments.push(fragment);
            }
        } else if (this.sizeType === 'medium') {
            for (let i = 0; i < 2; i++) {
                const fragment = new Asteroid(this.position.x, this.position.y, 'small');
                fragment.velocity = new Vector2(
                    (Math.random() - 0.5) * 200,
                    (Math.random() - 0.5) * 200
                );
                fragments.push(fragment);
            }
        }

        return fragments;
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.rotation);

        // Health-based color
        const healthRatio = this.health / this.maxHealth;
        const red = Math.floor(255 * (1 - healthRatio));
        const brown = Math.floor(139 * healthRatio);
        
        ctx.fillStyle = `rgb(${139 + red}, ${brown}, 69)`;
        ctx.strokeStyle = '#8b7355';
        ctx.lineWidth = 2;

        ctx.beginPath();
        this.vertices.forEach((vertex, index) => {
            if (index === 0) {
                ctx.moveTo(vertex.x, vertex.y);
            } else {
                ctx.lineTo(vertex.x, vertex.y);
            }
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    checkCollision(entity) {
        const dx = this.position.x - entity.position.x;
        const dy = this.position.y - entity.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < this.size + entity.size;
    }
}

class Enemy {
    constructor(x, y, type = 'basic') {
        this.position = new Vector2(x, y);
        this.type = type;
        this.size = 20;
        this.velocity = new Vector2(0, 100);
        this.health = 2;
        this.lastShot = 0;
        this.shootCooldown = 2000;
        this.movePattern = 'straight';
        this.time = 0;
    }

    update(deltaTime, playerPosition) {
        this.time += deltaTime;
        this.updateMovement(deltaTime, playerPosition);
        this.position.add(this.velocity.copy().multiply(deltaTime / 1000));

        // Remove if off screen
        return this.position.y < window.innerHeight + 100;
    }

    updateMovement(deltaTime, playerPosition) {
        switch (this.movePattern) {
            case 'straight':
                // No change to velocity
                break;
            case 'zigzag':
                this.velocity.x = Math.sin(this.time * 0.003) * 100;
                break;
            case 'homing':
                const dx = playerPosition.x - this.position.x;
                const dy = playerPosition.y - this.position.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance > 0) {
                    this.velocity.x += (dx / distance) * 50 * deltaTime / 1000;
                    this.velocity.y += (dy / distance) * 30 * deltaTime / 1000;
                }
                break;
        }
    }

    canShoot() {
        return Date.now() - this.lastShot > this.shootCooldown;
    }

    shoot(playerPosition) {
        if (!this.canShoot()) return null;

        this.lastShot = Date.now();
        const angle = Math.atan2(
            playerPosition.y - this.position.y,
            playerPosition.x - this.position.x
        );

        return new Bullet(this.position.x, this.position.y, angle, false);
    }

    takeDamage(amount = 1) {
        this.health -= amount;
        if (this.health <= 0) {
            particleSystem.createExplosion(this.position.x, this.position.y, { 
                count: 10,
                colors: ['#ff6b6b', '#ff8e53', '#ffd93d']
            });
            audioManager.play('explosion');
            return true;
        }
        return false;
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.position.x, this.position.y);

        // Draw enemy ship
        ctx.fillStyle = '#ff6b6b';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, this.size);
        ctx.lineTo(-this.size * 0.7, -this.size * 0.7);
        ctx.lineTo(0, -this.size * 0.3);
        ctx.lineTo(this.size * 0.7, -this.size * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    checkCollision(entity) {
        const dx = this.position.x - entity.position.x;
        const dy = this.position.y - entity.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < this.size + entity.size;
    }
}

class PowerUp {
    constructor(x, y, type) {
        this.position = new Vector2(x, y);
        this.type = type; // 'rapidFire', 'shield', 'multiShot', 'health'
        this.size = 12;
        this.velocity = new Vector2(0, 80);
        this.rotation = 0;
        this.rotationSpeed = 0.005;
        this.pulseTime = 0;
    }

    update(deltaTime) {
        this.position.add(this.velocity.copy().multiply(deltaTime / 1000));
        this.rotation += this.rotationSpeed * deltaTime;
        this.pulseTime += deltaTime * 0.005;

        // Remove if off screen
        return this.position.y < window.innerHeight + 50;
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.rotation);

        const pulse = 1 + Math.sin(this.pulseTime) * 0.2;
        ctx.scale(pulse, pulse);

        // Draw power-up based on type
        ctx.lineWidth = 2;
        ctx.strokeStyle = this.getColor();
        ctx.fillStyle = this.getColor();
        ctx.globalAlpha = 0.8;

        switch (this.type) {
            case 'rapidFire':
                this.drawRapidFire(ctx);
                break;
            case 'shield':
                this.drawShield(ctx);
                break;
            case 'multiShot':
                this.drawMultiShot(ctx);
                break;
            case 'health':
                this.drawHealth(ctx);
                break;
        }

        ctx.restore();
    }

    getColor() {
        switch (this.type) {
            case 'rapidFire': return '#ffd93d';
            case 'shield': return '#00ffff';
            case 'multiShot': return '#ff6b6b';
            case 'health': return '#4ecdc4';
            default: return '#ffffff';
        }
    }

    drawRapidFire(ctx) {
        // Draw lightning bolt
        ctx.beginPath();
        ctx.moveTo(-this.size * 0.3, -this.size * 0.8);
        ctx.lineTo(this.size * 0.1, -this.size * 0.2);
        ctx.lineTo(-this.size * 0.1, 0);
        ctx.lineTo(this.size * 0.3, this.size * 0.8);
        ctx.lineTo(-this.size * 0.1, this.size * 0.2);
        ctx.lineTo(this.size * 0.1, 0);
        ctx.closePath();
        ctx.fill();
    }

    drawShield(ctx) {
        // Draw shield outline
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 0.8, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 0.5, 0, Math.PI * 2);
        ctx.stroke();
    }

    drawMultiShot(ctx) {
        // Draw three arrows
        for (let i = -1; i <= 1; i++) {
            ctx.save();
            ctx.rotate(i * 0.3);
            ctx.beginPath();
            ctx.moveTo(0, -this.size * 0.8);
            ctx.lineTo(-this.size * 0.3, -this.size * 0.3);
            ctx.lineTo(0, -this.size * 0.5);
            ctx.lineTo(this.size * 0.3, -this.size * 0.3);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    }

    drawHealth(ctx) {
        // Draw cross
        const crossSize = this.size * 0.6;
        const thickness = crossSize * 0.3;
        
        ctx.fillRect(-thickness / 2, -crossSize / 2, thickness, crossSize);
        ctx.fillRect(-crossSize / 2, -thickness / 2, crossSize, thickness);
    }

    checkCollision(entity) {
        const dx = this.position.x - entity.position.x;
        const dy = this.position.y - entity.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < this.size + entity.size;
    }

    apply(player) {
        switch (this.type) {
            case 'rapidFire':
                player.activatePowerUp('rapidFire', 8000);
                break;
            case 'shield':
                player.activatePowerUp('shield', 10000);
                break;
            case 'multiShot':
                player.activatePowerUp('multiShot', 12000);
                break;
            case 'health':
                player.health = Math.min(player.maxHealth, player.health + 1);
                audioManager.play('powerUp');
                break;
        }

        particleSystem.createPowerUpEffect(this.position.x, this.position.y);
    }
}

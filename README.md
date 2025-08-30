# Cosmic Defender

## Overview

Cosmic Defender is a browser-based space arcade game built with vanilla HTML5, CSS3, and JavaScript. Players control a spaceship to defend against asteroids and enemy ships while collecting power-ups. The game features responsive controls for both desktop and mobile devices, particle effects, procedurally generated audio, and a complete game state management system with menus, scoring, and high score tracking.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Single-page application** using vanilla JavaScript with no frameworks
- **Module-based structure** with separate files for different game systems:
  - `game.js` - Main game loop and state management
  - `entities.js` - Game objects (Player, Bullets, Asteroids, Enemies, PowerUps)
  - `particles.js` - Visual effects system
  - `audio.js` - Sound generation using Web Audio API
- **HTML5 Canvas** for real-time 2D rendering
- **CSS3** for UI styling with space-themed design and animations

### Game Engine Design
- **Entity-Component pattern** with base classes for game objects
- **Vector2 math system** for position, velocity, and physics calculations
- **Game state machine** managing menu, playing, paused, and game over states
- **Frame-based game loop** using requestAnimationFrame for smooth 60fps performance
- **Delta time** calculations for frame-rate independent movement

### Input System
- **Cross-platform input handling** supporting both keyboard and touch controls
- **Keyboard mapping** for WASD/Arrow keys + Spacebar
- **Touch controls** with move-to-touch and tap-to-shoot mechanics
- **Mobile detection** for adaptive UI and control schemes

### Audio System
- **Procedural audio generation** using Web Audio API
- **Real-time synthesis** for laser, explosion, power-up, and ambient sounds
- **Audio context management** with fallback for unsupported browsers
- **Volume control** with master gain node

### Rendering System
- **Canvas 2D API** for hardware-accelerated graphics
- **Particle system** for explosion effects and visual feedback
- **Animated starfield background** using CSS gradients and animations
- **Responsive design** adapting to different screen sizes

### Game Mechanics
- **Physics simulation** with collision detection, momentum, and friction
- **Spawning systems** for enemies, asteroids, and power-ups
- **Scoring and progression** with level-based difficulty scaling
- **Local storage** for persistent high score tracking

## External Dependencies

### Browser APIs
- **HTML5 Canvas API** - 2D rendering and graphics
- **Web Audio API** - Real-time audio synthesis and playback
- **LocalStorage API** - High score persistence
- **Touch Events API** - Mobile touch input handling
- **RequestAnimationFrame API** - Smooth game loop timing

### Web Technologies
- **HTML5** - Document structure and canvas element
- **CSS3** - Styling, animations, and responsive layout
- **Vanilla JavaScript (ES6+)** - Game logic and functionality

No external libraries, frameworks, or third-party services are used. The game is completely self-contained and runs entirely in the browser without requiring any server-side components or external API calls.
/**
 * TouchControls — Mobile touch controls for motorcycle simulation
 */

import { Vector2 } from 'three';

// Virtual joystick configuration
const JOYSTICK_CONFIG = {
    minRadius: 30,
    maxRadius: 75,
    deadZone: 15
};

export class TouchInputHandler {
    constructor() {
        this.enabled = false;
        this.joystickActive = false;
        
        // Touch states
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.currentTouchX = 0;
        this.currentTouchY = 0;

        // Input state
        this.forward = 0;    // -1 to 1
        this.left = 0;       // -1 to 1

        // Event listeners bound on init
        this.bindEvents();
    }

    bindEvents() {
        document.addEventListener('touchstart', (e) => this.handleStart(e), { passive: false });
        document.addEventListener('touchmove', (e) => this.handleMove(e), { passive: false });
        document.addEventListener('touchend', (e) => this.handleEnd(e), { passive: true });
    }

    handleStart(e) {
        if (!this.enabled) return;
        
        e.preventDefault();
        const touch = e.touches[0];
        
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
        this.currentTouchX = touch.clientX;
        this.currentTouchY = touch.clientY;
        
        this.joystickActive = true;
    }

    handleMove(e) {
        if (!this.enabled || !this.joystickActive) return;
        
        e.preventDefault();
        
        const touch = e.touches[0];
        this.currentTouchX = touch.clientX;
        this.currentTouchY = touch.clientY;
    }

    handleEnd(e) {
        if (!this.enabled) return;
        
        this.joystickActive = false;
        this.currentTouchX = 0;
        this.currentTouchY = 0;
        this.touchStartX = 0;
        this.touchStartY = 0;
    }

    update() {
        if (!this.enabled) return null;
        
        if (!this.joystickActive) {
            return { forward: 0, left: 0 };
        }

        const dx = this.currentTouchX - this.touchStartX;
        const dy = this.currentTouchY - this.touchStartY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Apply dead zone
        if (distance < JOYSTICK_CONFIG.deadZone) {
            return { forward: 0, left: 0 };
        }

        // Normalize based on distance from center
        const normalizedDist = Math.min(distance / JOYSTICK_CONFIG.maxRadius, 1);
        
        // Forward/backward based on Y axis
        this.forward = -dy / (JOYSTICK_CONFIG.maxRadius + dy);
        
        // Left/right based on X axis
        this.left = dx / (JOYSTICK_CONFIG.maxRadius + dx);

        // Clamp values to -1 to 1
        this.forward = Math.max(-1, Math.min(1, this.forward));
        this.left = Math.max(-1, Math.min(1, this.left));

        return {
            forward: this.forward,
            left: this.left,
            brake: false,
            turnLeft: this.left < -0.5,
            turnRight: this.left > 0.5
        };
    }

    enable() {
        this.enabled() = true;
    }

    disable() {
        this.enabled = false;
        this.joystickActive = false;
        this.forward = 0;
        this.left = 0;
    }
}   
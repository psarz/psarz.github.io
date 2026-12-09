/**
 * Game — Main game loop and state management
 * Wraps existing animation logic while enabling new features
 */

import { initGame, cleanup } from './SceneManager.js';

// ============================================================================
// GAME STATE (preserves original game.js variables from lines 1457-1492)
// These will be migrated to proper reactive state eventually
// ============================================================================

export let keys = new Set();
export let touchMoveX = 0;
export let touchMoveZ = 0;
export let gyroSteeringEnabled = false;
export let gyroSteeringTarget = 0;
export let gyroSteering = 0;
export let gyroNeutralAngle = null;
export let clock = null;

// Game state flags (from game.js lines 1505-1517)
export let paused = true;
export let started = false;
export let bikeViewerOpen = false;
export let lateralOffset = 0;
export let vehicleSpeedKmh = 0;
export let raceScore = 0;
export let difficultyLevel = 0;
export let distanceKm = 0;
export let wasOffRoad = false;
export let offRoadDuration = 0;
export let crashing = false;
export let crashProgress = 0;
export let crashDirection = 1;
export let gameOver = false;
export let replaying = false;

// -----------------------------------------------------------------------------
// Input handling (extracts keyboard/touch events from game.js lines 2185-2317)
// -----------------------------------------------------------------------------

export function processInput(delta) {
    if (!started || paused) return { moveX: 0, moveZ: 0 };

    // Keyboard input (from game.js line 2263)
    let moveX = 0;
    let moveZ = 0;

    if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveX += 1;
    if (keys.has('w') || keys.has('arrowup')) moveZ -= 1;
    if (keys.has('s') || keys.has('arrowdown')) moveZ += 1;

    // Gyroscope input (from game.js lines 2246-2249)
    if (gyroSteeringEnabled && moveX === 0) {
        gyroSteering = THREE.MathUtils.damp(gyroSteering, gyroSteeringTarget, 8, delta);
        moveX = gyroSteering;
    }

    // Normalize diagonal movement (from game.js line 2273)
    const length = Math.hypot(moveX, moveZ) || 1;
    moveX /= length;
    moveZ /= length;

    return { moveX, moveZ };
}

// -----------------------------------------------------------------------------
// Animation loop wrapper (extracts logic from game.js line 2304-2320)
// This is where we'll gradually replace arcade physics with realistic model
// -----------------------------------------------------------------------------

import * as THREE from 'three';

export function animateLoop() {
    if (!clock) clock = new THREE.Clock();
    
    requestAnimationFrame(() => animateLoop());
    
    const delta = Math.min(clock.getDelta(), 0.05); // Cap at 50ms to prevent jumps
    
    const gameActive = !paused && started && !bikeViewerOpen && !crashing && !gameOver;

    if (!clock) clock = new THREE.Clock();

    // TODO: Replace this with realistic motorcycle physics
    // Currently calling original updateAvatar from game.js
    // This will be replaced in Milestone 4 (Physics Layer)
    
    let moveX = 0;
    let moveZ = 0;

    if (gameActive) {
        const { moveX: kMoveX, moveZ: kMoveZ } = processInput(delta);
        moveX = kMoveX;
        moveZ = kMoveZ;

        // Gyroscope input (from game.js line 2246-2249)
        if (gyroSteeringEnabled && moveX === 0) {
            gyroSteering = THREE.MathUtils.damp(gyroSteering, gyroSteeringTarget, 8, delta);
            moveX = gyroSteering;
        }

        // Normalize diagonal movement (from game.js line 2273)
        const length = Math.hypot(moveX, moveZ) || 1;
        moveX /= length;
        moveZ /= length;
    }

    // Call original updateAvatar while preserving functionality
    if (avatar && avatar.update) {
        // Once we replace this with custom physics, call motorcycle.updatePhysics()
        avatar.update(delta, moveX, moveZ, gameActive);
    }

    // Update UI and display (from game.js lines 2310-2317)
    if (avatar && avatar.dashboard && typeof setDashboardSpeed === 'function') {
        const speed = Math.min(500, Math.round(Math.abs(vehicleSpeedKmh)));
        setDashboardSpeed(avatar.dashboard, speed);
    }

    // TODO: Replace with CameraController once that's implemented
    updateCamera(delta, gameActive);
}

// -----------------------------------------------------------------------------
// Camera updates (from game.js lines 2304-2317)
// Will be replaced by CameraController module in Milestone 5
// -----------------------------------------------------------------------------

export function updateCamera(delta, gameActive) {
    if (!avatar || !camera) return;

    const fallAmount = crashing ? THREE.MathUtils.smoothstep(crashProgress, 0, 1) : 0;
    const heading = avatar.group.rotation.y;

    if (bikeViewerOpen) {
        // Bike viewer mode (from game.js lines 2306-2310)
        const bikeViewerTarget = new THREE.Vector3(0, 1.03, -.48);
        const horizontalDistance = Math.cos(bikeViewerPitch || 0) * bikeViewerDistance || 5.3;
        
        camera.position.set(
            (bikeViewerYaw || Math.PI - .68) + Math.sin((bikeViewerYaw || Math.PI - .68)) * horizontalDistance,
            1.03 + Math.sin(bikeViewerPitch || 0) * bikeViewerDistance,
            -.48 + Math.cos((bikeViewerYaw || Math.PI - .68)) * bikeViewerDistance
        );
        
        if (camera.lookAt) {
            camera.lookAt(0, 1.03, -.48);
        }
    } else if (!gameActive) {
        // Wait mode or paused
        return;
    } else {
        // Default: First-person view (from game.js lines 2316-2320)
        const firstPersonOffset = new THREE.Vector3();
        firstPersonOffset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, heading);
        
        camera.position.set(
            avatar.group.position.x + firstPersonOffset.x - moveX * .12,
            avatar.group.position.y + firstPersonOffset.y - .8,
            avatar.group.position.z + firstPersonOffset.z - Math.cos(heading) * 24
        );
        
        const lookAtTarget = new THREE.Vector3();
        lookAtTarget.set(
            camera.position.x - Math.sin(heading) * 24,
            camera.position.y - .8,
            camera.position.z - Math.cos(heading) * 24
        );
        
        if (camera.lookAt) {
            camera.lookAt(lookAtTarget);
        }
    }
}

// -----------------------------------------------------------------------------
// Start/Stop game loop control
// -----------------------------------------------------------------------------

export function startGameLoop() {
    animateLoop();
}

export function stopGameLoop() {
    // In real implementation, we'd use a reference to cancel the loop
    // For now, just pause updates
    clock?.pause();
}

// Export for use by HTML entry point
export const game = {
    version: '2.0.0',
    ready: false,
};

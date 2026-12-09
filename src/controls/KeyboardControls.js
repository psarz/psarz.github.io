/**
 * KeyboardControls — Handles all keyboard input for motorcycle
 * Extracts and preserves original game.js keyboard handling (lines 2185-2317)
 */

import { keys as globalKeys, gyroSteeringEnabled } from '../core/Game.js';
import * as THREE from 'three';

// ============================================================================
// KEY CODE MAPPING (preserves original key detection from game.js line 2260-2278)
// ============================================================================

const MOVEMENT_KEYS = [
    'w', 'a', 's', 'd', 
    'arrowup', 'arrowdown', 'arrowleft', 'arrowright'
];

// -----------------------------------------------------------------------------
// Install keyboard event listeners (preserves original from game.js line 2260)
// ============================================================================

export function installKeyboardControls() {
    // Keyboard press handler (from game.js lines 2261-2279)
    window.addEventListener('keydown', (event) => {
        const key = event.key.toLowerCase();
        
        // Movement keys (from game.js line 2261-2265)
        if (MOVEMENT_KEYS.includes(key)) {
            event.preventDefault();
            
            // Only add key if not paused/ended/game over states
            if (!globalKeys?.paused && !globalKeys.started) {
                globalKeys.add(key);
            } else if (globalKeys?.started && !globalKeys.paused && 
                      !globalKeys.bikeViewerOpen && 
                      !globalKeys.crashing && 
                      !globalKeys.gameOver &&
                      !globalKeys.replaying) {
                globalKeys.add(key);
            }
        }

        // Escape key handling (from game.js lines 2268-2279)
        if (key === 'escape') {
            if (globalKeys?.replaying) {
                finishCrashReplay();
            } else if (globalKeys?.bikeViewerOpen) {
                globalKeys.bikeViewerOpen = false;
                document.body.classList.remove('bike-viewing');
                globalKeys.paused = !globalKeys.started;
            } else if (!globalKeys?.helpScreenHidden) {
                closeHelpScreen();
                globalKeys.paused = !globalKeys.started;
            }
        }
    }, { passive: false });

    // Keyboard release handler (from game.js line 2282)
    window.addEventListener('keyup', (event) => {
        if (globalKeys) {
            globalKeys.delete(event.key.toLowerCase());
        }
    });

    // Window blur clears input (from game.js lines 2285-2289)
    window.addEventListener('blur', () => {
        if (globalKeys) {
            Object.assign(globalKeys, {
                keys: new Set(),
                gyroSteeringTarget: 0,
                gyroSteering: 0,
                gyroNeutralAngle: null
            });
        }
    });

    console.log('Keyboard controls installed');
}

// -----------------------------------------------------------------------------
// Gyroscope handling (preserves original from game.js lines 2285-2310)
// ============================================================================

export function installGyroscopeControls() {
    // Device orientation handler (from game.js line 2237)
    if ('deviceOrientation' in window || 'DeviceOrientationEvent' in window) {
        const handleDeviceOrientation = (event) => {
            if (!globalKeys?.gyroSteeringEnabled || !Number.isFinite(event.gamma)) return;
            
            if (globalKeys.gyroNeutralAngle === null) {
                globalKeys.gyroNeutralAngle = event.gamma;
                return;
            }
            
            globalKeys.gyroSteeringTarget = THREE.MathUtils.clamp(
                (event.gamma - globalKeys.gyroNeutralAngle) / 22,
                -1,
                1
            );
        };

        // iOS permission handling (from game.js lines 2239-2247)
        const toggleGyroSteering = () => {
            if (!globalKeys?.gyroSteeringEnabled) {
                if (!globalKeys.gyroSteeringEnabled) return;
                
                globalKeys.gyroSteeringEnabled = false;
                globalKeys.gyroSteeringTarget = 0;
                globalKeys.gyroSteering = 0;
                globalKeys.gyroNeutralAngle = null;
                
                window.removeEventListener('deviceorientation', handleDeviceOrientation);
                
                console.log('Gyroscope controls disabled');
            } else {
                const orientationApi = window.DeviceOrientationEvent;
                if (!orientationApi) return;

                // iOS 13+ permission request
                if (typeof orientationApi.requestPermission === 'function') {
                    orientationApi.requestPermission()
                        .then(permission => {
                            if (permission !== 'granted') return;
                            
                            globalKeys.gyroSteeringEnabled = true;
                            globalKeys.gyroSteeringTarget = 0;
                            globalKeys.gyroNeutralAngle = null;
                            window.addEventListener('deviceorientation', handleDeviceOrientation);
                        })
                        .catch(console.error);
                } else {
                    // Older iOS or non-iOS device
                    globalKeys.gyroSteeringEnabled = true;
                    globalKeys.gyroSteeringTarget = 0;
                    globalKeys.gyroNeutralAngle = null;
                    window.addEventListener('deviceorientation', handleDeviceOrientation);
                }
            }
        };

        return toggleGyroSteering;
    }

    console.log('Gyroscope not supported on this device');
    return null;
}

// -----------------------------------------------------------------------------
// Helper functions (from game.js lines 2197-2304)
// -----------------------------------------------------------------------------

export function finishCrashReplay() {
    globalKeys.replaying = false;
    console.log('Crash replay finished');
}

export function closeHelpScreen() {
    const helpScreen = document.querySelector('#help-screen');
    if (helpScreen) {
        helpScreen.hidden = true;
        globalKeys.helpScreenHidden = true;
    }
}

// -----------------------------------------------------------------------------
// Touch controls (from game.js lines 2215-2260)
// ============================================================================

let touchPointerId = null;
let touchOrigin = null;

export function installTouchControls() {
    // Pointer down on canvas (from game.js line 2286-2300)
    const gameCanvas = document.querySelector('#game-canvas');
    if (!gameCanvas) return;

    gameCanvas.addEventListener('pointerdown', (event) => {
        if (
            event.button !== 0 || 
            !event.isPrimary || 
            touchPointerId !== null ||
            globalKeys?.paused ||
            !globalKeys.started ||
            !globalKeys.helpScreenHidden ||
            globalKeys.bikeViewerOpen ||
            globalKeys.crashing ||
            globalKeys.gameOver ||
            event.target.closest('button, a, input, select, textarea, .screen:not([hidden]), #crash-replay')
        ) return;

        event.preventDefault();
        touchPointerId = event.pointerId;
        touchOrigin = { x: event.clientX, y: event.clientY };
    }, { passive: false });

    // Pointer move (from game.js line 2301-2302)
    if (touchPointerId !== null) {
        window.addEventListener('pointermove', (event) => {
            if (event.pointerId === touchPointerId) {
                const deltaX = event.clientX - touchOrigin.x;
                const deltaY = event.clientY - touchOrigin.y;

                // Update global touch input state
                if (globalKeys) {
                    globalKeys.touchMoveX = normalizeAxis(deltaX);
                    globalKeys.touchMoveZ = normalizeAxis(deltaY);
                }
            }
        }, { passive: true });

        // Pointer up/cancel clears touch input (from game.js lines 2304-2305)
        window.addEventListener('pointerup', (event) => {
            if (event.pointerId === touchPointerId) {
                touchPointerId = null;
                touchOrigin = null;
                globalKeys.touchMoveX = 0;
                globalKeys.touchMoveZ = 0;
            }
        });

        window.addEventListener('pointercancel', (event) => {
            if (event.pointerId === touchPointerId) {
                touchPointerId = null;
                touchOrigin = null;
                globalKeys.touchMoveX = 0;
                globalKeys.touchMoveZ = 0;
            }
        });
    }

    console.log('Touch controls installed');
}

// -----------------------------------------------------------------------------
// Input normalization helpers (from game.js lines 2218-2229)
// ============================================================================

function normalizeAxis(delta) {
    const radius = 72;
    const deadZone = 0.12;
    
    const axis = THREE.MathUtils.clamp(delta / radius, -1, 1);
    return Math.abs(axis) < deadZone ? 0 : Math.sign(axis) * (Math.abs(axis) - deadZone) / (1 - deadZone);
}

// -----------------------------------------------------------------------------
// Event handler for gyro toggle button
// ============================================================================

export function installGyroToggleHandler(gyroToggleElement) {
    if (!gyroToggleElement) return;

    gyroToggleElement.addEventListener('click', () => {
        if (!globalKeys?.gyroSteeringEnabled) return;

        const enable = !globalKeys.gyroSteeringEnabled;
        globalKeys.gyroSteeringEnabled = enable;
        
        if (enable) {
            globalKeys.gyroSteeringTarget = 0;
            globalKeys.gyroNeutralAngle = null;
            
            // Request iOS permission
            const orientationApi = window.DeviceOrientationEvent;
            if (orientationApi?.requestPermission) {
                orientationApi.requestPermission()
                    .then(permission => {
                        if (permission === 'granted') {
                            globalKeys.gyroSteeringEnabled = true;
                            globalKeys.gyroSteeringTarget = 0;
                            globalKeys.gyroNeutralAngle = null;
                            window.addEventListener('deviceorientation', handleDeviceOrientation);
                        } else {
                            console.log('Gyroscope permission denied');
                        }
                    })
                    .catch(console.error);
            } else {
                globalKeys.gyroSteeringEnabled = true;
                globalKeys.gyroSteeringTarget = 0;
                globalKeys.gyroNeutralAngle = null;
                window.addEventListener('deviceorientation', handleDeviceOrientation);
            }
        } else {
            globalKeys.gyroSteeringEnabled = false;
            globalKeys.gyroSteeringTarget = 0;
            globalKeys.gyroSteering = 0;
            globalKeys.gyroNeutralAngle = null;
            window.removeEventListener('deviceorientation', handleDeviceOrientation);
        }
    });
}

function handleDeviceOrientation(event) {
    if (!globalKeys?.gyroSteeringEnabled || !Number.isFinite(event.gamma)) return;
    
    if (globalKeys.gyroNeutralAngle === null) {
        globalKeys.gyroNeutralAngle = event.gamma;
        return;
    }
    
    globalKeys.gyroSteeringTarget = THREE.MathUtils.clamp(
        (event.gamma - globalKeys.gyroNeutralAngle) / 22,
        -1,
        1
    );
}

export default {
    installKeyboardControls,
    installGyroscopeControls,
    installTouchControls,
    installGyroToggleHandler
};

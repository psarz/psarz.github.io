/**
 * CollisionManager — Handles collision detection and crash management
 * Detects ground contact, obstacles, and crash conditions
 */

import { GameMode } from './GameModeManager.js';

// ============================================================================
// COLLISION DETECTION UTILITIES
// ============================================================================

/**
 * Calculate distance between two 3D points
 */
function calculateDistance(x1, y1, z1, x2, y2, z2) {
    return Math.sqrt(
        Math.pow(x2 - x1, 2) + 
        Math.pow(y2 - y1, 2) + 
        Math.pow(z2 - z1, 2)
    );
}

/**
 * Check if point is within sphere (for collision detection)
 */
function isInSphere(point, sphere) {
    return calculateDistance(
        point.x, point.y, point.z,
        sphere.position.x, sphere.position.y, sphere.position.z
    ) < sphere.radius;
}

/**
 * AABB bounding box collision test
 */
function isAABBIntersecting(rect1, rect2) {
    return (
        Math.min(rect1.x1, rect1.x2) <= Math.max(rect2.x1, rect2.x2) &&
        Math.min(rect2.x1, rect2.x2) <= Math.max(rect1.x1, rect1.x2) &&
        Math.min(rect1.y1, rect1.y2) <= Math.max(rect2.y1, rect2.y2) &&
        Math.min(rect2.y1, rect2.y2) <= Math.max(rect1.y1, rect1.y2) &&
        Math.min(rect1.z1, rect1.z2) <= Math.max(rect2.z1, rect2.z2) &&
        Math.min(rect2.z1, rect2.z2) <= Math.max(rect1.z1, rect1.z2)
    );
}

// -----------------------------------------------------------------------------
// Raycast-based ground contact detection
// ============================================================================

export function detectGroundContact(position, forwardVector, upVector, rayLength) {
    // Raycast down from vehicle position to find ground
    const startPoint = new THREE.Vector3(
        position.x, 
        position.y + 1.0,  // Start above center of gravity
        position.z
    );
    
    const direction = new THREE.Vector3();
    direction.copy(forwardVector).sub(upVector);
    direction.normalize();
    
    direction.y = -1; // Ray pointing down
    direction.normalize();

    // Simplified raycast logic
    const groundHeight = position.y - 0.48; // Assume wheel radius is 0.48
    
    return {
        onGround: true,
        penetration: groundHeight > 0 ? groundHeight : 0,
        contactPoint: { x: position.x, y: groundHeight, z: position.z },
        surfaceNormal: new THREE.Vector3(0, 1, 0)
    };
}

// -----------------------------------------------------------------------------
// Motorcycle crash detection
// ============================================================================

export class CrashDetector {
    constructor(threshold = 2.5) {
        this.fallThreshold = threshold; // Angle above which we consider a fall (degrees)
        this.velocityThreshold = 15; // m/s minimum for crash detection
        
        this.crashEvents = [];
        this._crashHistory = [];
    }

    /**
     * Check if motorcycle has fallen/crashed
     */
    detectCrash(vehicleState, speedMps) {
        if (speedMps <= 0.1) return null; // No crash at very low speeds
        
        const state = vehicleState || {};
        const leanAngle = Math.abs(state.orientation.x * 180 / Math.PI);
        
        // Check for hard fall angle (> 45 degrees is a crash)
        if (leanAngle > this.fallThreshold) {
            return {
                crashed: true,
                fallAngle: leanAngle,
                speedAtCrash: speedMps,
                position: state.position?.clone() || new THREE.Vector3()
            };
        }

        // Check for rapid velocity change (impact)
        if (state.velocity && this._crashHistory.length > 0) {
            const previousVelocity = this._crashHistory[this._crashHistory.length - 1];
            const velocityChange = Math.abs(state.velocity.x - previousVelocity);
            
            if (velocityChange > this.velocityThreshold * 2) {
                return {
                    crashed: true,
                    impact: true,
                    speedChange: velocityChange,
                    position: state.position?.clone() || new THREE.Vector3()
                };
            }
        }

        return null;
    }

    /**
     * Record crash event for replay
     */
    recordCrash(frameIndex, vehicleState, isCrashing) {
        this.crashEvents.push({
            frameIndex,
            time: Date.now(),
            state: vehicleState,
            isCrashing
        });

        // Limit stored events to last 2 seconds of crash (original from game.js)
        const maxFrames = 30; // ~0.5 seconds at 60fps
        while (this.crashEvents.length > maxFrames) {
            this.crashEvents.shift();
        }
    }

    /**
     * Get stored crash frames for replay
     */
    getCrashFrames() {
        return this.crashEvents;
    }

    /**
     * Clear crash history
     */
    clearHistory() {
        this.crashEvents = [];
        this._crashHistory = [];
    }

    /**
     * Trigger crash state manually
     */
    triggerCrash(vehicleState) {
        return {
            crashed: true,
            position: vehicleState?.position?.clone() || new THREE.Vector3(),
            rotation: vehicleState?.orientation?.copy() || new THREE.Quaternion(),
            fallDirection: Math.random() > 0.5 ? 1 : -1
        };
    }
}

// -----------------------------------------------------------------------------
// Vehicle state validation (ensures physics is within reasonable limits)
// ============================================================================

export class VehicleValidator {
    constructor(config = {}) {
        this.config = {
            maxLeanAngle: Math.PI / 2.5, // Max 36 degrees lean before invalid
            minGroundContactHeight: -0.1,
            maxPositionChangePerFrame: 20, // meters/frame
            ...config
        };

        this.validationWarnings = [];
    }

    /**
     * Validate motorcycle state is within reasonable limits
     */
    validate(state) {
        const results = { valid: true, warnings: [] };

        if (!state || !state.position) {
            results.valid = false;
            results.warnings.push('No position data in state');
            return results;
        }

        // Check vertical position (should not penetrate ground)
        if (state.position.y < this.config.minGroundContactHeight) {
            results.valid = false;
            results.warnings.push(`Vehicle penetrated ground at y=${state.position.y.toFixed(3)}`);
        }

        // Check lean angle is reasonable
        const leanAngle = Math.abs(state.orientation.x * 180 / Math.PI);
        if (leanAngle > this.config.maxLeanAngle) {
            results.valid = false;
            results.warnings.push(`Excessive lean angle: ${leanAngle.toFixed(2)}°`);
        }

        // Check position change is reasonable per frame
        if (state.velocity && Math.abs(state.velocity.x) + Math.abs(state.velocity.z) > this.config.maxPositionChangePerFrame) {
            results.warnings.push(`Excessive velocity: ${Math.sqrt(state.velocity.x**2 + state.velocity.z**2).toFixed(3)} m/frame`);
        }

        return results;
    }

    /**
     * Add validation warning (for monitoring, not necessarily fatal)
     */
    warn(message) {
        this.validationWarnings.push({
            time: Date.now(),
            message
        });

        // Keep only last 50 warnings
        while (this.validationWarnings.length > 50) {
            this.validationWarnings.shift();
        }
    }

    /**
     * Get current validation status summary
     */
    getStatus() {
        return {
            isWarning: this.validationWarnings.length > 0,
            warningCount: this.validationWarnings.length,
            recentWarnings: this.validationWarnings.slice(-3).map(w => w.message)
        };
    }
}

// -----------------------------------------------------------------------------
// Ground contact raycasting system
// ============================================================================

export function setupGroundRaycaster(physicsWorld, vehicleState) {
    if (!vehicleState || !physicsWorld) return null;

    // Create raycast from wheel positions down to ground
    const rayLength = 1.0; // Ray length for detection
    
    const frontContact = physicsWorld.castRay(
        new THREE.Vector3(
            vehicleState.position.x,
            vehicleState.position.y + 0.48,
            vehicleState.position.z - vehicleState.wheelbase / 2
        ),
        new THREE.Vector3(0, -1, 0),
        rayLength
    );

    const rearContact = physicsWorld.castRay(
        new THREE.Vector3(
            vehicleState.position.x,
            vehicleState.position.y + 0.48,
            vehicleState.position.z + vehicleState.wheelbase / 2
        ),
        new THREE.Vector3(0, -1, 0),
        rayLength
    );

    return {
        frontWheelContact: frontContact,
        rearWheelContact: rearContact,
        onGround: !!(frontContact || rearContact)
    };
}

// -----------------------------------------------------------------------------
// Obstacle collision detection (for future expansion)
// ============================================================================

export function checkObstacleCollision(position, obstacles) {
    let collision = false;
    
    for (const obstacle of obstacles) {
        if (obstacle && obstacle.collider) {
            const distance = calculateDistance(
                position.x, position.y, position.z,
                obstacle.position.x, obstacle.position.y, obstacle.position.z
            );
            
            // Simple sphere collision check
            if (distance < obstacle.radius) {
                collision = true;
                
                // Calculate impact direction
                const impactDir = new THREE.Vector3();
                impactDir.subVectors(
                    position,
                    obstacle.position
                ).normalize();

                return {
                    collided: true,
                    obstacleId: obstacle.id,
                    penetration: obstacle.radius - distance,
                    normal: impactDir
                };
            }
        }
    }

    return { collided: false };
}

// -----------------------------------------------------------------------------
// Collision event system (for UI updates)
// ============================================================================

export class CollisionEvents {
    constructor() {
        this._onCollisionCallbacks = [];
        this._onGroundContactCallbacks = [];
        this._crashState = { crashed: false, crashedAt: null };
    }

    /**
     * Subscribe to collision events
     */
    on(event, callback) {
        if (!callback || typeof callback !== 'function') return;
        
        const callbacks = this[`_${event}Callbacks`] || [];
        callbacks.push(callback);
        
        // Return unsubscribe function
        return () => {
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        };
    }

    /**
     * Emit collision event to all subscribers
     */
    emit(event, data) {
        const callbacks = this[`_${event}Callbacks`] || [];
        
        callbacks.forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error(`Error in ${event} callback:`, error);
            }
        });
    }

    /**
     * Update ground contact status
     */
    updateGroundContact(hasContact) {
        this.emit('groundContact', { hasContact, position: new THREE.Vector3() });
        
        if (!hasContact) {
            this._crashState.crashed = true;
        } else if (this._crashState.crashed) {
            this._crashState.crashed = false;
            this.emit('groundRecovery', {});
        }
    }

    /**
     * Trigger crash event
     */
    triggerCrash(crashData) {
        this._crashState = { 
            crashed: true,
            crashedAt: Date.now(),
            data: crashData
        };
        
        this.emit('crash', crashData);
    }

    /**
     * Clear crash state
     */
    clearCrash() {
        this._crashState = { crashed: false, crashedAt: null, data: null };
        this.emit('groundRecovery', {});
    }
}

// -----------------------------------------------------------------------------
// Terrain contact surface detection (for suspension physics)
// ============================================================================

export function getTerrainNormal(position, forwardVector) {
    // Simple approximation - in full implementation would use actual terrain data
    const groundHeight = position.y;
    
    return new THREE.Vector3(0, 1, 0); // Flat ground assumption
}

// -----------------------------------------------------------------------------
// Suspension compression calculation
// ============================================================================

export function calculateSuspensionCompression(vehicleState) {
    if (!vehicleState || !vehicleState.position) return { front: 0, rear: 0 };

    const position = vehicleState.position;
    const wheelbase = vehicleState.wheelbase || 1.5;
    
    // Simplified compression model
    const frontSuspension = Math.abs(position.y + (position.z - wheelbase / 2) * 0.1);
    const rearSuspension = Math.abs(position.y + (position.z + wheelbase / 2) * 0.1);

    return {
        front: THREE.MathUtils.clamp(frontSuspension, 0, 0.15), // Max compression 15cm
        rear: THREE.MathUtils.clamp(rearSuspension, 0, 0.15)
    };
}

// -----------------------------------------------------------------------------
// Export all collision utilities
// ============================================================================

export default {
    CrashDetector,
    VehicleValidator,
    CollisionEvents,
    detectGroundContact,
    isInSphere,
    isAABBIntersecting,
    calculateDistance,
    setupGroundRaycaster,
    checkObstacleCollision,
    getTerrainNormal,
    calculateSuspensionCompression
};

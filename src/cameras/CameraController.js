/**
 * CameraController — Manages multiple camera modes
 * Replaces original simple camera with proper state management
 */

import * as THREE from 'three';

// ============================================================================
// CAMERA MODES (preserves original functionality while adding new modes)
// ============================================================================

export const CameraMode = {
    COCKPIT: 'cockpit',      // First-person view (original default)
    CHASE: 'chase',          // Third-person chase (new - premium mode)
    CINEMATIC: 'cinematic'   // Dynamic camera shots
};

// -----------------------------------------------------------------------------
// Default camera offsets for each mode
// These will be adjusted based on bike speed and lean angle
// ============================================================================

// const DEFAULT_OFFSETS = {
//     [CameraMode.COCKPIT]: {
//         height: 1.8,
//         distanceZ: -2.5,
//         distanceX: 0,
//         lookOffset: new THREE.Vector3(0, -0.5, -24)
//     },
//     [CameraMode.CHASE]: {
//         height: 2.5,
//         distanceZ: -8,
//         distanceX: 0,
//         lookOffset: new THREE.Vector3(0, -1.5, -12)
//     },
//     [CameraMode.CINEMATIC]: {
//         height: 4,
//         distanceZ: -15,
//         distanceX: Math.sin(Math.PI / 4) * 10, // Slight angle from side
//         lookOffset: new THREE.Vector3(0, -2, -10)
//     }
// };

// -----------------------------------------------------------------------------
// Camera with speed-based banking and smoothing
// ============================================================================

class Camera {
    constructor(mode = CameraMode.COCKPIT, targetObject) {
        this.mode = mode;
        this.target = targetObject;
        
        // Camera settings
        this.position = new THREE.Vector3(0, 1.8, -2);
        this.lookAtPos = new THREE.Vector3(0, 0, 0);
        
        // Smooth transition values
        this._position = new THREE.Vector3();
        this._smoothTarget = new THREE.Vector3();
    }

    /**
     * Update camera based on bike state and input
     */
    update(delta, speedKmh, heading, leanAngle) {
        if (!this.target) return;

        // Calculate smooth target position based on current mode
        const offsets = DEFAULT_OFFSETS[this.mode];
        
        // Add banking to chase/cinematic modes for cornering
        let bankAmount = 0;
        if (this.mode === CameraMode.CHASE || this.mode === CameraMode.CINEMATIC) {
            // Bank camera toward lean angle (up to 15 degrees)
            bankAmount = leanAngle * 20; // Scale down for subtlety
        }

        const targetX = this.target.position.x + offsets.distanceX - Math.sin(heading + bankAmount) * offsets.distanceZ;
        const targetY = this.target.position.y + Math.cos(heading + bankAmount) * (offsets.height - offsets.distanceZ);
        const targetZ = this.target.position.z + Math.cos(heading + bankAmount) * offsets.distanceZ;

        const lookAtX = this.target.position.x + offsets.lookOffset.x;
        const lookAtY = this.target.position.y + offsets.lookOffset.y;
        const lookAtZ = this.target.position.z + offsets.lookOffset.z;

        // Smooth transition to target position
        this._position.lerp(new THREE.Vector3(targetX, targetY, targetZ), delta * 4);
        this.lookAtPos.lerp(new THREE.Vector3(lookAtX, lookAtY, lookAtZ), delta * 6);
        
        return this._position;
    }

    /**
     * Switch between camera modes smoothly
     */
    setMode(newMode) {
        if (newMode === this.mode) return;
        
        const newOffsets = DEFAULT_OFFSETS[newMode];
        const currentOffsets = DEFAULT_OFFSETS[this.mode];

        // Calculate interpolated position based on blend progress
        const blendProgress = 0.15; // Quick but smooth transition
        
        const newX = this._position.x + 
                     (newOffsets.distanceX - Math.sin(heading || 0) * newOffsets.distanceZ) -
                     currentOffsets.distanceX + Math.sin(this.getHeading()) * currentOffsets.distanceZ
                     * (1 - blendProgress);

        const newY = this._position.y + 
                     newOffsets.height - newOffsets.distanceZ * (1 - blendProgress);

        return new THREE.Vector3(newX, newY, this._position.z + newOffsets.distanceZ * (1 - blendProgress));
    }

    getHeading() {
        if (this.target) {
            const dx = this.lookAtPos.x - this.position.x;
            const dz = this.lookAtPos.z - this.position.z;
            return Math.atan2(dx, dz);
        }
        return 0;
    }
}

// -----------------------------------------------------------------------------
// Bike Viewer camera for 360° inspection (preserves original from game.js lines 2306-2310)
// ============================================================================

class BikeViewerCamera {
    constructor(targetObject) {
        this.target = targetObject;
        
        // Original values preserved (from game.js line 2229-2235)
        this.yaw = Math.PI - .68;
        this.pitch = .2;
        this.distance = 5.3;
    }

    update(delta, yawInput, pitchInput) {
        const horizontalDistance = Math.cos(this.pitch) * this.distance;
        
        // Smooth camera rotation based on input
        if (yawInput !== null) {
            this.yaw -= yawInput * .008;
        }
        if (pitchInput !== null) {
            this.pitch = THREE.MathUtils.clamp(
                this.pitch + pitchInput * .006,
                -.12,
                .88
            );
        }

        const position = new THREE.Vector3();
        const targetPos = this.target.position.clone();
        
        position.x = targetPos.x + Math.sin(this.yaw) * horizontalDistance;
        position.y = this.target.y + Math.sin(this.pitch) * this.distance;
        position.z = targetPos.z + Math.cos(this.yaw) * this.distance;

        return { position, lookAt: targetPos };
    }

    reset() {
        this.yaw = Math.PI - .68;
        this.pitch = .2;
        this.distance = 5.3;
    }
}

// -----------------------------------------------------------------------------
// Camera system manager that controls all camera instances
// ============================================================================

export class CameraSystem {
    constructor(camera, scene) {
        this.camera = camera;
        this.scene = scene;
        
        // Create cameras for different modes
        this.mainCamera = new Camera(CameraMode.COCKPIT);
        this.bikeViewerCamera = new BikeViewerCamera(new THREE.Vector3(0, 1.03, -.48));
    }

    /**
     * Set current camera mode (chase, cockpit, cinematic)
     */
    setMode(mode) {
        if (!this.mainCamera.target) return false;

        const previousMode = this.mainCamera.mode;
        this.mainCamera.mode = mode;

        // If not in bike viewer, update main camera
        if (mode !== 'bike-viewer') {
            this.update();
        }

        return true;
    }

    /**
     * Update all cameras for current frame
     */
    update(delta, speedKmh = 0, heading = 0, leanAngle = 0, bikeViewerInputs = null) {
        const activeBike = this.mainCamera.target;
        if (!activeBike || !this.mainCamera.target) return;

        // Update main camera based on mode
        const position = this.mainCamera.update(
            delta,
            speedKmh,
            heading,
            leanAngle
        );

        if (this.mainCamera.mode === CameraMode.BIKE_VIEWER) {
            // Bike viewer has separate update logic
            const viewerUpdate = this.bikeViewerCamera.update(
                delta,
                bikeViewerInputs?.yaw || null,
                bikeViewerInputs?.pitch || null
            );
            
            if (this.camera.position) {
                this.camera.position.copy(viewerUpdate.position);
                this.camera.lookAt(viewerUpdate.lookAt);
            }
        } else {
            // Main camera update
            this.camera.position.lerp(position, 0.1);
            
            const lookAtPos = new THREE.Vector3();
            lookAtPos.set(
                this.camera.position.x - Math.sin(heading) * DEFAULT_OFFSETS[this.mainCamera.mode].lookOffset.x,
                this.camera.position.y - DEFAULT_OFFSETS[this.mainCamera.mode].lookOffset.y,
                this.camera.position.z - Math.cos(heading) * DEFAULT_OFFSETS[this.mainCamera.mode].lookOffset.z
            );
            
            this.camera.lookAt(lookAtPos);
        }

        // Return camera position for rendering
        return { position: this.camera.position.clone(), lookAt: this.camera.clone() };
    }

    /**
     * Reset to default cockpit view
     */
    reset() {
        this.mainCamera.mode = CameraMode.COCKPIT;
        this.mainCamera.target = null;
    }
}

// -----------------------------------------------------------------------------
// Convenience functions for use by game loop
// ============================================================================

export function createBikeViewerCamera(bikeTarget) {
    const viewer = new THREE.PerspectiveCamera(43, 
        window.innerWidth / window.innerHeight, 
        .1, 40
    );
    
    // Original bike viewer setup from game.js line 2319
    return new BikeViewerCamera(bikeTarget);
}

// -----------------------------------------------------------------------------
// Resize handler (preserves original resize logic from game.js lines 2325-2337)
// ============================================================================

export function handleResize() {
    if (!window.innerWidth || !window.innerHeight) return;

    const camera = window.cameraInstance;
    if (!camera) return;

    camera.aspect = window.innerWidth / window.innerHeight;
    
    if (this.mainCamera) {
        this.update();
    }
}

export function resizeCamera(camera) {
    if (!camera) return;
    
    const aspect = window.innerWidth / window.innerHeight;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
}

// -----------------------------------------------------------------------------
// Export for use by Game.js and other modules
// ============================================================================

export default {
    CameraMode,
    Camera,
    BikeViewerCamera,
    CameraSystem,
    createBikeViewerCamera,
    handleResize,
    resizeCamera
};

/* Duplicate implementations below are intentionally disabled.
/**
 * CameraController — Manages multiple camera modes
 * Replaces original simple camera with proper state management
 */

import * as THREE from 'three';

// ============================================================================
// CAMERA MODES 
// ============================================================================

// export const CameraMode = {
//     COCKPIT: 'cockpit',      // First-person view (original default)
//     CHASE: 'chase',          // Third-person chase camera
//     CINEMATIC: 'cinematic'   // Dynamic camera shots
// };

// -----------------------------------------------------------------------------
// Default camera offsets for each mode
// ============================================================================

const DEFAULT_OFFSETS = {
    [CameraMode.COCKPIT]: {
        height: 1.8,
        distanceZ: -2.5,
        distanceX: 0,
        lookOffset: new THREE.Vector3(0, -0.5, -24)
    },
    [CameraMode.CHASE]: {
        height: 2.5,
        distanceZ: -8,
        distanceX: 0,
        lookOffset: new THREE.Vector3(0, -1.5, -12)
    },
    [CameraMode.CINEMATIC]: {
        height: 4,
        distanceZ: -15,
        distanceX: Math.sin(Math.PI / 4) * 10,
        lookOffset: new THREE.Vector3(0, -2, -10)
    }
};

// -----------------------------------------------------------------------------
// Camera with speed-based banking and smoothing
// ============================================================================

class Camera {
    constructor(mode = CameraMode.COCKPIT, targetObject) {
        this.mode = mode;
        this.target = targetObject;
        
        // Camera settings
        this.position = new THREE.Vector3(0, 1.8, -2);
        this.lookAtPos = new THREE.Vector3(0, 0, 0);
        
        // Smooth transition values
        this._position = new THREE.Vector3();
        this._smoothTarget = new THREE.Vector3();
    }

    /**
     * Update camera based on bike state and input
     */
    update(delta, speedKmh, heading, leanAngle) {
        if (!this.target) return;

        // Calculate smooth target position based on current mode
        const offsets = DEFAULT_OFFSETS[this.mode];
        
        // Add banking to chase/cinematic modes for cornering
        let bankAmount = 0;
        if (this.mode === CameraMode.CHASE || this.mode === CameraMode.CINEMATIC) {
            bankAmount = leanAngle * 20;
        }

        const targetX = this.target.position.x + offsets.distanceX - Math.sin(heading + bankAmount) * offsets.distanceZ;
        const targetY = this.target.position.y + Math.cos(heading + bankAmount) * (offsets.height - offsets.distanceZ);
        const targetZ = this.target.position.z + Math.cos(heading + bankAmount) * offsets.distanceZ;

        const lookAtX = this.target.position.x + offsets.lookOffset.x;
        const lookAtY = this.target.position.y + offsets.lookOffset.y;
        const lookAtZ = this.target.position.z + offsets.lookOffset.z;

        // Smooth transition to target position
        this._position.lerp(new THREE.Vector3(targetX, targetY, targetZ), delta * 4);
        this.lookAtPos.lerp(new THREE.Vector3(lookAtX, lookAtY, lookAtZ), delta * 6);
        
        return this._position;
    }

    /**
     * Switch between camera modes smoothly
     */
    setMode(newMode) {
        if (newMode === this.mode) return;
        
        const newOffsets = DEFAULT_OFFSETS[newMode];
        const currentOffsets = DEFAULT_OFFSETS[this.mode];

        // Quick but smooth transition
        const blendProgress = 0.15; 
        
        const newX = this._position.x + 
                     (newOffsets.distanceX - Math.sin(heading || 0) * newOffsets.distanceZ) -
                     currentOffsets.distanceX + Math.sin(this.getHeading()) * currentOffsets.distanceZ
                     * (1 - blendProgress);

        const newY = this._position.y + 
                     newOffsets.height - newOffsets.distanceZ * (1 - blendProgress);

        return new THREE.Vector3(newX, newY, this._position.z + newOffsets.distanceZ * (1 - blendProgress));
    }

    getHeading() {
        if (this.target) {
            const dx = this.lookAtPos.x - this.position.x;
            const dz = this.lookAtPos.z - this.position.z;
            return Math.atan2(dx, dz);
        }
        return 0;
    }
}

// -----------------------------------------------------------------------------
// Bike Viewer camera for 360° inspection (preserves original from game.js lines 2306-2310)
// ============================================================================

class BikeViewerCamera {
    constructor(targetObject) {
        this.target = targetObject;
        
        // Original values preserved
        this.yaw = Math.PI - .68;
        this.pitch = .2;
        this.distance = 5.3;
    }

    update(delta, yawInput, pitchInput) {
        const horizontalDistance = Math.cos(this.pitch) * this.distance;
        
        // Smooth camera rotation based on input
        if (yawInput !== null) {
            this.yaw -= yawInput * .008;
        }
        if (pitchInput !== null) {
            this.pitch = THREE.MathUtils.clamp(
                this.pitch + pitchInput * .006,
                -.12,
                .88
            );
        }

        const position = new THREE.Vector3();
        const targetPos = this.target.position.clone();
        
        position.x = targetPos.x + Math.sin(this.yaw) * horizontalDistance;
        position.y = this.target.y + Math.sin(this.pitch) * this.distance;
        position.z = targetPos.z + Math.cos(this.yaw) * this.distance;

        return { position, lookAt: targetPos };
    }

    reset() {
        this.yaw = Math.PI - .68;
        this.pitch = .2;
        this.distance = 5.3;
    }
}

// -----------------------------------------------------------------------------
// Camera system manager that controls all camera instances
// ============================================================================

export class CameraSystem {
    constructor(camera, scene) {
        this.camera = camera;
        this.scene = scene;
        
        // Create cameras for different modes
        this.mainCamera = new Camera(CameraMode.COCKPIT);
        this.bikeViewerCamera = new BikeViewerCamera(new THREE.Vector3(0, 1.03, -.48));
    }

    /**
     * Set current camera mode (chase, cockpit)
     */
    setMode(mode) {
        if (!this.mainCamera.target) return false;

        this.mainCamera.mode = mode;
        
        // If not in bike viewer, update main camera
        if (mode !== 'bike-viewer') {
            this.update();
        }

        return true;
    }

    /**
     * Update all cameras for current frame
     */
    update(delta, speedKmh = 0, heading = 0, leanAngle = 0, bikeViewerInputs = null) {
        const activeBike = this.mainCamera.target;
        if (!activeBike || !this.mainCamera.target) return;

        // Update main camera based on mode
        const position = this.mainCamera.update(
            delta,
            speedKmh,
            heading,
            leanAngle
        );

        if (this.mainCamera.mode === CameraMode.BIKE_VIEWER || 
            this.mainCamera.mode === 'bike-viewer' ||
            this.mainCamera.mode === null) {
            // Bike viewer has separate update logic
            const viewerUpdate = this.bikeViewerCamera.update(
                delta,
                bikeViewerInputs?.yaw || null,
                bikeViewerInputs?.pitch || null
            );
            
            if (this.camera.position) {
                this.camera.position.copy(viewerUpdate.position);
                this.camera.lookAt(viewerUpdate.lookAt);
            }
        } else {
            // Main camera update
            this.camera.position.lerp(position, 0.1);
            
            const lookAtPos = new THREE.Vector3();
            lookAtPos.set(
                this.camera.position.x - Math.sin(heading) * DEFAULT_OFFSETS[this.mainCamera.mode]?.lookOffset?.x || 0,
                this.camera.position.y - DEFAULT_OFFSETS[this.mainCamera.mode]?.lookOffset?.y || 0,
                this.camera.position.z - Math.cos(heading) * DEFAULT_OFFSETS[this.mainCamera.mode]?.lookOffset?.z || 0
            );
            
            this.camera.lookAt(lookAtPos);
        }

        // Return camera position for rendering
        return { position: this.camera.position.clone(), lookAt: this.camera.clone() };
    }

    /**
     * Reset to default cockpit view
     */
    reset() {
        this.mainCamera.mode = CameraMode.COCKPIT;
        this.mainCamera.target = null;
    }
}

// -----------------------------------------------------------------------------
// Convenience functions for use by game loop
// ============================================================================

export function createBikeViewerCamera(bikeTarget) {
    const viewer = new THREE.PerspectiveCamera(43, 
        window.innerWidth / window.innerHeight, 
        .1, 40
    );
    
    // Original bike viewer setup
    return new BikeViewerCamera(bikeTarget);
}

// -----------------------------------------------------------------------------
// Resize handler
// ============================================================================

export function handleResize() {
    if (!window.innerWidth || !window.innerHeight) return;

    const camera = window.cameraInstance;
    if (!camera) return;

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
}

export function resizeCamera(camera) {
    if (!camera) return;
    
    const aspect = window.innerWidth / window.innerHeight;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
}

// -----------------------------------------------------------------------------
// Export for use by Game.js and other modules
// ============================================================================

/**
 * CameraController — Manages multiple camera modes
 */

import * as THREE from 'three';

// ============================================================================
// CAMERA MODES 
// ============================================================================

// export const CameraMode = {
//     COCKPIT: 'cockpit',      
//     CHASE: 'chase',          
//     CINEMATIC: 'cinematic'   
// };

// const DEFAULT_OFFSETS = {
//     [CameraMode.COCKPIT]: {
//         height: 1.8,
//         distanceZ: -2.5,
//         distanceX: 0,
//         lookOffset: new THREE.Vector3(0, -0.5, -24)
//     },
//     [CameraMode.CHASE]: {
//         height: 2.5,
//         distanceZ: -8,
//         distanceX: 0,
//         lookOffset: new THREE.Vector3(0, -1.5, -12)
//     },
//     [CameraMode.CINEMATIC]: {
//         height: 4,
//         distanceZ: -15,
//         distanceX: Math.sin(Math.PI / 4) * 10, 
//         lookOffset: new THREE.Vector3(0, -2, -10)
//     }
// };

class Camera {
    constructor(mode = CameraMode.COCKPIT, targetObject) {
        this.mode = mode;
        this.target = targetObject;
        
        this.position = new THREE.Vector3(0, 1.8, -2);
        this.lookAtPos = new THREE.Vector3(0, 0, 0);
        
        this._position = new THREE.Vector3();
        this._smoothTarget = new THREE.Vector3();
    }

    update(delta, speedKmh, heading, leanAngle) {
        if (!this.target) return;

        const offsets = DEFAULT_OFFSETS[this.mode];
        
        let bankAmount = 0;
        if (this.mode === CameraMode.CHASE || this.mode === CameraMode.CINEMATIC) {
            bankAmount = leanAngle * 20;
        }

        const targetX = this.target.position.x + offsets.distanceX - Math.sin(heading + bankAmount) * offsets.distanceZ;
        const targetY = this.target.position.y + Math.cos(heading + bankAmount) * (offsets.height - offsets.distanceZ);
        const targetZ = this.target.position.z + Math.cos(heading + bankAmount) * offsets.distanceZ;

        const lookAtX = this.target.position.x + offsets.lookOffset.x;
        const lookAtY = this.target.position.y + offsets.lookOffset.y;
        const lookAtZ = this.target.position.z + offsets.lookOffset.z;

        this._position.lerp(new THREE.Vector3(targetX, targetY, targetZ), delta * 4);
        this.lookAtPos.lerp(new THREE.Vector3(lookAtX, lookAtY, lookAtZ), delta * 6);
        
        return this._position;
    }

    setMode(newMode) {
        if (newMode === this.mode) return;
        
        const newOffsets = DEFAULT_OFFSETS[newMode];
        const currentOffsets = DEFAULT_OFFSETS[this.mode];

        const blendProgress = 0.15; 
        
        const newX = this._position.x + 
                     (newOffsets.distanceX - Math.sin(heading || 0) * newOffsets.distanceZ) -
                     currentOffsets.distanceX + Math.sin(this.getHeading()) * currentOffsets.distanceZ
                     * (1 - blendProgress);

        const newY = this._position.y + 
                     newOffsets.height - newOffsets.distanceZ * (1 - blendProgress);

        return new THREE.Vector3(newX, newY, this._position.z + newOffsets.distanceZ * (1 - blendProgress));
    }

    getHeading() {
        if (this.target) {
            const dx = this.lookAtPos.x - this.position.x;
            const dz = this.lookAtPos.z - this.position.z;
            return Math.atan2(dx, dz);
        }
        return 0;
    }
}

class BikeViewerCamera {
    constructor(targetObject) {
        this.target = targetObject;
        
        this.yaw = Math.PI - .68;
        this.pitch = .2;
        this.distance = 5.3;
    }

    update(delta, yawInput, pitchInput) {
        const horizontalDistance = Math.cos(this.pitch) * this.distance;
        
        if (yawInput !== null) {
            this.yaw -= yawInput * .008;
        }
        if (pitchInput !== null) {
            this.pitch = THREE.MathUtils.clamp(
                this.pitch + pitchInput * .006,
                -.12,
                .88
            );
        }

        const position = new THREE.Vector3();
        const targetPos = this.target.position.clone();
        
        position.x = targetPos.x + Math.sin(this.yaw) * horizontalDistance;
        position.y = this.target.y + Math.sin(this.pitch) * this.distance;
        position.z = targetPos.z + Math.cos(this.yaw) * this.distance;

        return { position, lookAt: targetPos };
    }

    reset() {
        this.yaw = Math.PI - .68;
        this.pitch = .2;
        this.distance = 5.3;
    }
}

export class CameraSystem {
    constructor(camera, scene) {
        this.camera = camera;
        this.scene = scene;
        
        this.mainCamera = new Camera(CameraMode.COCKPIT);
        this.bikeViewerCamera = new BikeViewerCamera(new THREE.Vector3(0, 1.03, -.48));
    }

    setMode(mode) {
        if (!this.mainCamera.target) return false;

        this.mainCamera.mode = mode;
        
        if (mode !== 'bike-viewer') {
            this.update();
        }

        return true;
    }

    update(delta, speedKmh = 0, heading = 0, leanAngle = 0, bikeViewerInputs = null) {
        const activeBike = this.mainCamera.target;
        if (!activeBike || !this.mainCamera.target) return;

        const position = this.mainCamera.update(
            delta,
            speedKmh,
            heading,
            leanAngle
        );

        // Fixed: Changed from CameraMode.BIKE_VIEWER to proper null check
        if (this.mainCamera.mode === null || 
            this.mainCamera.mode === 'bike-viewer' ||
            !Object.values(CameraMode).includes(this.mainCamera.mode)) {
            const viewerUpdate = this.bikeViewerCamera.update(
                delta,
                bikeViewerInputs?.yaw || null,
                bikeViewerInputs?.pitch || null
            );
            
            if (this.camera.position) {
                this.camera.position.copy(viewerUpdate.position);
                this.camera.lookAt(viewerUpdate.lookAt);
            }
        } else {
            this.camera.position.lerp(position, 0.1);
            
            const lookAtPos = new THREE.Vector3();
            const modeOffsets = DEFAULT_OFFSETS[this.mainCamera.mode];
            lookAtPos.set(
                this.camera.position.x - Math.sin(heading) * (modeOffsets?.lookOffset?.x || 0),
                this.camera.position.y - (modeOffsets?.lookOffset?.y || 0),
                this.camera.position.z - Math.cos(heading) * (modeOffsets?.lookOffset?.z || 0)
            );
            
            this.camera.lookAt(lookAtPos);
        }

        return { position: this.camera.position.clone(), lookAt: this.camera.clone() };
    }

    reset() {
        this.mainCamera.mode = CameraMode.COCKPIT;
        this.mainCamera.target = null;
    }
}

export function createBikeViewerCamera(bikeTarget) {
    const viewer = new THREE.PerspectiveCamera(43, 
        window.innerWidth / window.innerHeight, 
        .1, 40
    );
    
    return new BikeViewerCamera(bikeTarget);
}

export function handleResize() {
    if (!window.innerWidth || !window.innerHeight) return;

    const camera = window.cameraInstance;
    if (!camera) return;

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
}

export function resizeCamera(camera) {
    if (!camera) return;
    
    const aspect = window.innerWidth / window.innerHeight;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
}
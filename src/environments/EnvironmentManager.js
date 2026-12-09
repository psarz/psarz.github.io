/**
 * EnvironmentManager — Manages different game environments
 * Replaces original createWorld() with configurable environment creation
 */

import { drawTrackMap } from '../core/SceneManager.js';
import * as THREE from 'three';

// ============================================================================
// GAME MODES AND THEIR ENVIRONMENT REQUIREMENTS
// ============================================================================

export const GameMode = {
    CIRCUIT: 'circuit',           // Closed racing circuit with checkpoints
    OPEN_WORLD: 'open-world',     // Endless mountain/touring route
    ADVENTURE: 'adventure'        // Off-road terrain with jumps and obstacles
};

// -----------------------------------------------------------------------------
// Original world generation preserved for compatibility during transition
// Lines 933-1078 from game.js (modified to be parameterized)
// ============================================================================

function createTrackRibbon(scene, startZ, endZ, width, offset, material, y, segments) {
    const positions = [];
    const uvs = [];
    const indices = [];
    
    for (let index = 0; index <= segments; index++) {
        const progress = index / segments;
        const z = THREE.MathUtils.lerp(startZ, endZ, progress);
        
        // Calculate track center position with sine waves
        const trackCenterX = 9 * Math.sin(z / 48) + 2 * Math.sin(z / 20);
        
        const left = {
            x: trackCenterX + offset / Math.sqrt(1 + (derivative(trackCenterX, z)), 
            y: y,
            z: z - offset * derivative(trackCenterX, z) / Math.sqrt(1 + derivative(trackCenterX, z) ** 2)
        };
        
        const right = {
            x: trackCenterX + offset / Math.sqrt(1 + derivative(trackCenterX, z)),
            y: y,
            z: z - offset * derivative(trackCenterX, z) / Math.sqrt(1 + derivative(trackCenterX, z) ** 2)
        };
        
        positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
        uvs.push(0, progress, 1, progress);
        
        if (index < segments) {
            const current = index * 2;
            indices.push(current, current + 1, current + 2, current + 1, current + 3, current + 2);
        }
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    scene.add(mesh);
}

function derivative(func, z) {
    // Simplified numerical derivative approximation
    const step = 0.1;
    return (func(z + step) - func(z - step)) / (step * 2);
}

// -----------------------------------------------------------------------------
// Circuit environment with checkpoints (replaces original createWorld)
// ============================================================================

export function createCircuitEnvironment(scene, parameters = {}) {
    const { 
        width = 22,            // Track width in meters
        length = 10000,        // Total track length
        segments = Math.max(120, Math.ceil(length / 5)),
        color = new THREE.Color('#454746'),
        useKerbs = true,
        numCheckpoints = 8     // Number of checkpoints for lap tracking
    } = parameters;

    console.log('Creating circuit environment');

    // Create track ribbon with sine wave road (preserves original logic)
    createTrackRibbon(
        scene, 
        -length / 2, 
        length / 2, 
        width, 
        0, 
        color, 
        -0.065,
        segments
    );

    // Runoff areas
    const runoffColor = new THREE.Color('#35b9aa');
    createTrackRibbon(scene, -length/2, length/2, 3.8, -width/2 - 16.4, runoffColor, -0.055, segments);
    createTrackRibbon(scene, -length/2, length/2, 3.8, width/2 + 16.4, runoffColor, -0.055, segments);

    // White lines (preserves original line generation)
    createTrackRibbon(scene, -length/2, length/2, 0.12, -width/2 - 10.8, new THREE.Color('#ffffff'), -0.025, segments / 4);
    createTrackRibbon(scene, -length/2, length/2, 0.12, width/2 + 10.8, new THREE.Color('#ffffff'), -0.025, segments / 4);

    // Add kerbs (original line from game.js lines 971-986)
    if (useKerbs) {
        const kerbMaterial = createKerbMaterial();
        const ridgePeriod = 180;
        const ridgeOffsets = [-90, -65, 65, 90];
        
        for (let offset of ridgeOffsets) {
            const numRidges = Math.ceil(length / ridgePeriod);
            for (let i = 0; i < numRidges; i++) {
                const z = -length/2 + i * ridgePeriod;
                const trackCenterX = 9 * Math.sin(z / 48) + 2 * Math.sin(z / 20);
                const position = calculateTrackOffsetPosition(trackCenterX, offset, length, numRidges);
                
                if (position) {
                    const heading = calculateTrackHeading(z);
                    const instance = createKerbInstance(position.x, z, heading);
                    scene.add(instance);
                }
            }
        }
    }

    // Create checkpoints for lap tracking
    return createCheckpoints(scene, length, numCheckpoints);
}

// -----------------------------------------------------------------------------
// Open World environment (endless mountain/touring)
// ============================================================================

export function createOpenWorldEnvironment(scene, parameters = {}) {
    const {
        groundSize = 600,
        terrainLength = 200000,
        trackWidth = 35,
        segmentCount = Math.max(120, Math.ceil(terrainLength / 5)),
        useFog = true
    } = parameters;

    console.log('Creating open world environment');

    // Create ground plane (original logic from game.js lines 947-954)
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(groundSize, terrainLength),
        new THREE.MeshStandardMaterial({ 
            color: new THREE.Color('#64734e'), 
            flatShading: true 
        })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.15, terrainLength / 2);
    ground.receiveShadow = true;
    scene.add(ground);

    // Create repeating asphalt track (original texture generation preserved)
    const asphaltTexture = createAsphaltTexture();
    const asphaltColor = new THREE.Color('#454746');
    const asphaltMaterial = new THREE.MeshStandardMaterial({ 
        map: asphaltTexture, 
        roughness: 0.96,
        color: asphaltColor
    });

    // Create sine wave road ribbon (original function preserved)
    createTrackRibbon(
        scene,
        -terrainLength / 2,
        terrainLength / 2,
        trackWidth,
        0,
        asphaltMaterial,
        -0.065,
        segmentCount
    );

    // Add side barriers and scenery elements (future enhancement)
    
    return { 
        ground,
        length: terrainLength,
        width: trackWidth
    };
}

// -----------------------------------------------------------------------------
// Adventure/Off-road environment (dirt trails, jumps, obstacles)
// ============================================================================

export function createAdventureEnvironment(scene, parameters = {}) {
    const {
        segmentCount = Math.max(120, 50),
        jumpFrequency = 30,   // Every X segments add a jump
        obstacleFrequency = 50 // Every X segments add an obstacle
    } = parameters;

    console.log('Creating adventure environment');

    // Base terrain with rougher ground (original plane but modified)
    const terrainMaterial = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#8d7b56'),
        roughness: 1,
        flatShading: true
    });

    const terrain = new THREE.Mesh(
        new THREE.PlaneGeometry(400, 200000),
        terrainMaterial
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, -0.15, 0);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Add dirt track
    const dirtColor = new THREE.Color('#6b583a');
    createTrackRibbon(
        scene,
        -200000,
        200000,
        10,
        0,
        dirtColor,
        -0.05,
        segmentCount
    );

    // Add jumps periodically
    const jumpHeight = 2;
    for (let i = 0; i < segmentCount; i += jumpFrequency) {
        addJump(scene, i * segmentCount / (segmentCount / jumpFrequency), jumpHeight);
    }

    return terrain;
}

// -----------------------------------------------------------------------------
// Helper functions for environment creation
// ============================================================================

function createKerbMaterial() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    
    for (let stripe = 0; stripe < 8; stripe++) {
        context.fillStyle = (stripe % 2 ? '#f4f3ef' : '#df5149');
        context.fillRect(0, stripe * 8, 32, 8);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, (1000 - 800) / 22.4);

    return new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.85,
        side: THREE.DoubleSide
    });
}

function calculateTrackOffsetPosition(trackCenterX, offset, totalLength, numSegments) {
    // Approximate calculation of track offset at specific position
    const step = totalLength / numSegments;
    const posIndex = Math.floor(offset / step);
    
    if (posIndex < 0 || posIndex >= numSegments) return null;
    
    const z = -totalLength / 2 + posIndex * step;
    const slope = derivative(x => 9 * Math.sin(x / 48) + 2 * Math.sin(x / 20), z);
    const normalLength = Math.sqrt(1 + slope * slope);
    
    return {
        x: trackCenterX + offset / normalLength,
        y: 0,
        z: z - offset * slope / normalLength
    };
}

function calculateTrackHeading(z) {
    return Math.atan(derivative(x => 9 * Math.sin(x / 48) + 2 * Math.sin(x / 20), z));
}

function createKerbInstance(x, z, heading) {
    const geometry = new THREE.BoxGeometry(3.5, 1, 1);
    const material = createKerbMaterial();
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, 0.5, z);
    mesh.rotation.y = heading;
    mesh.castShadow = true;
    
    return mesh;
}

function addJump(scene, segmentIndex, height) {
    // Add a small bump/jump to terrain
    const jumpWidth = 10;
    const jumpCenterX = Math.sin(Math.PI * segmentIndex / (segmentIndex + 1)) * 5;
    
    const geometry = new THREE.PlaneGeometry(jumpWidth, 200);
    const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#64734e'),
        flatShading: true
    });

    const jump = new THREE.Mesh(geometry, material);
    jump.rotation.x = -Math.PI / 2;
    jump.position.set(jumpCenterX, height, segmentIndex * (segmentIndex + 1));
    
    return jump;
}

function createAsphaltTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    const imageData = context.createImageData(256, 256);
    let noise = 18731;

    for (let pixel = 0; pixel < imageData.data.length; pixel += 4) {
        noise = (noise * 16807) % 2147483647;
        const grain = 55 + noise % 20;
        imageData.data[pixel] = grain;
        imageData.data[pixel + 1] = grain;
        imageData.data[pixel + 2] = grain;
        imageData.data[pixel + 3] = 255;
    }

    context.putImageData(imageData, 0, 0);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 25004);

    return texture;
}

// -----------------------------------------------------------------------------
// Checkpoint system for lap tracking
// ============================================================================

export function createCheckpoints(scene, trackLength, numCheckpoints) {
    const checkpoints = [];
    const step = trackLength / numCheckpoints;
    
    for (let i = 0; i < numCheckpoints; i++) {
        const z = -trackLength / 2 + i * step;
        const trackCenterX = 9 * Math.sin(z / 48) + 2 * Math.sin(z / 20);
        const heading = calculateTrackHeading(z);
        
        // Create checkpoint marker (visual indicator)
        const checkpointGroup = new THREE.Group();
        checkpointGroup.position.set(trackCenterX, 0.5, z);
        checkpointGroup.rotation.y = heading;
        
        // Checkpoint cone or flag
        const geometry = new THREE.ConeGeometry(0.3, 1.5, 8);
        const material = new THREE.MeshStandardMaterial({ 
            color: i % 2 ? 0x00ff00 : 0xffff00,
            flatShading: true 
        });
        
        const cone = new THREE.Mesh(geometry, material);
        checkpointGroup.add(cone);
        
        // Checkpoint marker on ground
        const markerGeometry = new THREE.RingGeometry(1, 1.2, 8);
        const markerMaterial = new THREE.MeshBasicMaterial({ 
            color: i % 2 ? 0x00ff00 : 0xffff00,
            side: THREE.DoubleSide 
        });
        
        const marker = new THREE.Mesh(markerGeometry, markerMaterial);
        marker.rotation.x = -Math.PI / 2;
        checkpointGroup.add(marker);
        
        scene.add(checkpointGroup);
        
        checkpoints.push({
            position: checkpointGroup.position.clone(),
            heading: checkpointGroup.rotation.y,
            id: i
        });
    }

    return checkpoints;
}

// -----------------------------------------------------------------------------
// Environment switching function (used by GameModeManager)
// ============================================================================

export function switchEnvironment(gameMode, scene, parameters = {}) {
    // Remove existing environment
    const worldGroup = scene.getObjectByName('gameWorld');
    if (worldGroup) {
        scene.remove(worldGroup);
    }

    // Create new environment based on mode
    let checkpoints = [];
    
    switch (gameMode) {
        case GameMode.CIRCUIT:
            const circuit = createCircuitEnvironment(scene, parameters);
            checkpoints = circuit.checkpoints || [];
            scene.name = 'circuitWorld';
            break;
        
        case GameMode.OPEN_WORLD:
            const world = createOpenWorldEnvironment(scene, parameters);
            checkpoints = []; // No fixed checkpoints in open world
            scene.name = 'openWorld';
            break;
        
        case GameMode.ADVENTURE:
            const adventure = createAdventureEnvironment(scene, parameters);
            checkpoints = []; // Open exploration mode
            scene.name = 'adventureWorld';
            break;
        
        default:
            // Default to circuit
            const defaultCircuit = createCircuitEnvironment(scene, parameters);
            checkpoints = defaultCircuit.checkpoints || [];
    }

    return {
        environmentType: gameMode,
        checkpoints
    };
}

// -----------------------------------------------------------------------------
// Export all functions for use by other modules
// ============================================================================

export default {
    GameMode,
    createCircuitEnvironment,
    createOpenWorldEnvironment,
    createAdventureEnvironment,
    createCheckpoints,
    switchEnvironment
};

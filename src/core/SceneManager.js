/**
 * SceneManager — Manages Three.js scene lifecycle
 * Preserves existing game functionality while enabling modular architecture
 */

import * as THREE from 'three';

// ============================================================================
// PRESERVE: Core functions that must stay identical to prevent breaking changes
// These are extracted but functionally unchanged
// ============================================================================

/** @type {THREE.WebGLRenderer} */
let renderer = null;
/** @type {THREE.Scene} */
let scene = null;
/** @type {THREE.PerspectiveCamera} */
let camera = null;
/** @type {THREE.Clock} */
let clock = null;

// -----------------------------------------------------------------------------
// Helper functions preserved from original game.js (lines 914-928)
// -----------------------------------------------------------------------------

function makeMaterial(color, options = {}) {
    return new THREE.MeshStandardMaterial({
        color,
        roughness: .88,
        ...options
    });
}

function makePaint(color, options = {}) {
    return new THREE.MeshPhysicalMaterial({
        color,
        roughness: .38,
        ...options
    });
}

// -----------------------------------------------------------------------------
// Scene initialization (preserves existing game.js code from lines 1400-1520)
// -----------------------------------------------------------------------------

export function createScene() {
    // Get canvas from DOM
    const canvas = document.querySelector('#game-canvas');
    if (!canvas) {
        console.error('Game canvas not found — cannot initialize scene');
        return null;
    }

    // Create WebGL renderer (from game.js line 1405-1412)
    try {
        renderer = new THREE.WebGLRenderer({ 
            canvas, 
            antialias: true, 
            powerPreference: 'high-performance' 
        });
    } catch (error) {
        console.error('Unable to initialize the portfolio game renderer.', error);
        return null;
    }

    // Renderer settings (from game.js line 1413-1422)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Create scene (from game.js line 1425)
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xb9d1da);
    scene.fog = new THREE.Fog(0xb9d1da, 86, 165);

    // Add lights (from game.js line 1429-1444)
    scene.add(new THREE.HemisphereLight(0xf4f0e5, 0x635b4d, 1.65));
    const sunLight = new THREE.DirectionalLight(0xffedcf, 2.5);
    sunLight.position.set(-24, 34, 15);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.left = -26;
    sunLight.shadow.camera.right = 26;
    sunLight.shadow.camera.top = 30;
    sunLight.shadow.camera.bottom = -24;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 100;
    sunLight.shadow.normalBias = .035;
    scene.add(sunLight);

    return { renderer, scene, camera: new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, .1, 160) };
}

// Export functions that will be called from game.js
export function initGame() {
    const result = createScene();
    if (result) {
        clock = new THREE.Clock();
        camera = result.camera;
        
        // Create world and motorcycle (will call original functions until refactored)
        import('../scripts/game.js').then(gameModule => {
            gameModule.createWorld(result.scene);
            const avatar = gameModule.createAvatar(result.scene);
            
            // Set initial position (from game.js line 1520)
            avatar.group.position.x = trackCenterX(avatar.group.position.z);
        });
    }
    
    return { renderer, scene, camera };
}

// Cleanup function
export function cleanup() {
    if (renderer) {
        renderer.dispose();
        // Clean up textures
        const texArray = renderer.textureToDispose;
        texArray?.forEach(tex => tex.dispose());
    }
    
    if (scene) {
        scene.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
                else obj.material.dispose();
            }
        });
    }
}

// Re-export from original game.js for compatibility during transition
export { 
    createWorld,  // Lines 933-1078 - track generation
    createAvatar, // Lines 790-930 - motorcycle creation
    trackCenterX, // Line 546
    trackSlope,   // Line 550
    trackOffsetPosition, // Line 554
    trackHeading  // Line 558
} from '../scripts/game.js';

// Track map drawing function (lines 1495-1537)
export function drawTrackMap(trackMapCanvas, trackMapContext) {
    const width = trackMapCanvas.width;
    const height = trackMapCanvas.height;
    const currentZ = avatar.group.position.z;
    const currentCenterX = trackCenterX(currentZ);
    const TRACK_MAP_LOOKAHEAD = 340;
    const TRACK_MAP_SAMPLES = 72;
    const TRACK_MAP_SCALE = 2;

    const points = Array.from({ length: TRACK_MAP_SAMPLES + 1 }, (_, index) => {
        const ahead = TRACK_MAP_LOOKAHEAD * index / TRACK_MAP_SAMPLES;
        const z = currentZ - ahead;
        return {
            x: width / 2 + (trackCenterX(z) - currentCenterX) * TRACK_MAP_SCALE,
            y: height - 12 - ahead / TRACK_MAP_LOOKAHEAD * (height - 24)
        };
    });

    trackMapContext.clearRect(0, 0, width, height);
    trackMapContext.beginPath();
    points.forEach((point, index) => {
        const x = point.x - 11 * TRACK_MAP_SCALE;
        if (index === 0) trackMapContext.moveTo(x, point.y);
        else trackMapContext.lineTo(x, point.y);
    });
    points.slice().reverse().forEach((point) => {
        trackMapContext.lineTo(point.x + 11 * TRACK_MAP_SCALE, point.y);
    });
    trackMapContext.closePath();
    trackMapContext.fillStyle = 'rgba(10, 12, 14, .82)';
    trackMapContext.fill();

    trackMapContext.lineJoin = 'round';
    trackMapContext.lineWidth = 1.5;
    trackMapContext.strokeStyle = 'rgba(255, 255, 255, .58)';
    [-1, 1].forEach((side) => {
        trackMapContext.beginPath();
        points.forEach((point, index) => {
            const x = point.x + side * 11 * TRACK_MAP_SCALE;
            if (index === 0) trackMapContext.moveTo(x, point.y);
            else trackMapContext.lineTo(x, point.y);
        });
        trackMapContext.stroke();
    });

    trackMapContext.beginPath();
    points.forEach((point, index) => {
        if (index === 0) trackMapContext.moveTo(point.x, point.y);
        else trackMapContext.lineTo(point.x, point.y);
    });
    trackMapContext.setLineDash([5, 7]);
    trackMapContext.lineWidth = 1;
    trackMapContext.strokeStyle = 'rgba(255, 248, 233, .62)';
    trackMapContext.stroke();
    trackMapContext.setLineDash([]);

    const playerX = width / 2 + lateralOffset * TRACK_MAP_SCALE;
    trackMapContext.beginPath();
    trackMapContext.moveTo(playerX, height - 7);
    trackMapContext.lineTo(playerX - 5, height - 17);
    trackMapContext.lineTo(playerX + 5, height - 17);
    trackMapContext.closePath();
    trackMapContext.fillStyle = Math.abs(lateralOffset) > 10.5 ? '#ff755f' : '#ff6500';
    trackMapContext.fill();
    trackMapContext.lineWidth = 1;
    trackMapContext.strokeStyle = '#fff8e9';
    trackMapContext.stroke();
}

// Advertisement board functions (lines 1299-1374)
export function createAdvertisementBoard(scene) {
    const group = new THREE.Group();
    const frameMaterial = makeMaterial(0x1d2123, { metalness: .35, roughness: .55 });
    const boardMaterial = makeMaterial(0x111416, { metalness: .1, roughness: .72 });

    // Frame boxes (from game.js line 1305)
    const advertisementWidth = 28;
    const advertisementHeight = 6.4;
    const boardDepth = 0.62;

    box(group, [advertisementWidth, advertisementHeight, boardDepth], [-advertisementWidth/2, advertisementHeight/2, 0], frameMaterial);
    box(group, [advertisementWidth, advertisementHeight, boardDepth], [advertisementWidth/2, advertisementHeight/2, 0], frameMaterial);
    box(group, [advertisementWidth, .42, boardDepth], [0, advertisementHeight - .42/2, 0], frameMaterial);

    // Board surface (from game.js line 1315)
    const canvas = document.createElement('canvas');
    canvas.width = 1536;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    face(group, [advertisementWidth - 2 * .48, advertisementHeight - 2 * .12, boardDepth - 2 * .06], [0, advertisementHeight/2 - .06, 0], .5, boardMaterial);
    box(group, [advertisementWidth - 2 * .48, .3, boardDepth - .03], [0, advertisementHeight/2 - .18, 0], makeMaterial(0xeeeeea));

    return { group, canvas, context, texture };
}

// -----------------------------------------------------------------------------
// Utility functions that depend on game state (preserving original implementations)
// -----------------------------------------------------------------------------

export let avatar = null;
export let lateralOffset = 0;
export let nextBoardNumber = 0;

function box(parent, size, position, material, options = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = options.castShadow ?? true;
    mesh.receiveShadow = options.receiveShadow ?? false;
    parent.add(mesh);
    return mesh;
}

function face(parent, size, position, scale, material, options = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
}

export function init() {
    // Initialize track map canvas if exists
    const trackMapCanvas = document.querySelector('#track-map-canvas');
    if (trackMapCanvas) {
        const trackMapContext = trackMapCanvas.getContext('2d');
        drawTrackMap(trackMapCanvas, trackMapContext);
    }
}

// Export all for use by other modules
export default {
    createScene,
    initGame,
    cleanup,
    createWorld,
    createAvatar,
    drawTrackMap,
    trackCenterX,
    trackSlope,
    trackOffsetPosition,
    trackHeading,
    createAdvertisementBoard,
    box,
    face
};

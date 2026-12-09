/**
 * Motorcycle Game V2 — Main Entry Point
 * Bootstraps all modules and initializes game
 */

// Import core modules
import './core/SceneManager.js';
import './motorcycle/MotorcycleFactory.js';
import './physics/RapierAdapter.js';
import './controls/KeyboardControls.js';
import './controls/TouchControls.js';
import './controls/GyroscopeControls.js';
import './cameras/CameraController.js';
import './environments/EnvironmentManager.js';
import './gameplay/GameModeManager.js';
import './ui/HUD.js';
import './audio/EngineAudio.js';
import './core/Game.js';

// Export main entry for external access if needed
export const game = {
    version: '2.0.0',
    ready: false,
    init() {
        console.log('Motorcycle Game V2 — Initializing...');
        // Game initialization handled by Game module
        return true;
    }
};

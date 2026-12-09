/**
 * GameModeManager — Handles switching between different game modes
 * Manages mode transitions and environment loading
 */

import { 
    createCircuitEnvironment, 
    createOpenWorldEnvironment,
    createAdventureEnvironment,
    switchEnvironment,
    GameMode
} from '../environments/EnvironmentManager.js';

// ============================================================================
// GAME MODE STATES
// ============================================================================

export const GameState = {
    PAUSED: 'paused',
    ACTIVE: 'active',
    CRASHED: 'crashed',
    FINISHED: 'finished',
    REPLAYING: 'replaying'
};

// -----------------------------------------------------------------------------
// Mode-specific configuration objects
// ============================================================================

const MODE_CONFIGS = {
    [GameMode.CIRCUIT]: {
        name: 'Circuit Racing',
        trackType: 'circuit',
        maxSpeed: 500,
        startingSpeed: 435,
        checkpoints: true,
        lapTracking: true,
        gravity: -9.81,
        difficultyRamp: {
            initialScore: 0,
            scorePerDistance: 1000,
            scorePenaltyPerFrame: 180
        }
    },

    [GameMode.OPEN_WORLD]: {
        name: 'Open World Touring',
        trackType: 'open-world',
        maxSpeed: 350,
        startingSpeed: 120,
        checkpoints: false,
        lapTracking: false,
        gravity: -9.81,
        difficultyRamp: {
            initialScore: 0,
            scorePerDistance: 500,
            scorePenaltyPerFrame: 0,
            speedLimitIncreaseAfterKm: 50
        }
    },

    [GameMode.ADVENTURE]: {
        name: 'Adventure / Off-Road',
        trackType: 'adventure',
        maxSpeed: 280,
        startingSpeed: 90,
        checkpoints: false,
        lapTracking: false,
        gravity: -9.81,
        difficultyRamp: {
            initialScore: 0,
            scorePerDistance: 300,
            scorePenaltyPerFrame: 0,
            terrainType: 'off-road'
        }
    },

    DEFAULT: GameMode.CIRCUIT
};

// -----------------------------------------------------------------------------
// Mode manager class that handles all mode-related logic
// ============================================================================

export class GameModeManager {
    constructor(gameState = GameState.PAUSED) {
        this.gameState = gameState;
        this.currentMode = MODE_CONFIGS.DEFAULT;
        
        // Mode-specific state variables
        this._lapCount = 0;
        this._currentLapTime = 0;
        this._bestLapTime = null;
        this._distanceTraveled = 0;
        this._totalScore = 0;
        this._previousTrackStatus = '';
        
        // Callbacks for mode events
        this._onChangeCallbacks = [];
        this._onCheckpointsCallbacks = [];
        this._onLapCompleteCallbacks = [];
    }

    /**
     * Change to a different game mode
     */
    changeMode(newMode, scene, parameters = {}) {
        if (!MODE_CONFIGS[newMode]) {
            console.warn(`Unknown game mode: ${newMode}. Using default.`);
            newMode = MODE_CONFIGS.DEFAULT;
        }

        const oldMode = this.currentMode;
        this.currentMode = newMode;
        this.gameState = GameState.ACTIVE;

        // Switch environment (loads appropriate world)
        switchEnvironment(newMode, scene, parameters);

        // Reset mode-specific state based on transition
        this._resetModeState(newMode);

        // Notify listeners
        this.notify('change', { from: oldMode, to: newMode });

        console.log(`Switched to game mode: ${newMode}`);
        
        return true;
    }

    /**
     * Reset state for specific mode type
     */
    _resetModeState(mode) {
        switch (mode) {
            case GameMode.CIRCUIT:
                this._lapCount = 0;
                this._distanceTraveled = 0;
                this._totalScore = 0;
                break;

            case GameMode.OPEN_WORLD:
            case GameMode.ADVENTURE:
                this._distanceTraveled = 0;
                this._totalScore = 0;
                break;

            default:
                // Preserve any custom state
        }
    }

    /**
     * Register for mode change events
     */
    onModeChange(callback) {
        if (typeof callback === 'function') {
            this._onChangeCallbacks.push(callback);
        }
        return () => {
            this._onChangeCallbacks = this._onChangeCallbacks.filter(cb => cb !== callback);
        };
    }

    /**
     * Register for checkpoint events
     */
    onCheckpoint(callback) {
        if (typeof callback === 'function') {
            this._onCheckpointsCallbacks.push(callback);
        }
        return () => {
            this._onCheckpointsCallbacks = this._onCheckpointsCallbacks.filter(cb => cb.callback !== callback);
        };
    }

    /**
     * Check if motorcycle is currently on track/asphalt
     */
    checkOnTrack(lateralOffset) {
        const modeConfig = MODE_CONFIGS[this.currentMode];
        
        // Circuit mode: strict track boundaries
        if (this.currentMode === GameMode.CIRCUIT) {
            return Math.abs(lateralOffset) <= 10.5;
        }

        // Open world/adventure: more forgiving but still track some score penalty
        const offRoadThreshold = this.currentMode === GameMode.ADVENTURE ? 20 : 12;
        return Math.abs(lateralOffset) <= offRoadThreshold;
    }

    /**
     * Update mode state based on player progress
     */
    update(deltaTime, position, speedMps, lateralOffset) {
        const modeConfig = MODE_CONFIGS[this.currentMode];

        // Update distance traveled
        if (modeConfig.lapTracking && Math.abs(speedMps) > 0.1) {
            this._distanceTraveled += Math.abs(speedMps) * deltaTime / 1000; // km
        }

        // Check checkpoints for circuit mode
        if (this.currentMode === GameMode.CIRCUIT && modeConfig.checkpoints) {
            const checkpoint = this._findNearestCheckpoint(position);
            if (checkpoint && !checkpoint.visited) {
                checkpoint.visited = true;
                this.notify('checkpoint', checkpoint);
            }
        }

        // Calculate current speed limit based on difficulty
        if (modeConfig.difficultyRamp?.speedLimitIncreaseAfterKm) {
            const reachedDifficultyLevel = Math.floor(this._distanceTraveled / modeConfig.difficultyRamp.speedLimitIncreaseAfterKm);
            const currentSpeedLimit = modeConfig.startingSpeed + (reachedDifficultyLevel * 10);
            return { ...modeConfig, maxSpeed: currentSpeedLimit };
        }

        // Update previous track status for UI feedback
        const onTrack = this.checkOnTrack(lateralOffset);
        if (onTrack !== this._previousTrackStatus) {
            this._previousTrackStatus = onTrack;
            return { ...modeConfig, offRoad: !onTrack };
        }

        return modeConfig;
    }

    /**
     * Get current configuration for the active game mode
     */
    getCurrentConfig() {
        const config = MODE_CONFIGS[this.currentMode];
        
        // Add difficulty scaling if not already present
        if (config.difficultyRamp) {
            const difficultyLevel = Math.floor(this._totalScore / config.difficultyRamp.scorePerDistance);
            return {
                ...config,
                maxSpeed: Math.min(
                    config.maxSpeed,
                    config.startingSpeed + difficultyLevel * 10
                )
            };
        }

        return config;
    }

    /**
     * Find nearest checkpoint position (circuit mode only)
     */
    _findNearestCheckpoint(position) {
        if (this.currentMode !== GameMode.CIRCUIT) return null;
        
        // This would iterate through checkpoint list and find closest
        // Simplified version - actual implementation needs checkpoint data
        return null;
    }

    /**
     * Complete a lap (circuit mode)
     */
    completeLap(lapTime) {
        if (this.currentMode !== GameMode.CIRCUIT || !MODE_CONFIGS[this.currentMode].lapTracking) return;

        this._lapCount++;
        
        // Calculate best lap for this lap count
        const currentLapTime = parseFloat(lapTime.toFixed(3));
        if (!this._bestLapTime || currentLapTime < this._bestLapTime) {
            this._bestLapTime = currentLapTime;
        }

        // Notify listeners
        this.notify('lapComplete', { 
            lapNumber: this._lapCount + 1,
            lapTime: parseFloat(lapTime.toFixed(3)),
            bestLapTime: this._bestLapTime?.toFixed(3) || null
        });

        console.log(`Lap ${this._lapCount + 1} completed in ${lapTime.toFixed(3)}s`);
        
        return true;
    }

    /**
     * Reset all mode state to initial values
     */
    reset() {
        this.gameState = GameState.PAUSED;
        this.currentMode = MODE_CONFIGS.DEFAULT;
        this._lapCount = 0;
        this._currentLapTime = 0;
        this._bestLapTime = null;
        this._distanceTraveled = 0;
        this._totalScore = 0;
        this._previousTrackStatus = '';

        // Notify listeners of reset
        this.notify('reset', {});
    }

    /**
     * Pause/Resume game state
     */
    pause(shouldPause) {
        if (shouldPause !== undefined) {
            this.gameState = shouldPause ? GameState.PAUSED : GameState.ACTIVE;
        } else {
            this.gameState = !this.gameState ? GameState.PAUSED : GameState.ACTIVE;
        }

        return this.gameState;
    }

    /**
     * Notify mode change event listeners
     */
    notify(event, data) {
        const handlers = this[`_${event}Callbacks`] || [];
        
        handlers.forEach(handler => {
            try {
                if (typeof handler === 'function') {
                    handler(data);
                }
            } catch (error) {
                console.error(`Error in mode manager ${event} callback:`, error);
            }
        });
    }

    /**
     * Get formatted lap time string (HH:MM:SS.mmm)
     */
    formatLapTime(seconds) {
        if (!seconds || isNaN(seconds)) return '00:00.000';

        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.round(seconds - hours * 3600 - minutes * 60);

        if (hours > 0) {
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0').substring(0, 3)}`;
    }

    /**
     * Get current game state string for UI
     */
    getStateDisplay() {
        const config = MODE_CONFIGS[this.currentMode];
        
        switch (this.gameState) {
            case GameState.CRASHED:
                return 'CRASHED';
            case GameState.PAUSED:
                return 'PAUSED';
            case GameState.FINISHED:
                return `FINISHED — ${config.name}`;
            
            default:
                if (config.lapTracking) {
                    return this._lapCount > 0 
                        ? `LAP ${this._lapCount + 1} — ${config.name}`
                        : `${config.name}`;
                }
                return `${config.name}`;
        }
    }

    /**
     * Get mode-specific HUD data for UI rendering
     */
    getHUDData() {
        const config = this.getCurrentConfig();
        
        return {
            mode: config.name,
            gameState: this.getStateDisplay(),
            lapNumber: MODE_CONFIGS[this.currentMode].lapTracking ? this._lapCount + 1 : null,
            distanceKm: this._distanceTraveled.toFixed(2),
            totalScore: Math.floor(this._totalScore),
            bestLapTime: MODE_CONFIGS[this.currentMode].lapTracking 
                ? this._bestLapTime?.toFixed(3) 
                : null,
            offRoad: false // Will be updated by update() method
        };
    }

    /**
     * Get all mode-specific state as object
     */
    getState() {
        return {
            ...this.getCurrentConfig(),
            lapNumber: this._lapCount + 1,
            lapTime: this.formatLapTime(this._currentLapTime),
            bestLapTime: this._bestLapTime?.toFixed(3) || null,
            distanceKm: this._distanceTraveled.toFixed(2),
            totalScore: Math.floor(this._totalScore)
        };
    }
}

// -----------------------------------------------------------------------------
// Mode-specific utilities
// ============================================================================

export function getModeFromIdentifier(identifier) {
    return identifier || MODE_CONFIGS.DEFAULT;
}

export function getAvailableModes() {
    return Object.keys(MODE_CONFIGS).map(key => ({
        id: key,
        value: key,
        label: MODE_CONFIGS[key].name
    }));
}

export default {
    GameModeManager,
    GameState,
    GameMode,
    MODE_CONFIGS,
    getModeFromIdentifier,
    getAvailableModes
};

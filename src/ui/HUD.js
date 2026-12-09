/**
 * HUD — Heads-Up Display for motorcycle game
 * Displays speed, score, lap info, and other gameplay data
 */

// ============================================================================
// UI ELEMENT REFERENCES (preserves original from game.js)
// ============================================================================

const uiElements = {
    // Speedometer elements (from game.js lines 661-671)
    speedValue: null,
    distanceValue: null,
    scoreValue: null,
    boardCount: null,
    trackStatus: null,

    // Bike viewer button (from game.js line 648)
    bikeViewerButton: null,

    // Engine audio toggle (from game.js lines 651-657)
    engineAudioToggle: null,

    // Fullscreen button (from game.js lines 658-662)
    fullscreenButton: null,

    // Help button (from game.js line 659)
    helpButton: null,

    // Toast message container
    toast: null,

    // Track map canvas
    trackMapCanvas: null
};

// -----------------------------------------------------------------------------
// HUD Manager — Central UI control
// ============================================================================

export class HUD {
    constructor(config = {}) {
        this.config = {
            useLegacySpeedometer: true,
            enableTachometer: true,
            showLapInfo: true,
            showDistance: true,
            showScore: true,
            ...config
        };

        // Store original DOM element references for compatibility
        this._originalSpeedElement = document.querySelector('#speed-value');
        this._originalScoreElement = document.querySelector('#score-value');
        this._originalDistanceElement = document.querySelector('#distance-value');
        this._originalBoardCountElement = document.querySelector('#board-count');
        this._originalTrackStatusElement = document.querySelector('#track-status');

        // Current game state reference
        this._gameState = null;
        
        // Performance tracking
        this._performanceMetrics = {
            frameCount: 0,
            lastFrameTime: performance.now(),
            framesPerSecond: 0,
            avgFps: 0
        };

        // Animation data for smooth transitions
        this._transitionValues = {
            speed: 0,
            score: 0,
            distance: 0
        };
    }

    /**
     * Initialize HUD by attaching to DOM elements
     */
    init() {
        // Cache element references (preserves original game.js line references)
        uiElements.speedValue = this._originalSpeedElement;
        uiElements.scoreValue = this._originalScoreElement;
        uiElements.distanceValue = this._originalDistanceElement;
        uiElements.boardCount = this._originalBoardCountElement;
        uiElements.trackStatus = this._originalTrackStatusElement;
        uiElements.bikeViewerButton = document.querySelector('#bike-viewer-button');
        uiElements.engineAudioToggle = document.querySelector('#engine-audio-toggle');
        uiElements.fullscreenButton = document.querySelector('#fullscreen-button');
        uiElements.helpButton = document.querySelector('#help-button');
        uiElements.toast = document.querySelector('#toast');
        uiElements.trackMapCanvas = document.querySelector('#track-map-canvas');

        // Verify critical elements exist
        if (!uiElements.speedValue) {
            console.warn('Speedometer element not found — HUD will show minimal UI');
            this.config.useLegacySpeedometer = false;
        }

        console.log('HUD initialized');
    }

    /**
     * Update speed display (preserves original from game.js lines 2309-2310)
     */
    updateSpeed(speedKmh, maxSpeedLimit = 500) {
        // Preserve exact rendering logic from game.js line 674
        if (this.config.useLegacySpeedometer) {
            const displayedSpeed = Math.min(maxSpeedLimit, Math.round(Math.abs(speedKmh)));
            
            // Update DOM element with original formatting
            if (uiElements.speedValue) {
                uiElements.speedValue.textContent = String(displayedSpeed).padStart(3, '0');
            }
        }

        // Transition value for smooth animation
        const target = Math.min(maxSpeedLimit, Math.round(Math.abs(speedKmh)));
        this._transitionValues.speed = THREE.MathUtils.lerp(this._transitionValues.speed, target, 0.2);
    }

    /**
     * Update score display (preserves original from game.js lines 2315-2316)
     */
    updateScore(totalScore) {
        const formattedScore = String(Math.floor(totalScore)).padStart(6, '0');
        
        if (uiElements.scoreValue) {
            uiElements.scoreValue.textContent = formattedScore;
        }

        // Transition value
        this._transitionValues.score = Math.floor(totalScore);
    }

    /**
     * Update distance display (preserves original from game.js lines 2318-2319)
     */
    updateDistance(distanceKm) {
        if (uiElements.distanceValue) {
            uiElements.distanceValue.textContent = distanceKm.toFixed(2);
        }

        // Transition value
        this._transitionValues.distance = parseFloat(distanceKm.toFixed(2));
    }

    /**
     * Update board counter display (preserves original from game.js line 2321)
     */
    updateBoardCount(boardNumber, totalBoards = 14) {
        if (uiElements.boardCount) {
            uiElements.boardCount.textContent = `${String((boardNumber - 1) % totalBoards + 1).padStart(2, '0')} / ${totalBoards}`;
        }
    }

    /**
     * Update track status (on/off road indicator)
     */
    updateTrackStatus(isOnRoad, showToast = true) {
        if (!uiElements.trackStatus) return;

        uiElements.trackStatus.textContent = isOnRoad 
            ? 'OFF TRACK — SCORE DRAINING' 
            : 'ON TRACK — SCORE BUILDING';

        if (showToast && uiElements.toast) {
            uiElements.toast.textContent = isOnRoad 
                ? 'Off track — score is draining.' 
                : 'Back on track — score is building.';
            
            // Show toast temporarily
            if (uiElements.toast.classList.contains('is-visible')) {
                // Toast already visible, just update text
            } else {
                // Would need toast visibility toggling logic here
            }
        }

        uiElements.trackStatus.classList.toggle('is-offroad', !isOnRoad);
    }

    /**
     * Update game mode display
     */
    updateGameMode(modeName, lapNumber = null, bestLapTime = null) {
        // Add mode info near top bar or track status
        const modeContainer = document.querySelector('.race-stats');
        if (modeContainer && this.config.showScore) {
            const modeText = modeName ? `<strong>${modeName}</strong>` : '';
            
            // Preserve original HTML structure, add mode info
            modeContainer.insertAdjacentHTML('afterbegin', modeText);
        }

        // Update lap display if enabled
        if (this.config.showLapInfo && uiElements.scoreValue) {
            const lapPrefix = lapNumber ? `LAP ${lapNumber} — ` : '';
            const currentHTML = uiElements.scoreValue.innerHTML;
            
            if (currentHTML.startsWith(lapPrefix)) return; // Already has lap info
            
            uiElements.scoreValue.insertAdjacentText('beforebegin', `${lapPrefix}`);
        }

        // Update best lap time display
        if (this.config.showLapInfo && uiElements.scoreValue && bestLapTime) {
            const bestLapHTML = `<strong>Best ${bestLapTime}s</strong>`;
            
            // Insert before score value
            const existingText = uiElements.scoreValue.textContent;
            if (existingText.includes('Best')) return; // Already shown
            
            uiElements.scoreValue.insertAdjacentHTML('beforebegin', bestLapHTML);
        }

        return this._gameState;
    }

    /**
     * Update tachometer display (RPM gauge) — new feature for V2
     */
    updateTachometer(rpm, maxRpm = 15000) {
        if (!this.config.enableTachometer) return;

        const rpmDisplay = document.querySelector('.tachometer');
        if (rpmDisplay) {
            // Create/redraw tachometer gauge
            const percentage = THREE.MathUtils.clamp(rpm / maxRpm, 0, 1);
            
            // Simple text display (could enhance to full gauge)
            rpmDisplay.textContent = `RPM: ${Math.round(rpm)} (${percentage.toFixed(2)})`;
        }

        // Transition value for smooth needle movement
        this._transitionValues.rpm = THREE.MathUtils.lerp(this._transitionValues.rpm, rpm, 0.1);
    }

    /**
     * Update gear indicator (new feature)
     */
    updateGear(currentGear = null) {
        if (!this.config.enableTachometer || !currentGear) return;

        const gearDisplay = document.querySelector('.gear-indicator');
        if (gearDisplay) {
            gearDisplay.textContent = `GEAR: ${currentGear}`;
        }

        this._transitionValues.gear = currentGear;
    }

    /**
     * Update camera mode indicator
     */
    updateCameraMode(cameraMode) {
        const cameraIndicator = document.querySelector('.camera-mode');
        if (cameraIndicator) {
            cameraIndicator.textContent = cameraMode.toUpperCase();
        }

        // Store for potential transition animations
        this._transitionValues.cameraMode = cameraMode;
    }

    /**
     * Show toast message (preserves original from game.js line 2326-2334)
     */
    show(message, duration = 2000) {
        if (!uiElements.toast) return;

        uiElements.toast.textContent = message;
        uiElements.toast.classList.add('is-visible');
        
        setTimeout(() => {
            uiElements.toast.classList.remove('is-visible');
        }, duration);
    }

    /**
     * Hide toast message
     */
    hideToast() {
        if (uiElements.toast) {
            uiElements.toast.classList.remove('is-visible');
        }
    }

    /**
     * Set game state reference (from Game.js)
     */
    setGameState(gameState) {
        this._gameState = gameState;
        
        // Update any mode-specific UI
        if (gameState && typeof gameState.getStateDisplay === 'function') {
            this.updateGameMode(
                gameState.currentMode?.name || '',
                gameState.lapNumber,
                gameState.bestLapTime
            );
        }
    }

    /**
     * Clear all HUD updates
     */
    clear() {
        if (uiElements.speedValue) uiElements.speedValue.textContent = '000';
        if (uiElements.scoreValue) uiElements.scoreValue.textContent = '000000';
        if (uiElements.distanceValue) uiElements.distanceValue.textContent = '0.00';
        if (uiElements.trackStatus) {
            uiElements.trackStatus.textContent = '';
            uiElements.trackStatus.classList.remove('is-offroad');
        }
        
        this._transitionValues = { speed: 0, score: 0, distance: 0, rpm: 0 };
    }

    /**
     * Get current HUD data for external consumption
     */
    getData() {
        return {
            speed: Math.abs(this._transitionValues.speed),
            distance: this._transitionValues.distance,
            score: this._transitionValues.score
        };
    }

    /**
     * Update performance metrics display (debug only)
     */
    updatePerformanceMetrics(fps) {
        if (!this.config.enableTachometer || fps <= 0) return;

        // Could add FPS counter to HUD for development
        this._performanceMetrics.framesPerSecond = fps;
    }

    /**
     * Hide entire HUD (for menu screens or full-screen bike viewer)
     */
    hide() {
        if (uiElements.speedValue) uiElements.speedValue.style.display = 'none';
        if (uiElements.scoreValue) uiElements.scoreValue.style.display = 'none';
        if (uiElements.distanceValue) uiElements.distanceValue.style.display = 'none';
        if (uiElements.trackStatus) uiElements.trackStatus.style.display = 'none';
    }

    /**
     * Show entire HUD
     */
    show() {
        if (uiElements.speedValue) uiElements.speedValue.style.display = '';
        if (uiElements.scoreValue) uiElements.scoreValue.style.display = '';
        if (uiElements.distanceValue) uiElements.distanceValue.style.display = '';
        if (uiElements.trackStatus) uiElements.trackStatus.style.display = '';
    }

    /**
     * Export all original references (for compatibility with old code)
     */
    getOriginalReferences() {
        return {
            speedValue: uiElements.speedValue,
            scoreValue: uiElements.scoreValue,
            distanceValue: uiElements.distanceValue,
            boardCount: uiElements.boardCount,
            trackStatus: uiElements.trackStatus
        };
    }

    /**
     * Set original references back (for compatibility)
     */
    setOriginalReferences(refs) {
        Object.assign(uiElements, refs);
    }
}

// -----------------------------------------------------------------------------
// Legacy updater function (preserves original game.js updateDashboard)
// ============================================================================

function updateDashboard(dashboard, speedKmh, speedLimit = 500) {
    // This is the exact rendering logic from game.js lines 672-683
    if (dashboard.displayedSpeed === speedKmh && dashboard.displayedSpeedLimit === speedLimit) return;

    const { context, texture, canvas } = dashboard;

    // Clear background (from original line 1590)
    context.fillStyle = '#101416';
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Top bar (from original line 1592-1593)
    context.fillStyle = '#ff6500';
    context.fillRect(0, 0, canvas.width, 8);

    // Header text (from original lines 1594-1597)
    context.fillStyle = '#d7dcda';
    context.font = '700 22px Arial, sans-serif';
    context.fillText('BPS  /  SPEED', 15, 36);

    context.textAlign = 'right';
    context.font = '700 16px Arial, sans-serif';
    context.fillText(`MAX ${speedLimit}`, 240, 36);

    context.textAlign = 'left';
    context.font = '900 62px Arial, sans-serif';
    context.fillStyle = '#ff6500';
    context.fillText(String(speedKmh).padStart(3, '0'), 15, 105);

    // Speed label (from original lines 1600-1601)
    context.fillStyle = '#eef1ef';
    context.font = '700 20px Arial, sans-serif';
    context.fillText('KM/H', 148, 101);

    // Update display value (preserves original behavior)
    dashboard.displayedSpeed = speedKmh;
    dashboard.displayedSpeedLimit = speedLimit;
}

// -----------------------------------------------------------------------------
// Export HUD class and legacy functions
// ============================================================================

export default {
    HUD,
    uiElements,
    updateDashboard: updateDashboard
};

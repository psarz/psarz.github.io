/**
 * EngineAudio — Procedural engine sound synthesis
 */

export class EngineSound {
    constructor() {
        this.enabled = false;
        this.context = null;
        this.masterGain = null;
        this.toneOscillators = [];
        
        // Speed-based pitch and volume tracking
        this.currentRPM = 0;      // Current engine speed (0-8000 RPM)
        this.idleRPM = 1000;
        this.maxRPM = 12000;
        this.idleVolume = 0.3;
        
        // Bind events
        this.bindEvents();
    }

    bindEvents() {
        window.addEventListener('resize', () => this.resize());
    }

    /**
     * Initialize audio context
     */
    init() {
        if (this.context) return true;

        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.context = new AudioContext();
            
            // Master gain (volume control)
            this.masterGain = this.context.createGain();
            this.masterGain.gain.value = 0.5;
            this.masterGain.connect(this.context.destination);
            
            // Enable sound system
            this.enabled = true;
            
            console.log('Engine audio initialized');
            return true;
        } catch (error) {
            console.warn('Audio initialization failed:', error);
            this.enabled = false;
            return false;
        }
    }

    /**
     * Update engine sound based on bike speed and RPM
     * @param {number} speedKmh - Current speed in km/h
     */
    update(speedKmh) {
        if (!this.enabled || !this.context) return;
        
        // Estimate RPM based on speed (simplified model)
        const gearRatio = 1.0 + Math.abs(speedKmh) / 35;
        this.currentRPM = Math.min(
            Math.max(this.idleRPM, speedKmh * gearRatio),
            this.maxRPM
        );

        // Calculate volume based on RPM
        const normalizedRPM = (this.currentRPM - this.idleRPM) / (this.maxRPM - this.idleRPM);
        const volume = THREE.MathUtils.lerp(this.idleVolume, 1.0, Math.pow(normalizedRPM, 2));
        
        // Calculate pitch shift based on RPM (lower octave for low speeds, higher for high speeds)
        const baseFrequency = 80;
        const pitchFactor = THREE.MathUtils.mapLinear(
            this.currentRPM / this.maxRPM, 
            0.1, 
            0.9, 
            1, 
            2
        );
        
        const frequency = baseFrequency * pitchFactor;

        // Generate engine sound using oscillators
        const gain = this.masterGain.gain;
        gain.setTargetAtTime(volume, this.context.currentTime, 0.1);

        // Create tonal engine sound (multiple harmonics)
        if (!this.toneOscillators.length || this.toneOscillators[0] !== frequency) {
            if (this.toneOscillators.length > 0) {
                this.toneOscillators.forEach(osc => osc.stop());
            }
            
            // Base tone (crankshaft frequency)
            const osc1 = this.context.createOscillator();
            osc1.type = 'sawtooth';
            osc1.frequency.value = frequency;
            
            // Low pass filter to reduce harshness
            const filter1 = this.context.createBiquadFilter();
            filter1.type = 'lowpass';
            filter1.frequency.value = frequency * 2;
            
            // Gain for first harmonic
            const gain1 = this.context.createGain();
            gain1.gain.value = 0.8;

            osc1.connect(filter1);
            filter1.connect(gain1);
            gain1.connect(this.masterGain);
            osc1.start();
            
            this.toneOscillators.push(osc1, frequency);
        }
    }

    /**
     * Set engine RPM directly (useful for manual control or sound tests)
     */
    setRPM(rpm) {
        this.currentRPM = Math.max(0, rpm);
        this.update(this.currentRPM);
    }

    /**
     * Reset to idle
     */
    reset() {
        this.currentRPM = this.idleRPM;
        if (this.masterGain) {
            this.masterGain.gain.setTargetAtTime(this.idleVolume, this.context.currentTime, 0.1);
        }
    }

    enable() {
        if (!this.enabled) {
            this.init();
        }
        
        if (!this.context) return;
        
        // Resume context if suspended (browser autoplay policy)
        if (this.context.state === 'suspended') {
            this.context.resume().then(() => {
                this.enabled = true;
            });
        } else {
            this.enabled = true;
        }
    }

    disable() {
        this.enabled = false;
        
        // Stop all oscillators
        if (this.toneOscillators.length > 0) {
            this.toneOscillators.forEach(osc => osc.stop());
        }
        this.toneOscillators = [];
    }

    resize() {
        // Handle audio context volume changes on window size change
        if (this.masterGain) {
            const gainValue = Math.min(0.5, 100 / window.innerWidth);
            this.masterGain.gain.setTargetAtTime(gainValue, this.context.currentTime, 0.1);
        }
    }

    // Export for use by other modules
    static defaultVolume = 0.5;
}

// Convenience export
export function createEngineAudio() {
    return new EngineSound();
}
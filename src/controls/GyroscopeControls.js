/**
 * GyroscopeControls — Device orientation input for mobile VR/AR devices
 */

export class GyroInputHandler {
    constructor() {
        this.enabled = false;
        this.rotationSpeed = 0.001;
        
        // Initial device orientation
        this.lastBeta = null;
        this.lastGamma = null;
        this.lastAlpha = null;

        // Current values
        this.yaw = 0;    // Horizontal rotation (-PI to PI)
        this.pitch = 0;  // Vertical tilt (-1 to 1)
        
        this.bindEvents();
    }

    bindEvents() {
        window.addEventListener('deviceorientation', (e) => this.handleOrientation(e), false);
    }

    handleOrientation(event) {
        if (!this.enabled) return;
        
        const beta = event.beta || 0;      // Tilt forwards/backwards (-180 to 180)
        const gamma = event.gamma || 0;    // Tilt left/right (-90 to 90)
        const alpha = event.alpha || 0;    // Rotation around Z axis (usually mobile phone portrait mode)

        // Calculate rotation changes
        if (this.lastBeta !== null && this.lastGamma !== null) {
            const yawChange = (gamma - this.lastGamma) * this.rotationSpeed;
            const pitchChange = (beta - this.lastBeta) * this.rotationSpeed;

            this.yaw += yawChange;
            this.pitch += pitchChange;

            // Clamp pitch to reasonable values
            this.pitch = Math.max(-0.8, Math.min(0.8, this.pitch));
            
            // Wrap yaw around 2PI
            this.yaw = ((this.yaw % (Math.PI * 2)) + Math.PI) % (Math.PI * 2);
        }

        this.lastBeta = beta;
        this.lastGamma = gamma;
        
        return {
            yaw: this.yaw,
            pitch: this.pitch
        };
    }

    update() {
        if (!this.enabled || !('deviceorientation' in window)) {
            return { yaw: 0, pitch: 0 };
        }
        
        return this.handleOrientation();
    }

    enable() {
        if (!this.enabled) {
            // Check if device supports deviceorientation
            if ('deviceorientation' in navigator) {
                this.enabled = true;
                console.log('Gyroscope controls enabled');
                
                // Try to request permission for newer devices (iOS 13+)
                if (typeof DeviceOrientationEvent !== 'undefined' && 
                    typeof DeviceOrientationEvent.requestPermission === 'function') {
                    // This is for iOS devices
                    DeviceOrientationEvent.requestPermission()
                        .then(permissionState => {
                            if (permissionState === 'granted') {
                                this.enabled = true;
                            } else {
                                console.log('Gyroscope permission denied');
                            }
                        })
                        .catch(console.error);
                }
            } else {
                // Non-iOS devices don't need permission
                this.enabled = true;
            }
        }
    }

    disable() {
        this.enabled = false;
        this.lastBeta = null;
        this.lastGamma = null;
        this.yaw = 0;
        this.pitch = 0;
    }

    reset() {
        this.yaw = 0;
        this.pitch = 0;
        this.lastBeta = null;
        this.lastGamma = null;
    }
}
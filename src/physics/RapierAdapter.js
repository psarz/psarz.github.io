import RAPIER from '@dimforge/rapier3d-compat';

export const PHYSICS_CONFIG = Object.freeze({
    gravity: { x: 0, y: -9.81, z: 0 },
    fixedTimeStep: 1 / 60,
    maxSubsteps: 5,
    groundHeight: -0.065,
    chassisCenterHeight: 0.72,
    maxFrameDelta: 0.1,
    suspensionDampingRatio: 0.86
});

let rapierInitialization;

export function initializeRapier() {
    if (!rapierInitialization) rapierInitialization = RAPIER.init();
    return rapierInitialization;
}

function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
}

function magnitude(vector) {
    return Math.hypot(vector.x, vector.y, vector.z);
}

function normalize(vector) {
    const length = magnitude(vector) || 1;
    return { x: vector.x / length, y: vector.y / length, z: vector.z / length };
}

function add(a, b) {
    return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scale(vector, amount) {
    return { x: vector.x * amount, y: vector.y * amount, z: vector.z * amount };
}

function dot(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function rotateVector(rotation, vector) {
    const qx = rotation.x;
    const qy = rotation.y;
    const qz = rotation.z;
    const qw = rotation.w;
    const ix = qw * vector.x + qy * vector.z - qz * vector.y;
    const iy = qw * vector.y + qz * vector.x - qx * vector.z;
    const iz = qw * vector.z + qx * vector.y - qy * vector.x;
    const iw = -qx * vector.x - qy * vector.y - qz * vector.z;
    return {
        x: ix * qw + iw * -qx + iy * -qz - iz * -qy,
        y: iy * qw + iw * -qy + iz * -qx - ix * -qz,
        z: iz * qw + iw * -qz + ix * -qy - iy * -qx
    };
}

function positive(value, fallback, name) {
    const number = value ?? fallback;
    if (!Number.isFinite(number) || number <= 0) throw new RangeError(`${name} must be a positive finite number.`);
    return number;
}

export class PhysicsAccumulator {
    constructor({ timeStep = PHYSICS_CONFIG.fixedTimeStep, maxSubsteps = PHYSICS_CONFIG.maxSubsteps, maxFrameDelta = PHYSICS_CONFIG.maxFrameDelta } = {}) {
        this.timeStep = positive(timeStep, PHYSICS_CONFIG.fixedTimeStep, 'timeStep');
        const substepLimit = positive(maxSubsteps, PHYSICS_CONFIG.maxSubsteps, 'maxSubsteps');
        if (!Number.isInteger(substepLimit)) throw new RangeError('maxSubsteps must be an integer.');
        this.maxSubsteps = substepLimit;
        this.maxFrameDelta = positive(maxFrameDelta, PHYSICS_CONFIG.maxFrameDelta, 'maxFrameDelta');
        this.accumulator = 0;
        this.totalSteps = 0;
        this.droppedTime = 0;
    }

    advance(deltaTime, step) {
        if (!Number.isFinite(deltaTime) || deltaTime < 0) throw new RangeError('deltaTime must be a non-negative finite number.');
        if (typeof step !== 'function') throw new TypeError('PhysicsAccumulator requires a step callback.');

        const acceptedDelta = Math.min(deltaTime, this.maxFrameDelta);
        this.droppedTime += deltaTime - acceptedDelta;
        this.accumulator += acceptedDelta;
        let steps = 0;
        while (this.accumulator + Number.EPSILON >= this.timeStep && steps < this.maxSubsteps) {
            step(this.timeStep);
            this.accumulator -= this.timeStep;
            steps += 1;
            this.totalSteps += 1;
        }
        if (steps === this.maxSubsteps && this.accumulator >= this.timeStep) {
            const retained = this.accumulator % this.timeStep;
            this.droppedTime += this.accumulator - retained;
            this.accumulator = retained;
        }
        return { steps, alpha: this.accumulator / this.timeStep };
    }

    reset() {
        this.accumulator = 0;
        this.totalSteps = 0;
        this.droppedTime = 0;
    }
}

export class MotorcycleDynamics {
    static async create(options = {}) {
        await initializeRapier();
        return new MotorcycleDynamics(options);
    }

    constructor(options = {}) {
        this.config = { ...PHYSICS_CONFIG, ...options };
        this.config.gravity = { ...PHYSICS_CONFIG.gravity, ...options.gravity };
        this.specs = options.motorcycleSpecs || {};
        this.mass = positive(this.specs.mass, 220, 'motorcycle mass');
        this.wheelbase = positive(this.specs.wheelbase, 1.45, 'wheelbase');
        this.centerHeight = positive(options.chassisCenterHeight, PHYSICS_CONFIG.chassisCenterHeight, 'chassisCenterHeight');
        this.centerOffset = {
            x: 0,
            y: this.centerHeight,
            z: this.wheelbase * (0.5 - 0.54)
        };
        this.groundHeight = Number.isFinite(options.groundHeight) ? options.groundHeight : PHYSICS_CONFIG.groundHeight;
        this.maxSteeringAngle = positive(this.specs.maxSteeringAngle, 0.3, 'maxSteeringAngle');
        this.maxLeanAngle = positive(this.specs.maxLeanAngle, 0.5, 'maxLeanAngle');
        this.maxSuspensionForce = this.mass * Math.abs(this.config.gravity.y) * 4;
        this.wheels = this._makeWheelConfigs();
        this._initialCompression = Math.min(this.wheels.front.maxCompression, this.wheels.rear.maxCompression) * 0.65;
        this._controls = { throttle: 0, steering: 0, frontBrake: false, rearBrake: false };
        this._collisions = [];
        this._disposed = false;
        this.accumulator = new PhysicsAccumulator({
            timeStep: options.fixedTimeStep ?? PHYSICS_CONFIG.fixedTimeStep,
            maxSubsteps: options.maxSubsteps ?? PHYSICS_CONFIG.maxSubsteps,
            maxFrameDelta: options.maxFrameDelta ?? PHYSICS_CONFIG.maxFrameDelta
        });

        this.world = new RAPIER.World(this.config.gravity);
        this.world.timestep = this.accumulator.timeStep;
        this.eventQueue = new RAPIER.EventQueue(true);
        this._createGround();
        this._createChassis(options.initialPosition, options.initialRotation);
    }

    _makeWheelConfigs() {
        const spec = this.specs;
        const mass = this.mass;
        const gravity = Math.abs(this.config.gravity.y);
        const makeWheel = (position, radius, travel, loadShare) => {
            const suspensionTravel = positive(travel, 0.16, `${position} suspension travel`);
            const wheelRadius = positive(radius, 0.32, `${position} wheel radius`);
            const restLength = suspensionTravel * 0.5;
            const maxCompression = Math.min(restLength * 0.75, suspensionTravel * 0.42);
            const maxExtension = suspensionTravel * 0.42;
            const axleOffset = position === 'front' ? -this.wheelbase / 2 : this.wheelbase / 2;
            const anchorHeight = position === 'front' ? 0.95 : 0.76;
            const mountOffset = anchorHeight - wheelRadius - restLength;
            return {
                position,
                axleOffset,
                anchorHeight,
                anchorLocal: { x: 0, y: anchorHeight - this.centerHeight, z: axleOffset - this.centerOffset.z },
                wheelRadius,
                suspensionTravel,
                restLength,
                maxCompression,
                maxExtension,
                mountOffset,
                springStiffness: 0,
                damping: 0,
                loadShare,
                state: {
                    inContact: false,
                    suspensionLength: restLength + maxExtension,
                    compression: -maxExtension,
                    springForce: 0,
                    contactPoint: null,
                    contactNormal: null,
                    rayOrigin: null,
                    rayEnd: null
                }
            };
        };

        const front = makeWheel('front', spec.frontWheelRadius, spec.frontSuspensionTravel, 0.54);
        const rear = makeWheel('rear', spec.rearWheelRadius, spec.rearSuspensionTravel, 0.46);
        const staticCompression = Math.min(front.maxCompression, rear.maxCompression) * 0.65;
        const loadPerCompression = mass * gravity / Math.max(staticCompression, 0.01);
        front.springStiffness = loadPerCompression * front.loadShare;
        rear.springStiffness = loadPerCompression * rear.loadShare;
        front.damping = 2 * this.config.suspensionDampingRatio * Math.sqrt(front.springStiffness * mass * front.loadShare);
        rear.damping = 2 * this.config.suspensionDampingRatio * Math.sqrt(rear.springStiffness * mass * rear.loadShare);
        return { front, rear };
    }

    _createGround() {
        const groundHalfThickness = 0.05;
        const ground = RAPIER.ColliderDesc.cuboid(500, groundHalfThickness, 100000)
            .setTranslation(0, this.groundHeight - groundHalfThickness, 0)
            .setFriction(1)
            .setRestitution(0)
            .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
        this.groundCollider = this.world.createCollider(ground);
    }

    _createChassis(initialPosition = {}, initialRotation = { x: 0, y: 0, z: 0, w: 1 }) {
        const compression = this._initialCompression;
        const rootPosition = {
            x: Number.isFinite(initialPosition.x) ? initialPosition.x : 0,
            y: Number.isFinite(initialPosition.y) ? initialPosition.y : this.groundHeight - compression,
            z: Number.isFinite(initialPosition.z) ? initialPosition.z : 0
        };
        const rotatedCenterOffset = rotateVector(initialRotation, this.centerOffset);
        const descriptor = RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(
                rootPosition.x + rotatedCenterOffset.x,
                rootPosition.y + rotatedCenterOffset.y,
                rootPosition.z + rotatedCenterOffset.z
            )
            .setRotation(initialRotation)
            .setLinearDamping(0.06)
            .setAngularDamping(2.2)
            .setCanSleep(false)
            .setCcdEnabled(true);
        this.chassisBody = this.world.createRigidBody(descriptor);

        const chassisCollider = RAPIER.ColliderDesc.cuboid(0.34, 0.27, 0.68)
            .setMass(this.mass)
            .setFriction(0.75)
            .setRestitution(0)
            .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
        this.chassisCollider = this.world.createCollider(chassisCollider, this.chassisBody);
        this._initialPose = { position: rootPosition, rotation: { ...initialRotation } };
    }

    _rootTransform() {
        const translation = this.chassisBody.translation();
        const rotation = this.chassisBody.rotation();
        const centerOffset = rotateVector(rotation, this.centerOffset);
        return {
            position: {
                x: translation.x - centerOffset.x,
                y: translation.y - centerOffset.y,
                z: translation.z - centerOffset.z
            },
            rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }
        };
    }

    _wheelRay(wheel) {
        const translation = this.chassisBody.translation();
        const rotation = this.chassisBody.rotation();
        const rayOrigin = add(translation, rotateVector(rotation, wheel.anchorLocal));
        const rayDirection = normalize(rotateVector(rotation, { x: 0, y: -1, z: 0 }));
        const maxToi = wheel.wheelRadius + wheel.mountOffset + wheel.restLength + wheel.maxExtension;
        const ray = new RAPIER.Ray(rayOrigin, rayDirection);
        const intersection = this.world.castRayAndGetNormal(
            ray,
            maxToi,
            true,
            undefined,
            undefined,
            undefined,
            this.chassisBody
        );

        wheel.state.rayOrigin = rayOrigin;
        wheel.state.rayEnd = add(rayOrigin, scale(rayDirection, maxToi));
        wheel.state.inContact = false;
        wheel.state.contactPoint = null;
        wheel.state.contactNormal = null;
        wheel.state.springForce = 0;

        if (!intersection) {
            wheel.state.suspensionLength = wheel.restLength + wheel.maxExtension;
            wheel.state.compression = -wheel.maxExtension;
            return null;
        }

        const point = ray.pointAt(intersection.timeOfImpact);
        const normal = intersection.normal.y < 0 ? scale(intersection.normal, -1) : intersection.normal;
        const rawLength = intersection.timeOfImpact - wheel.wheelRadius - wheel.mountOffset;
        const suspensionLength = clamp(
            rawLength,
            wheel.restLength - wheel.maxCompression,
            wheel.restLength + wheel.maxExtension
        );
        wheel.state.inContact = dot(normal, scale(rayDirection, -1)) > 0.15;
        wheel.state.suspensionLength = suspensionLength;
        wheel.state.compression = wheel.restLength - suspensionLength;
        wheel.state.contactPoint = { x: point.x, y: point.y, z: point.z };
        wheel.state.contactNormal = { x: normal.x, y: normal.y, z: normal.z };
        wheel.state.rayEnd = { x: point.x, y: point.y, z: point.z };
        return { rayOrigin, point: wheel.state.contactPoint, normal: wheel.state.contactNormal };
    }

    _applySuspension(wheel, contact) {
        if (!contact || !wheel.state.inContact) return;
        const pointVelocity = this.chassisBody.velocityAtPoint(contact.rayOrigin);
        const lengthVelocity = dot(pointVelocity, contact.normal);
        const springForce = clamp(
            wheel.springStiffness * wheel.state.compression - wheel.damping * lengthVelocity,
            0,
            this.maxSuspensionForce
        );
        wheel.state.springForce = springForce;
        if (springForce > 0) {
            this.chassisBody.addForceAtPoint(scale(contact.normal, springForce), contact.rayOrigin, true);
        }
    }

    _applyDriveForces() {
        const rotation = this.chassisBody.rotation();
        const forward = normalize(rotateVector(rotation, { x: 0, y: 0, z: -1 }));
        const velocity = this.chassisBody.linvel();
        const forwardSpeed = dot(velocity, forward);
        const driveForce = this._controls.throttle * this.maxDriveForce;
        if (driveForce) this.chassisBody.addForce(scale(forward, driveForce), true);

        const brakeAmount = (this._controls.frontBrake ? 0.72 : 0) + (this._controls.rearBrake ? 0.42 : 0);
        if (brakeAmount > 0 && Math.abs(forwardSpeed) > 0.01) {
            const brakingForce = Math.min(Math.abs(forwardSpeed) * this.mass / this.accumulator.timeStep, this.maxBrakeForce) * brakeAmount;
            this.chassisBody.addForce(scale(forward, -Math.sign(forwardSpeed) * brakingForce), true);
        }
        if (Math.abs(forwardSpeed) > 0.01) {
            this.chassisBody.addForce(scale(forward, -forwardSpeed * this.rollingResistance), true);
        }

        const yawRate = this.chassisBody.angvel().y;
        const targetYawRate = -forwardSpeed / this.wheelbase * Math.tan(this._controls.steering * this.maxSteeringAngle);
        const steeringTorque = clamp((targetYawRate - yawRate) * this.mass * 0.9, -this.maxSteeringTorque, this.maxSteeringTorque);
        if (Math.abs(steeringTorque) > 0.01) this.chassisBody.addTorque({ x: 0, y: steeringTorque, z: 0 }, true);
    }

    _applyUprightStability() {
        const up = rotateVector(this.chassisBody.rotation(), { x: 0, y: 1, z: 0 });
        const angularVelocity = this.chassisBody.angvel();
        const stiffness = this.mass * Math.abs(this.config.gravity.y) * 0.65;
        const damping = this.mass * 0.9;
        this.chassisBody.addTorque({
            x: -up.z * stiffness - angularVelocity.x * damping,
            y: 0,
            z: up.x * stiffness - angularVelocity.z * damping
        }, true);
    }

    _step() {
        this.chassisBody.resetForces(true);
        this.chassisBody.resetTorques(true);
        this.world.updateSceneQueries();
        for (const wheel of [this.wheels.front, this.wheels.rear]) {
            const contact = this._wheelRay(wheel);
            this._applySuspension(wheel, contact);
        }
        this._applyDriveForces();
        this._applyUprightStability();
        this.world.step(this.eventQueue);
        this.eventQueue.drainCollisionEvents((handle1, handle2, started) => {
            if (started) this._collisions.push({ collider1: handle1, collider2: handle2 });
        });
    }

    update(deltaTime) {
        this._assertActive();
        this._collisions.length = 0;
        const result = this.accumulator.advance(deltaTime, () => this._step());
        return { ...result, state: this.getState() };
    }

    setControls({ throttle = this._controls.throttle, steering = this._controls.steering, frontBrake = this._controls.frontBrake, rearBrake = this._controls.rearBrake } = {}) {
        this._controls.throttle = clamp(Number.isFinite(throttle) ? throttle : 0, 0, 1);
        this._controls.steering = clamp(Number.isFinite(steering) ? steering : 0, -1, 1);
        this._controls.frontBrake = Boolean(frontBrake);
        this._controls.rearBrake = Boolean(rearBrake);
    }

    setThrottle(value) {
        this.setControls({ throttle: value });
    }

    setSteering(value) {
        this.setControls({ steering: value });
    }

    setBrakes(front, rear = front) {
        this.setControls({ frontBrake: front, rearBrake: rear });
    }

    setRootPose(position, rotation = this.chassisBody.rotation()) {
        this._assertActive();
        const centerOffset = rotateVector(rotation, this.centerOffset);
        this.chassisBody.setTranslation({
            x: position.x + centerOffset.x,
            y: position.y + centerOffset.y,
            z: position.z + centerOffset.z
        }, true);
        this.chassisBody.setRotation(rotation, true);
        // Zero ALL velocity: the caller teleports the body to the arcade
        // pose every frame, so any preserved velocity (especially downward
        // from gravity) accumulates across teleports and the body sinks
        // through the raycast reach, falling forever.
        this.chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
        this.chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
        this.world.updateSceneQueries();
    }

    reset(position = this._initialPose.position, rotation = this._initialPose.rotation) {
        this._assertActive();
        this.accumulator.reset();
        this._controls = { throttle: 0, steering: 0, frontBrake: false, rearBrake: false };
        this._collisions.length = 0;
        this.chassisBody.resetForces(true);
        this.chassisBody.resetTorques(true);
        this.chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
        this.chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
        this.setRootPose(position, rotation);
        for (const wheel of [this.wheels.front, this.wheels.rear]) {
            wheel.state.inContact = false;
            wheel.state.springForce = 0;
        }
        return this.getState();
    }

    recover(position = null) {
        const recoveryPosition = position || {
            x: this.chassisBody.translation().x,
            y: this.groundHeight - this._initialCompression,
            z: this.chassisBody.translation().z
        };
        return this.reset(recoveryPosition, { x: 0, y: 0, z: 0, w: 1 });
    }

    addStaticBox({ position, halfExtents, friction = 0.8, restitution = 0 } = {}) {
        this._assertActive();
        const box = RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z)
            .setTranslation(position.x, position.y, position.z)
            .setFriction(friction)
            .setRestitution(restitution)
            .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
        return this.world.createCollider(box);
    }

    getState() {
        const rootTransform = this._rootTransform();
        const velocity = this.chassisBody.linvel();
        const snapshotWheel = (wheel) => ({
            ...wheel.state,
            wheelRadius: wheel.wheelRadius,
            restLength: wheel.restLength,
            maxCompression: wheel.maxCompression,
            maxExtension: wheel.maxExtension,
            springStiffness: wheel.springStiffness,
            damping: wheel.damping
        });
        const groundContacts = {
            front: snapshotWheel(this.wheels.front),
            rear: snapshotWheel(this.wheels.rear)
        };
        return {
            position: rootTransform.position,
            rotation: rootTransform.rotation,
            velocity: { x: velocity.x, y: velocity.y, z: velocity.z },
            speed: magnitude(velocity),
            onGround: groundContacts.front.inContact || groundContacts.rear.inContact,
            groundContacts,
            collisions: this._collisions.slice(),
            physicsSteps: this.accumulator.totalSteps,
            droppedTime: this.accumulator.droppedTime
        };
    }

    getDebugState() {
        const translation = this.chassisBody.translation();
        const rotation = this.chassisBody.rotation();
        const root = this._rootTransform();
        return {
            chassis: {
                position: { x: translation.x, y: translation.y, z: translation.z },
                rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
                halfExtents: { x: 0.34, y: 0.27, z: 0.68 }
            },
            rootPosition: root.position,
            wheels: [this.wheels.front, this.wheels.rear].map((wheel) => ({
                name: wheel.position,
                radius: wheel.wheelRadius,
                contact: wheel.state.inContact,
                origin: wheel.state.rayOrigin,
                rayEnd: wheel.state.rayEnd,
                point: wheel.state.contactPoint,
                normal: wheel.state.contactNormal,
                suspensionLength: wheel.state.suspensionLength,
                suspensionRestLength: wheel.restLength,
                springForce: wheel.state.springForce
            }))
        };
    }

    dispose() {
        if (this._disposed) return;
        this.eventQueue.free();
        this.world.free();
        this._disposed = true;
    }

    _assertActive() {
        if (this._disposed) throw new Error('Cannot use motorcycle physics after dispose().');
    }

    get maxDriveForce() {
        const torque = this.specs.engine?.torque ?? 110;
        const radius = this.specs.rearWheelRadius ?? 0.32;
        return torque * 4.2 / radius;
    }

    get maxBrakeForce() {
        return this.mass * Math.abs(this.config.gravity.y) * 1.35;
    }

    get maxSteeringTorque() {
        return this.mass * 4;
    }

    get rollingResistance() {
        return this.mass * 0.12;
    }
}

export async function createMotorcycleDynamics(options = {}) {
    return MotorcycleDynamics.create(options);
}

export default {
    PHYSICS_CONFIG,
    PhysicsAccumulator,
    MotorcycleDynamics,
    initializeRapier,
    createMotorcycleDynamics
};

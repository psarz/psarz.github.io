import * as THREE from 'three';

function makeLine(color) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, depthTest: false }));
    line.frustumCulled = false;
    line.renderOrder = 1000;
    return line;
}

function setLine(line, start, end) {
    const position = line.geometry.getAttribute('position');
    position.setXYZ(0, start.x, start.y, start.z);
    position.setXYZ(1, end.x, end.y, end.z);
    position.needsUpdate = true;
    line.geometry.computeBoundingSphere();
}

function makeLabel(color) {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 48;
    const context = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    sprite.scale.set(0.72, 0.18, 1);
    sprite.renderOrder = 1001;
    sprite.userData.context = context;
    sprite.userData.texture = texture;
    sprite.userData.color = color;
    return sprite;
}

function updateLabel(sprite, text, position) {
    const { context, texture, color } = sprite.userData;
    context.clearRect(0, 0, 192, 48);
    context.fillStyle = 'rgba(12, 17, 20, .82)';
    context.fillRect(0, 0, 192, 48);
    context.fillStyle = color;
    context.font = '700 24px monospace';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 96, 24);
    texture.needsUpdate = true;
    sprite.position.set(position.x, position.y + 0.12, position.z);
}

export class PhysicsDebugView {
    constructor(scene, dynamics, enabled = false) {
        this.scene = scene;
        this.dynamics = dynamics;
        this.group = new THREE.Group();
        this.group.name = 'rapier-physics-debug';
        this.group.visible = enabled;
        this.enabled = enabled;

        const state = dynamics.getDebugState();
        const box = new THREE.Mesh(
            new THREE.BoxGeometry(
                state.chassis.halfExtents.x * 2,
                state.chassis.halfExtents.y * 2,
                state.chassis.halfExtents.z * 2
            ),
            new THREE.MeshBasicMaterial({ color: 0xff3c55, wireframe: true, depthTest: false })
        );
        box.name = 'physics-chassis-wireframe';
        box.renderOrder = 1000;
        this.chassis = box;
        this.group.add(box);

        this.wheels = state.wheels.map((wheel, index) => {
            const color = index === 0 ? 0x2ee8a6 : 0x50adff;
            const ray = makeLine(color);
            const force = makeLine(0xffc857);
            const contact = new THREE.Mesh(
                new THREE.SphereGeometry(0.045, 10, 8),
                new THREE.MeshBasicMaterial({ color, depthTest: false })
            );
            const label = makeLabel(index === 0 ? '#2ee8a6' : '#50adff');
            ray.name = `${wheel.name}-suspension-ray`;
            force.name = `${wheel.name}-suspension-force`;
            contact.name = `${wheel.name}-ground-contact`;
            this.group.add(ray, force, contact, label);
            return { ray, force, contact, label };
        });
        scene.add(this.group);
        this.update();
    }

    setEnabled(enabled) {
        this.enabled = Boolean(enabled);
        this.group.visible = this.enabled;
        if (this.enabled) this.update();
    }

    update() {
        if (!this.enabled) return;
        const state = this.dynamics.getDebugState();
        this.chassis.position.set(state.chassis.position.x, state.chassis.position.y, state.chassis.position.z);
        this.chassis.quaternion.set(
            state.chassis.rotation.x,
            state.chassis.rotation.y,
            state.chassis.rotation.z,
            state.chassis.rotation.w
        );

        state.wheels.forEach((wheel, index) => {
            const visual = this.wheels[index];
            const origin = wheel.origin || state.rootPosition;
            const end = wheel.rayEnd || origin;
            setLine(visual.ray, origin, end);
            visual.ray.material.color.set(wheel.contact ? 0x2ee8a6 : 0xff5964);

            if (wheel.contact && wheel.point) {
                visual.contact.visible = true;
                visual.contact.position.set(wheel.point.x, wheel.point.y, wheel.point.z);
                updateLabel(visual.label, `${wheel.name} ${wheel.suspensionLength.toFixed(3)}m`, wheel.point);
            } else {
                visual.contact.visible = false;
                updateLabel(visual.label, `${wheel.name} no contact`, end);
            }

            const normal = wheel.normal || { x: 0, y: 1, z: 0 };
            const forceEnd = {
                x: origin.x + normal.x * wheel.springForce * 0.000035,
                y: origin.y + normal.y * wheel.springForce * 0.000035,
                z: origin.z + normal.z * wheel.springForce * 0.000035
            };
            setLine(visual.force, origin, forceEnd);
        });
    }

    dispose() {
        this.scene.remove(this.group);
        this.group.traverse((object) => {
            object.geometry?.dispose();
            if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
            else object.material?.dispose();
            object.userData.texture?.dispose();
        });
    }
}

export default PhysicsDebugView;

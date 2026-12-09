import * as THREE from 'three';

const MOTORCYCLE_SPECS = Object.freeze({
    streetfighter: {
        id: 'streetfighter', name: 'Streetfighter', modelNumber: '1390',
        primaryColor: 0xff6500, fairingColor: 0xe4e4df, accentColor: 0xc53026, rimColor: 0x24282a,
        mass: 275, wheelbase: 1.42, frontWheelRadius: 0.31, rearWheelRadius: 0.31,
        frontSuspensionTravel: 0.16, rearSuspensionTravel: 0.20,
        maxSteeringAngle: Math.PI * 0.18, maxLeanAngle: Math.PI * 0.32,
        engine: { displacement: 1390, cylinders: 4, maxRPM: 14500, redlineRPM: 13000, torque: 145 },
        tyres: { frontWidth: 0.12, rearWidth: 0.24, profile: 'sport', tread: 'road' },
        fullFairing: false, screenHeight: 0.33, seatHeight: 0.72, riderLean: 0.34
    },
    circuitRacer: {
        id: 'circuitRacer', name: 'Circuit Racer', modelNumber: 'RR',
        primaryColor: 0xc9362c, fairingColor: 0xe8e8e2, accentColor: 0x182126, rimColor: 0x25282c,
        mass: 198, wheelbase: 1.38, frontWheelRadius: 0.32, rearWheelRadius: 0.32,
        frontSuspensionTravel: 0.12, rearSuspensionTravel: 0.16,
        maxSteeringAngle: Math.PI * 0.17, maxLeanAngle: Math.PI * 0.42,
        engine: { displacement: 999, cylinders: 4, maxRPM: 15000, redlineRPM: 14000, torque: 112 },
        tyres: { frontWidth: 0.13, rearWidth: 0.24, profile: 'slick', tread: 'slick' },
        fullFairing: true, screenHeight: 0.44, seatHeight: 0.76, riderLean: 0.62
    },
    adventureTourer: {
        id: 'adventureTourer', name: 'Adventure Tourer', modelNumber: 'ADV',
        primaryColor: 0x167d91, fairingColor: 0x26373b, accentColor: 0xe5b34a, rimColor: 0xb88425,
        mass: 249, wheelbase: 1.58, frontWheelRadius: 0.355, rearWheelRadius: 0.33,
        frontSuspensionTravel: 0.22, rearSuspensionTravel: 0.28,
        maxSteeringAngle: Math.PI * 0.16, maxLeanAngle: Math.PI * 0.29,
        engine: { displacement: 1096, cylinders: 4, maxRPM: 9500, redlineRPM: 8500, torque: 118 },
        tyres: { frontWidth: 0.13, rearWidth: 0.24, profile: 'dual-sport', tread: 'block' },
        fullFairing: true, screenHeight: 0.92, seatHeight: 0.87, riderLean: 0.14
    }
});

const SPEC_ALIASES = Object.freeze({
    'circuit-racer': 'circuitRacer',
    'adventure-tourer': 'adventureTourer'
});

function makeMaterial(color, options = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.85, ...options });
}

function makeCarPaint(color, options = {}) {
    return new THREE.MeshPhysicalMaterial({
        color, metalness: 0.15, roughness: 0.32,
        clearcoat: 1, clearcoatRoughness: 0.08,
        envMapIntensity: 1.15,
        ...options
    });
}

function drawInstrumentDisplay(dashboard, speed, speedLimit) {
    const { context, canvas, displacement } = dashboard;
    const speedText = String(Math.max(0, Math.round(speed))).padStart(3, '0');
    if (true) {
        const grad = context.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, '#0e3542');
        grad.addColorStop(1, '#08222b');
        context.fillStyle = grad;
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#0a2a35';
        context.fillRect(0, 0, canvas.width, 44);
        context.fillStyle = '#43d4d0';
        context.fillRect(18, 40, canvas.width - 36, 4);
        context.textAlign = 'left';
        context.fillStyle = '#43d4d0';
        context.font = '700 22px monospace';
        context.fillText(`${displacement} CC`, 20, 30);
        context.textAlign = 'right';
        context.font = '700 18px monospace';
        context.fillText(`MAX ${speedLimit}`, canvas.width - 20, 30);
        context.textAlign = 'left';
        context.font = '700 96px monospace';
        context.fillText(speedText, 24, 190);
        context.font = '700 24px monospace';
        context.fillText('KM/H', 30, 228);
        context.fillStyle = '#19b8d8';
        context.fillRect(300, 70, 190, 52);
        context.fillRect(300, 134, 190, 52);
        context.fillStyle = '#06202a';
        context.font = '700 20px monospace';
        context.fillText('NAV', 316, 103);
        context.fillText('MEDIA', 316, 167);
        context.fillStyle = '#9fd8de';
        context.font = '400 20px monospace';
        context.fillText('No notifications', 24, 282);
    } else {
        context.fillStyle = '#0d171a';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#43d4d0';
        context.fillRect(14, 15, canvas.width - 28, 3);
        context.textAlign = 'left';
        context.font = '700 17px monospace';
        context.fillText(`${displacement} CC`, 16, 46);
        context.textAlign = 'right';
        context.font = '700 13px monospace';
        context.fillText(`MAX ${speedLimit}`, canvas.width - 16, 46);
        context.textAlign = 'left';
        context.font = '700 48px monospace';
        context.fillText(speedText, 18, 101);
        context.font = '700 14px monospace';
        context.fillText('KM/H', 164, 99);
    }
}

function addMesh(parent, geometry, mat, name, position = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

function addBox(parent, size, position, mat, name, rotation = [0, 0, 0]) {
    const mesh = addMesh(parent, new THREE.BoxGeometry(...size), mat, name, position);
    mesh.rotation.set(...rotation);
    return mesh;
}

function addBeam(parent, start, end, radius, mat, name = 'frame-tube', sides = 10) {
    const from = new THREE.Vector3(...start);
    const to = new THREE.Vector3(...end);
    const axis = new THREE.Vector3().subVectors(to, from);
    const mesh = addMesh(
        parent,
        new THREE.CylinderGeometry(radius, radius, axis.length(), sides),
        mat,
        name
    );
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
    return mesh;
}

function addCapsule(parent, radius, length, position, mat, name, rotation = [0, 0, 0]) {
    const mesh = addMesh(parent, new THREE.CapsuleGeometry(radius, length, 5, 12), mat, name, position);
    mesh.rotation.set(...rotation);
    return mesh;
}

function makeLoftGeometry(sections, radialSegments = 32) {
    const positions = [];
    const indices = [];
    sections.forEach(({ z, width, height, centerY }, sectionIndex) => {
        for (let segment = 0; segment < radialSegments; segment++) {
            const angle = segment / radialSegments * Math.PI * 2;
            positions.push(width * Math.cos(angle), centerY + height * Math.sin(angle), z);
        }
        if (sectionIndex === 0) return;
        const previous = (sectionIndex - 1) * radialSegments;
        const current = sectionIndex * radialSegments;
        for (let segment = 0; segment < radialSegments; segment++) {
            const next = (segment + 1) % radialSegments;
            const a = previous + segment;
            const b = current + segment;
            const c = current + next;
            const d = previous + next;
            indices.push(a, d, b, d, c, b);
        }
    });

    const startCenter = positions.length / 3;
    positions.push(0, sections[0].centerY, sections[0].z);
    const endCenter = positions.length / 3;
    positions.push(0, sections.at(-1).centerY, sections.at(-1).z);
    const endRing = (sections.length - 1) * radialSegments;
    for (let segment = 0; segment < radialSegments; segment++) {
        const next = (segment + 1) % radialSegments;
        indices.push(startCenter, next, segment);
        indices.push(endCenter, endRing + segment, endRing + next);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
}

function makeDrilledRotorGeometry(radius, innerRadius) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
    const centerCutout = new THREE.Path();
    centerCutout.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    shape.holes.push(centerCutout);
    for (let hole = 0; hole < 16; hole++) {
        const angle = hole / 16 * Math.PI * 2;
        const cutout = new THREE.Path();
        cutout.absarc(Math.cos(angle) * radius * 0.78, Math.sin(angle) * radius * 0.78, 0.009, 0, Math.PI * 2, true);
        shape.holes.push(cutout);
    }
    return new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 32 });
}

function makeTireTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    const image = context.createImageData(canvas.width, canvas.height);
    let seed = 7411;
    for (let pixel = 0; pixel < image.data.length; pixel += 4) {
        seed = (seed * 16807) % 2147483647;
        const shade = 19 + seed % 12;
        image.data[pixel] = shade;
        image.data[pixel + 1] = shade + 1;
        image.data[pixel + 2] = shade + 1;
        image.data[pixel + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    context.strokeStyle = 'rgba(4, 5, 5, .65)';
    context.lineWidth = 2;
    for (let x = -128; x < 384; x += 24) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x + 48, canvas.height);
        context.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 1);
    return texture;
}

function addSidePanel(parent, side, points, thickness, mat, name, sideOffset = 0.34) {
    const shape = new THREE.Shape();
    points.forEach(([z, y], index) => {
        if (index === 0) shape.moveTo(-z, y);
        else shape.lineTo(-z, y);
    });
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        curveSegments: 12
    });
    const mesh = addMesh(parent, geometry, mat.clone(), name, [side * sideOffset - (side < 0 ? thickness : 0), 0, 0]);
    mesh.rotation.y = Math.PI / 2;
    mesh.material.side = THREE.DoubleSide;
    return mesh;
}

class MotorcycleV2 {
    constructor(scene, specId = 'streetfighter') {
        if (!scene?.add) throw new TypeError('MotorcycleFactory requires a Three.js scene.');
        const normalizedId = SPEC_ALIASES[specId] || specId;
        const spec = MOTORCYCLE_SPECS[normalizedId];
        if (!spec) throw new RangeError(`Unknown motorcycle configuration: ${specId}`);

        this.scene = scene;
        this.specId = normalizedId;
        this.specs = {
            ...spec,
            engine: { ...spec.engine },
            tyres: { ...spec.tyres }
        };
        this.configs = {
            mode: 'play', speed: 0, rpm: 500, lean: 0, steering: 0,
            brake: false, clutch: false, frontCompression: 0, rearCompression: 0
        };

        this.root = new THREE.Group();
        this.root.name = `${normalizedId}-motorcycle`;
        this.group = this.root;
        this.chassis = new THREE.Group();
        this.chassis.name = 'chassis';
        this.root.add(this.chassis);

        this.frontAssembly = new THREE.Group();
        this.frontAssembly.name = 'frontAssembly';
        this.frontAssembly.position.set(0, spec.frontWheelRadius, -spec.wheelbase / 2);
        this.root.add(this.frontAssembly);
        this.frontWheel = new THREE.Group();
        this.frontWheel.name = 'frontWheel';
        this.frontAssembly.add(this.frontWheel);
        this.frontFork = new THREE.Group();
        this.frontFork.name = 'frontFork';
        this.frontAssembly.add(this.frontFork);
        this.frontSuspension = new THREE.Group();
        this.frontSuspension.name = 'frontSuspension';
        this.frontFork.add(this.frontSuspension);

        this.swingarm = new THREE.Group();
        this.swingarm.name = 'swingarm';
        this.swingarm.position.set(0, 0.54, 0.12);
        this.chassis.add(this.swingarm);
        this.rearWheel = new THREE.Group();
        this.rearWheel.name = 'rearWheel';
        this.rearWheel.position.set(0, spec.rearWheelRadius - this.swingarm.position.y, spec.wheelbase / 2 - this.swingarm.position.z);
        this.swingarm.add(this.rearWheel);
        this.rearSuspension = new THREE.Group();
        this.rearSuspension.name = 'rearSuspension';
        this.chassis.add(this.rearSuspension);

        this.handlebars = new THREE.Group();
        this.handlebars.name = 'handlebars';
        this.frontAssembly.add(this.handlebars);
        this.rider = new THREE.Group();
        this.rider.name = 'rider';
        this.chassis.add(this.rider);
        this.engine = new THREE.Group();
        this.engine.name = 'engine';
        this.chassis.add(this.engine);
        this.exhaust = new THREE.Group();
        this.exhaust.name = 'exhaust';
        this.chassis.add(this.exhaust);
        this.bodyPanels = new THREE.Group();
        this.bodyPanels.name = 'bodyPanels';
        this.chassis.add(this.bodyPanels);
        this.lights = new THREE.Group();
        this.lights.name = 'lights';
        this.chassis.add(this.lights);

        this._buildFrame();
        this._buildEngineAndExhaust();
        this._buildBodywork();
        this._buildFrontEnd();
        this._buildRearSuspension();
        this._buildWheels();
        this._buildControlsAndLights();
        this._buildRider();
        this.scene.add(this.root);
    }

    _buildFrame() {
        const frame = makeMaterial(0x34393a, { metalness: 0.78, roughness: 0.36 });
        const trellis = makeMaterial(this.specs.primaryColor, { metalness: 0.34, roughness: 0.4 });
        const front = -this.specs.wheelbase / 2;
        const rear = this.specs.wheelbase / 2;
        const framePoints = [
            [[-0.14, 0.48, front * 0.38], [-0.1, 0.78, -0.08]],
            [[0.14, 0.48, front * 0.38], [0.1, 0.78, -0.08]],
            [[-0.1, 0.78, -0.08], [0, 0.92, -0.42]],
            [[0.1, 0.78, -0.08], [0, 0.92, -0.42]],
            [[0, 0.92, -0.42], [0, 0.68, 0.22]],
            [[0, 0.68, 0.22], [-0.13, 0.52, rear * 0.58]],
            [[0, 0.68, 0.22], [0.13, 0.52, rear * 0.58]],
            [[-0.14, 0.48, front * 0.38], [0, 0.34, 0.05]],
            [[0.14, 0.48, front * 0.38], [0, 0.34, 0.05]]
        ];
        framePoints.forEach(([start, end], index) => addBeam(this.chassis, start, end, index < 4 ? 0.038 : 0.047, index < 4 ? trellis : frame));
        addBeam(this.chassis, [-0.22, 0.47, -0.03], [0.22, 0.47, -0.03], 0.035, frame, 'engine-mount');
        addBeam(this.chassis, [-0.18, 0.78, 0.25], [0.18, 0.78, 0.25], 0.04, frame, 'subframe-crossmember');
        const isAdvFrame = this.specs.id === 'adventureTourer';
        const pegZ = isAdvFrame ? -0.08 : 0.2;
        const pegY = isAdvFrame ? 0.42 : 0.39;
        for (const side of [-1, 1]) {
            addBeam(this.chassis, [side * 0.16, 0.54, 0.08], [side * 0.31, pegY + 0.01, pegZ], 0.026, frame, `footpeg-bracket-${side}`);
            const footpeg = addMesh(this.chassis, new THREE.CylinderGeometry(0.032, 0.032, 0.13, 12), makeMaterial(0x202526, { metalness: 0.42, roughness: 0.72 }), `footpeg-${side}`, [side * 0.31, pegY, pegZ]);
            footpeg.rotation.z = Math.PI / 2;
            addMesh(this.chassis, new THREE.SphereGeometry(0.024, 10, 8), frame, `footpeg-pivot-${side}`, [side * 0.18, 0.48, 0.08]);
        }
    }

    _buildEngineAndExhaust() {
        const alloy = makeMaterial(0x737a7b, { metalness: 0.78, roughness: 0.34 });
        const graphite = makeMaterial(0x252a2c, { metalness: 0.62, roughness: 0.4 });
        const cover = makeMaterial(this.specs.accentColor, { metalness: 0.3, roughness: 0.36 });
        const crankcase = addMesh(this.engine, new THREE.SphereGeometry(1, 32, 20), graphite, 'crankcase', [0, 0.43, -0.02]);
        crankcase.scale.set(0.27, 0.22, 0.31);

        for (const side of [-1, 1]) {
            const clutchCover = addMesh(this.engine, new THREE.CylinderGeometry(0.15, 0.15, 0.055, 32), side === 1 ? alloy : cover, side === 1 ? 'clutch-cover' : 'generator-cover', [side * 0.245, 0.43, 0.02]);
            clutchCover.rotation.z = Math.PI / 2;
            const coverRim = addMesh(this.engine, new THREE.TorusGeometry(0.13, 0.009, 8, 32), alloy, `engine-cover-rim-${side}`, [side * 0.279, 0.43, 0.02]);
            coverRim.rotation.y = Math.PI / 2;
            for (let bolt = 0; bolt < 6; bolt++) {
                const angle = bolt / 6 * Math.PI * 2;
                addMesh(this.engine, new THREE.CylinderGeometry(0.009, 0.009, 0.012, 8), alloy, `engine-cover-bolt-${side}-${bolt + 1}`,
                    [side * 0.282, 0.43 + Math.cos(angle) * 0.112, 0.02 + Math.sin(angle) * 0.112]);
            }
        }

        const exhaustMetal = makeMaterial(0x9b7958, { metalness: 0.86, roughness: 0.29 });
        const cylinderCount = this.specs.engine.cylinders;
        for (let index = 0; index < cylinderCount; index++) {
            const x = (index - (cylinderCount - 1) / 2) * 0.09;
            const barrel = addMesh(this.engine, new THREE.CylinderGeometry(0.062, 0.073, 0.22, 20, 1), alloy, `cylinder-barrel-${index + 1}`, [x, 0.66, -0.14]);
            barrel.rotation.x = -0.16;
            for (let fin = 0; fin < 5; fin++) {
                const coolingFin = addMesh(this.engine, new THREE.CylinderGeometry(0.079 - fin * 0.002, 0.079 - fin * 0.002, 0.014, 20), graphite, `cooling-fin-${index + 1}-${fin + 1}`, [x, 0.57 + fin * 0.042, -0.14]);
                coolingFin.rotation.x = -0.16;
            }
            addMesh(this.engine, new THREE.SphereGeometry(0.073, 16, 12), graphite, `cylinder-head-${index + 1}`, [x, 0.79, -0.16]).scale.set(1, 0.7, 1.05);

            const headerCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(x, 0.59, -0.23),
                new THREE.Vector3(x, 0.42, -0.31),
                new THREE.Vector3(x * 1.45, 0.27, -0.22),
                new THREE.Vector3(x * 1.65, 0.25, 0.08),
                new THREE.Vector3(x * 1.2, 0.32, 0.3)
            ]);
            addMesh(this.exhaust, new THREE.TubeGeometry(headerCurve, 28, 0.021, 10, false), exhaustMetal, `exhaust-header-${index + 1}`);
        }

        addMesh(this.engine, new THREE.CylinderGeometry(0.18, 0.2, 0.1, 20), alloy, 'oil-filter', [0.24, 0.32, -0.14]).rotation.z = Math.PI / 2;
        addBox(this.engine, [0.39, 0.065, 0.31], [0, 0.27, -0.02], graphite, 'oil-pan', [0.04, 0, 0]);
        for (let fin = 0; fin < 4; fin++) {
            addBox(this.engine, [0.46, 0.012, 0.26], [0, 0.235 - fin * 0.022, -0.02], alloy, `oil-pan-fin-${fin + 1}`);
        }

        if (true) {
            // Underbelly exhaust: headers sweep under the engine into a
            // low central muffler tucked beneath the crankcase, exiting
            // just ahead of the rear wheel — no side muffler.
            const bellyCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 0.3, 0.22),
                new THREE.Vector3(0.08, 0.22, 0.3),
                new THREE.Vector3(0.05, 0.2, 0.48),
                new THREE.Vector3(0, 0.21, 0.62)
            ]);
            addMesh(this.exhaust, new THREE.TubeGeometry(bellyCurve, 28, 0.042, 12, false), alloy, 'exhaust-midpipe');
            const bellyMuffler = addMesh(this.exhaust, new THREE.CylinderGeometry(0.085, 0.105, 0.42, 24, 2), makeMaterial(0x8a9092, { metalness: 0.92, roughness: 0.28 }), 'exhaust-muffler', [0, 0.21, 0.52]);
            bellyMuffler.rotation.x = Math.PI / 2;
            bellyMuffler.scale.set(1.15, 1, 0.82);
            addBox(this.exhaust, [0.2, 0.025, 0.3], [0, 0.3, 0.5], graphite, 'muffler-heat-shield', [0.05, 0, 0]);
            const bellyTip = addMesh(this.exhaust, new THREE.CylinderGeometry(0.055, 0.065, 0.05, 24), graphite, 'exhaust-tip', [0, 0.21, 0.74]);
            bellyTip.rotation.x = Math.PI / 2;
            addMesh(this.exhaust, new THREE.CylinderGeometry(0.038, 0.038, 0.02, 20), makeMaterial(0x14161a, { roughness: 0.9 }), 'exhaust-outlet', [0, 0.21, 0.765]).rotation.x = Math.PI / 2;
        } else {
            const exhaustCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 0.27, 0.24),
                new THREE.Vector3(0.22, 0.24, 0.34),
                new THREE.Vector3(0.36, 0.29, 0.5),
                new THREE.Vector3(0.43, 0.38, 0.68)
            ]);
            addMesh(this.exhaust, new THREE.TubeGeometry(exhaustCurve, 28, 0.046, 12, false), alloy, 'exhaust-midpipe');
            const muffler = addMesh(this.exhaust, new THREE.CylinderGeometry(0.075, 0.105, 0.46, 24, 2), makeMaterial(0x737a7b, { metalness: 0.9, roughness: 0.25 }), 'exhaust-muffler', [0.43, 0.43, 0.79]);
            muffler.rotation.x = Math.PI / 2;
            const heatShield = addBox(this.exhaust, [0.025, 0.18, 0.31], [0.52, 0.46, 0.77], graphite, 'muffler-heat-shield', [0.08, 0, 0]);
            for (const side of [-1, 1]) {
                const exhaustTip = addMesh(this.exhaust, new THREE.CylinderGeometry(0.064, 0.071, 0.04, 24), graphite, `exhaust-tip-${side}`, [0.43, 0.43, 1.025]);
                exhaustTip.rotation.x = Math.PI / 2;
                exhaustTip.position.x += side * 0.008;
            }
        }
    }

    _buildBodywork() {
        const spec = this.specs;
        const paint = makeCarPaint(spec.primaryColor);
        const fairing = makeCarPaint(spec.fairingColor, { side: THREE.DoubleSide });
        const accent = makeCarPaint(spec.accentColor, { roughness: 0.38 });
        const black = makeMaterial(0x171b1d, { roughness: 0.82, metalness: 0.08, envMapIntensity: 0.5 });
        const carbon = makeMaterial(0x202526, { metalness: 0.35, roughness: 0.45, envMapIntensity: 0.9 });

        const isAdvTank = spec.id === 'adventureTourer';
        const tankSections = isAdvTank
            ? [
                { z: -0.78, width: 0.05, height: 0.08, centerY: 0.9 },
                { z: -0.68, width: 0.2, height: 0.16, centerY: 0.92 },
                { z: -0.5, width: 0.31, height: 0.21, centerY: 0.95 },
                { z: -0.28, width: 0.34, height: 0.2, centerY: 0.95 },
                { z: -0.06, width: 0.3, height: 0.16, centerY: 0.91 },
                { z: 0.1, width: 0.18, height: 0.11, centerY: 0.86 },
                { z: 0.18, width: 0.03, height: 0.04, centerY: 0.84 }
            ]
            : [
                { z: -0.76, width: 0.035, height: 0.075, centerY: 0.88 },
                { z: -0.67, width: 0.15, height: 0.15, centerY: 0.9 },
                { z: -0.48, width: 0.25, height: 0.2, centerY: 0.93 },
                { z: -0.25, width: 0.28, height: 0.19, centerY: 0.93 },
                { z: -0.04, width: 0.24, height: 0.15, centerY: 0.89 },
                { z: 0.12, width: 0.14, height: 0.1, centerY: 0.84 },
                { z: 0.2, width: 0.025, height: 0.035, centerY: 0.82 }
            ];
        addMesh(this.bodyPanels, makeLoftGeometry(tankSections, 36), paint, 'fuelTank');
        if (isAdvTank) {
            // Sculpted ADV tank: raised centre spine in accent colour with
            // a silver filler cap, flanked by wide knee-grip shoulders.
            const spine = addBox(this.bodyPanels, [0.13, 0.035, 0.52], [0, 1.13, -0.3], accent, 'tank-center-spine', [-0.04, 0, 0]);
            spine.scale.x = 0.9;
            addBox(this.bodyPanels, [0.1, 0.02, 0.16], [0, 1.145, -0.08], accent, 'tank-spine-tail', [-0.1, 0, 0]);
            const capBase = addMesh(this.bodyPanels, new THREE.CylinderGeometry(0.062, 0.068, 0.02, 24), makeMaterial(0xa8adae, { metalness: 0.9, roughness: 0.25 }), 'fuelCap', [0, 1.155, -0.32]);
            capBase.rotation.x = Math.PI / 2;
            addMesh(this.bodyPanels, new THREE.CylinderGeometry(0.045, 0.045, 0.014, 24), makeMaterial(0x252a2b, { metalness: 0.82, roughness: 0.28 }), 'fuel-cap-center', [0, 1.162, -0.32]).rotation.x = Math.PI / 2;
            [-1, 1].forEach((side) => {
                const shoulder = addBox(this.bodyPanels, [0.16, 0.05, 0.42], [side * 0.24, 1.02, -0.28], black, `tank-shoulder-${side}`, [0.05, side * 0.06, side * -0.18]);
                shoulder.castShadow = false;
                const gripPad = addBox(this.bodyPanels, [0.02, 0.16, 0.26], [side * 0.325, 0.9, -0.14], black, `tank-grip-pad-${side}`, [0.12, side * 0.05, -0.12]);
                gripPad.material.roughness = 0.9;
            });
        } else {
            const tankShoulder = addBox(this.bodyPanels, [0.035, 0.016, 0.38], [0, 1.115, -0.32], accent, 'tank-center-stripe', [-0.03, 0, 0]);
            tankShoulder.scale.x = 0.8;
            const tankCap = addMesh(this.bodyPanels, new THREE.CylinderGeometry(0.047, 0.052, 0.018, 24), makeMaterial(0x252a2b, { metalness: 0.82, roughness: 0.28 }), 'fuelCap', [0, 1.135, -0.25]);
            tankCap.rotation.x = Math.PI / 2;
            addMesh(this.bodyPanels, new THREE.TorusGeometry(0.042, 0.004, 6, 24), makeMaterial(0xa8adae, { metalness: 0.9 }), 'fuel-cap-rim', [0, 1.146, -0.25]).rotation.x = Math.PI / 2;
            [-1, 1].forEach((side) => {
                const gripPad = addBox(this.bodyPanels, [0.018, 0.14, 0.23], [side * 0.263, 0.88, -0.13], black, `tank-grip-pad-${side}`, [0.12, side * 0.05, -0.12]);
                gripPad.material.roughness = 0.9;
            });
        }

        if (spec.id === 'adventureTourer') {
            // Stepped two-level ADV saddle: wide flat rider section flowing
            // into a raised pillion, like the reference top-down view.
            const riderSeatSections = [
                { z: 0.14, width: 0.1, height: 0.04, centerY: spec.seatHeight + 0.03 },
                { z: 0.24, width: 0.2, height: 0.055, centerY: spec.seatHeight + 0.015 },
                { z: 0.42, width: 0.23, height: 0.06, centerY: spec.seatHeight },
                { z: 0.54, width: 0.22, height: 0.055, centerY: spec.seatHeight + 0.01 }
            ];
            addMesh(this.bodyPanels, makeLoftGeometry(riderSeatSections, 28), black, 'seat');
            const pillionSections = [
                { z: 0.54, width: 0.2, height: 0.05, centerY: spec.seatHeight + 0.055 },
                { z: 0.66, width: 0.21, height: 0.065, centerY: spec.seatHeight + 0.07 },
                { z: 0.8, width: 0.19, height: 0.06, centerY: spec.seatHeight + 0.065 },
                { z: 0.9, width: 0.08, height: 0.04, centerY: spec.seatHeight + 0.05 }
            ];
            addMesh(this.bodyPanels, makeLoftGeometry(pillionSections, 28), black, 'passenger-seat');
            // Step riser between rider and pillion levels.
            addBox(this.bodyPanels, [0.36, 0.05, 0.06], [0, spec.seatHeight + 0.03, 0.55], black, 'seat-step-riser', [-0.15, 0, 0]);
            const tailSections = [
                { z: 0.6, width: 0.2, height: 0.055, centerY: spec.seatHeight + 0.05 },
                { z: 0.74, width: 0.2, height: 0.09, centerY: spec.seatHeight + 0.09 },
                { z: 0.88, width: 0.16, height: 0.11, centerY: spec.seatHeight + 0.13 },
                { z: 0.98, width: 0.1, height: 0.09, centerY: spec.seatHeight + 0.16 },
                { z: 1.04, width: 0.03, height: 0.05, centerY: spec.seatHeight + 0.17 }
            ];
            addMesh(this.bodyPanels, makeLoftGeometry(tailSections, 28), paint, 'tailCowl');
            // Sharp upswept tail tip with a full-width LED strip, like the
            // reference bike — plus a dark undertail wedge.
            addBox(this.bodyPanels, [0.2, 0.045, 0.1], [0, spec.seatHeight + 0.17, 1.0], paint, 'tail-tip', [0.18, 0, 0]);
            addBox(this.bodyPanels, [0.17, 0.03, 0.02], [0, spec.seatHeight + 0.175, 1.045], makeMaterial(0xe84b35, { emissive: 0xc22e1a, emissiveIntensity: 1.1 }), 'tail-led-strip', [0.18, 0, 0]);
            addBox(this.bodyPanels, [0.24, 0.14, 0.3], [0, spec.seatHeight - 0.08, 0.82], black, 'undertail-wedge', [0.22, 0, 0]);
        } else {
            const seatSections = [
                { z: 0.17, width: 0.12, height: 0.045, centerY: spec.seatHeight + 0.045 },
                { z: 0.28, width: 0.22, height: 0.065, centerY: spec.seatHeight + 0.02 },
                { z: 0.52, width: 0.24, height: 0.072, centerY: spec.seatHeight },
                { z: 0.72, width: 0.2, height: 0.062, centerY: spec.seatHeight + 0.025 },
                { z: 0.83, width: 0.07, height: 0.035, centerY: spec.seatHeight + 0.05 }
            ];
            addMesh(this.bodyPanels, makeLoftGeometry(seatSections, 28), black, 'seat');

            const tailSections = [
                { z: 0.56, width: 0.21, height: 0.07, centerY: spec.seatHeight + 0.09 },
                { z: 0.7, width: 0.2, height: 0.12, centerY: spec.seatHeight + 0.13 },
                { z: 0.86, width: 0.15, height: 0.13, centerY: spec.seatHeight + 0.16 },
                { z: 0.97, width: 0.09, height: 0.09, centerY: spec.seatHeight + 0.19 },
                { z: 1.02, width: 0.03, height: 0.05, centerY: spec.seatHeight + 0.2 }
            ];
            addMesh(this.bodyPanels, makeLoftGeometry(tailSections, 28), paint, 'tailCowl');
            addBox(this.bodyPanels, [0.32, 0.035, 0.08], [0, spec.seatHeight - 0.05, 0.6], black, 'passenger-seat');
            addBox(this.bodyPanels, [0.19, 0.04, 0.09], [0, spec.seatHeight + 0.2, 0.98], paint, 'tail-tip', [0.18, 0, 0]);
            addBox(this.bodyPanels, [0.22, 0.13, 0.28], [0, spec.seatHeight - 0.06, 0.8], black, 'undertail-wedge', [0.22, 0, 0]);
        }
        addBox(this.bodyPanels, [0.42, 0.11, 0.46], [0, 0.68, 0.39], fairing, 'under-seat-panels', [-0.08, 0, 0]);

        const streetProfile = [
            [-0.62, 0.63], [-0.54, 0.82], [-0.34, 0.88], [-0.12, 0.78],
            [-0.04, 0.58], [-0.25, 0.47], [-0.52, 0.5]
        ];
        const racerProfile = [
            [-1.04, 0.64], [-1.0, 0.87], [-0.84, 1.02], [-0.58, 1.03],
            [-0.39, 0.88], [-0.29, 0.65], [-0.48, 0.47], [-0.82, 0.45]
        ];
        const adventureProfile = [
            [-0.98, 0.6], [-0.92, 0.86], [-0.76, 0.97], [-0.56, 0.94],
            [-0.4, 0.78], [-0.36, 0.58], [-0.52, 0.48], [-0.82, 0.5]
        ];
        const profile = spec.id === 'streetfighter' ? streetProfile : spec.id === 'circuitRacer' ? racerProfile : adventureProfile;
        const mainPanel = paint;
        [-1, 1].forEach((side) => {
            const isAdvPanel = spec.id === 'adventureTourer';
            addSidePanel(this.bodyPanels, side, profile, isAdvPanel ? 0.03 : 0.045, mainPanel, `main-fairing-panel-${side}`, isAdvPanel ? 0.3 : 0.34);
            const graphic = spec.id === 'streetfighter'
                ? [[-0.54, 0.59], [-0.38, 0.74], [-0.17, 0.67], [-0.28, 0.55]]
                : isAdvPanel
                    ? [[-0.88, 0.68], [-0.74, 0.84], [-0.56, 0.8], [-0.64, 0.66], [-0.8, 0.6]]
                    : [[-0.94, 0.67], [-0.78, 0.87], [-0.48, 0.82], [-0.59, 0.66], [-0.83, 0.57]];
            addSidePanel(this.bodyPanels, side, graphic, 0.012, fairing, `fairing-graphic-${side}`, isAdvPanel ? 0.345 : 0.4);
            if (!isAdvPanel) {
                addSidePanel(this.bodyPanels, side, [[-0.84, 0.52], [-0.61, 0.61], [-0.42, 0.55], [-0.62, 0.46]], 0.014, accent, `lower-accent-panel-${side}`, 0.42);
            }
            addBox(this.bodyPanels, [0.1, 0.21, 0.035], [side * 0.25, 0.52, -0.16], makeMaterial(0x262b2d, { metalness: 0.46 }), `engine-cover-${side}`, [0.12, side * 0.1, 0]);
            addBox(this.bodyPanels, [0.12, 0.045, 0.025], [side * 0.37, 0.47, -0.64], carbon, `fairing-vent-${side}`, [0.1, 0, side * 0.08]);
            for (let vent = 0; vent < 3; vent++) {
                addBox(this.bodyPanels, [0.014, 0.012, 0.11], [side * 0.385, 0.47 - vent * 0.02, -0.64], black, `vent-slat-${side}-${vent + 1}`);
            }
            for (const [bolt, y, z] of [[1, 0.88, -0.9], [2, 0.55, -0.84], [3, 0.53, -0.47]]) {
                addMesh(this.bodyPanels, new THREE.SphereGeometry(0.012, 8, 6), makeMaterial(0xaeb3b4, { metalness: 0.86, roughness: 0.25 }), `panel-fastener-${side}-${bolt}`, [side * 0.387, y, z]);
            }
        });

        const noseSections = spec.id === 'adventureTourer'
            ? [
                { z: -1.12, width: 0.04, height: 0.05, centerY: 0.8 },
                { z: -1.06, width: 0.2, height: 0.12, centerY: 0.82 },
                { z: -0.92, width: 0.33, height: 0.21, centerY: 0.84 },
                { z: -0.72, width: 0.29, height: 0.19, centerY: 0.8 },
                { z: -0.58, width: 0.18, height: 0.13, centerY: 0.75 }
            ]
            : [
                { z: -1.04, width: 0.035, height: 0.055, centerY: 0.84 },
                { z: -0.98, width: 0.18, height: 0.13, centerY: 0.85 },
                { z: -0.82, width: 0.31, height: 0.22, centerY: 0.83 },
                { z: -0.65, width: 0.27, height: 0.18, centerY: 0.78 },
                { z: -0.55, width: 0.17, height: 0.12, centerY: 0.74 }
            ];
        addMesh(this.bodyPanels, makeLoftGeometry(noseSections, 32), spec.fullFairing ? paint : fairing, 'front-cowl');
        if (spec.id === 'adventureTourer') {
            // ADV beak under the headlights, like the reference front end.
            addBox(this.bodyPanels, [0.3, 0.07, 0.22], [0, 0.62, -1.02], black, 'adv-front-beak', [0.22, 0, 0]);
            addBox(this.bodyPanels, [0.34, 0.05, 0.1], [0, 0.7, -0.98], fairing, 'adv-headlight-brow', [0.1, 0, 0]);
        }

        const radiator = addBox(this.bodyPanels, [0.43, 0.29, 0.055], [0, 0.49, -0.49], makeMaterial(0x262b2d, { metalness: 0.38, roughness: 0.66 }), 'radiator-core', [0.12, 0, 0]);
        radiator.castShadow = false;
        for (let fin = 0; fin < 15; fin++) {
            addBox(this.bodyPanels, [0.41, 0.008, 0.008], [0, 0.36 + fin * 0.018, -0.525], makeMaterial(0x73797a, { metalness: 0.76, roughness: 0.4 }), `radiator-fin-${fin + 1}`);
        }
        addBox(this.bodyPanels, [0.18, 0.045, 0.28], [0, 0.72, -0.58], black, 'headlight-surround');

        const windscreenMaterial = new THREE.MeshPhysicalMaterial({
            color: spec.id === 'adventureTourer' ? 0xd6e8ea : 0x9fc8d0, roughness: 0.08, metalness: 0.05,
            transparent: true, opacity: spec.id === 'adventureTourer' ? 0.34 : 0.48, clearcoat: 1,
            side: THREE.DoubleSide, depthWrite: false
        });
        const windscreenShape = new THREE.Shape();
        windscreenShape.moveTo(-0.18, 0);
        windscreenShape.quadraticCurveTo(-0.21, spec.screenHeight * 0.42, -0.15, spec.screenHeight * 0.78);
        windscreenShape.quadraticCurveTo(0, spec.screenHeight, 0.15, spec.screenHeight * 0.78);
        windscreenShape.quadraticCurveTo(0.21, spec.screenHeight * 0.42, 0.18, 0);
        windscreenShape.closePath();
        const windscreenZ = spec.id === 'adventureTourer' ? -1.02 : -0.83;
        const windscreenY = spec.id === 'adventureTourer' ? 1.08 : 1.0;
        const windscreen = addMesh(this.bodyPanels, new THREE.ShapeGeometry(windscreenShape, 16), windscreenMaterial, 'windscreen', [0, windscreenY, windscreenZ]);
        windscreen.scale.x = spec.id === 'adventureTourer' ? 1.55 : spec.id === 'circuitRacer' ? 0.94 : 0.72;
        windscreen.rotation.x = spec.id === 'adventureTourer' ? -0.1 : -0.18;
        if (spec.id === 'adventureTourer') {
            // Four visor mounting bolts, as on the reference bike.
            const boltMat = makeMaterial(0x9aa0a2, { metalness: 0.85, roughness: 0.3 });
            for (const [bx, by] of [[-0.14, 1.62], [0.14, 1.62], [-0.16, 1.22], [0.16, 1.22]]) {
                const bolt = addMesh(this.bodyPanels, new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12), boltMat, 'windscreen-bolt', [bx, by, -1.0]);
                bolt.rotation.x = Math.PI / 2 - 0.1;
            }
        }
        const screenBorder = new THREE.LineLoop(
            new THREE.BufferGeometry().setFromPoints(windscreenShape.getPoints(20)),
            new THREE.LineBasicMaterial({ color: 0xc6edf1, transparent: true, opacity: 0.72 })
        );
        screenBorder.name = 'windscreen-border';
        screenBorder.position.copy(windscreen.position);
        screenBorder.rotation.copy(windscreen.rotation);
        screenBorder.scale.copy(windscreen.scale);
        this.bodyPanels.add(screenBorder);

        const rearFender = addBox(this.bodyPanels, [0.38, 0.045, 0.34], [0, 0.39, 0.83], black, 'rear-mudguard', [0.18, 0, 0]);
        rearFender.castShadow = true;

        if (spec.id === 'adventureTourer') {
            // Clean ADV tail — no pannier/saddle boxes or floating tank bag.
        }

        if (spec.id === 'circuitRacer') {
            addBox(this.bodyPanels, [0.18, 0.035, 0.07], [0, 0.78, -0.57], accent, 'race-number-plate');
        }
    }

    _buildFrontEnd() {
        const chrome = makeMaterial(0xd6dbdd, { metalness: 1.0, roughness: 0.12, envMapIntensity: 1.3 });
        const black = makeMaterial(0x252a2b, { metalness: 0.75, roughness: 0.32, envMapIntensity: 1.0 });
        const gold = makeMaterial(0xc9973f, { metalness: 1.0, roughness: 0.24, envMapIntensity: 1.25 });
        const fender = makeCarPaint(this.specs.fullFairing ? this.specs.primaryColor : 0x24292a, { roughness: 0.36 });
        const forkTop = 0.91;
        const isAdvFork = this.specs.id === 'adventureTourer';
        for (const side of [-1, 1]) {
            const forkX = side * 0.13;
            if (isAdvFork) {
                // Africa-Twin style USD forks: long gold upper tubes, a
                // black seal band, then painted lower guards to the axle.
                addBeam(this.frontFork, [forkX, 0.3, 0.025], [forkX, forkTop, -0.015], 0.047, gold, `fork-outer-${side}`);
                addBeam(this.frontFork, [forkX, 0.26, 0.025], [forkX, 0.34, 0.025], 0.05, black, `fork-seal-band-${side}`);
                addBeam(this.frontFork, [forkX, 0.02, 0.02], [forkX, 0.3, 0.025], 0.042, black, `fork-lower-slider-${side}`);
                addBeam(this.frontSuspension, [forkX, 0.06, 0], [forkX, 0.74, 0.015], 0.026, chrome, `fork-stanchion-${side}`);
                const dustSeal = addMesh(this.frontFork, new THREE.CylinderGeometry(0.052, 0.052, 0.045, 20), black, `fork-seal-${side}`, [forkX, 0.3, 0.025]);
                dustSeal.rotation.z = Math.PI / 2;
                // Clean gold USD leg — no lower guard block or reflector.
            } else {
                addBeam(this.frontFork, [forkX, 0.27, 0.025], [forkX, forkTop, -0.015], 0.049, gold, `fork-outer-${side}`);
                addBeam(this.frontFork, [forkX, 0.04, 0.02], [forkX, 0.34, 0.025], 0.043, black, `fork-lower-slider-${side}`);
                addBeam(this.frontSuspension, [forkX, 0.06, 0], [forkX, 0.74, 0.015], 0.027, chrome, `fork-stanchion-${side}`);
                const dustSeal = addMesh(this.frontFork, new THREE.CylinderGeometry(0.054, 0.054, 0.05, 20), black, `fork-seal-${side}`, [forkX, 0.29, 0.025]);
                dustSeal.rotation.z = Math.PI / 2;
                const forkGuard = addBox(this.frontFork, [0.014, 0.35, 0.08], [side * 0.19, 0.15, -0.02], fender, `fork-guard-${side}`, [-0.08, 0, 0]);
                forkGuard.castShadow = false;
            }
        }
        addBeam(this.frontFork, [-0.2, forkTop, -0.015], [0.2, forkTop, -0.015], 0.055, black, 'upper-triple-clamp');
        addBeam(this.frontFork, [-0.19, 0.16, 0.025], [0.19, 0.16, 0.025], 0.05, black, 'lower-triple-clamp');

        const caliperMat = makeMaterial(0xd8a23a, { metalness: 0.5, roughness: 0.35 });
        [-1, 1].forEach((side) => {
            const caliper = addMesh(this.frontFork, new THREE.CapsuleGeometry(0.052, 0.14, 5, 12), caliperMat, `front-caliper-${side}`, [side * 0.2, -0.1, 0.12]);
            caliper.scale.set(0.8, 1, 0.72);
            caliper.rotation.x = -0.25;
            for (let piston = 0; piston < 2; piston++) {
                const x = side * 0.225;
                const y = -0.14 + piston * 0.085;
                addMesh(this.frontFork, new THREE.CylinderGeometry(0.023, 0.023, 0.026, 16), chrome, `front-caliper-piston-${side}-${piston + 1}`, [x, y, 0.15]).rotation.z = Math.PI / 2;
                addMesh(this.frontFork, new THREE.CylinderGeometry(0.009, 0.009, 0.012, 8), black, `front-caliper-bolt-${side}-${piston + 1}`, [side * 0.24, y, 0.16]).rotation.z = Math.PI / 2;
            }

            const brakeLine = new THREE.CatmullRomCurve3([
                new THREE.Vector3(side * 0.22, 0.9, -0.02),
                new THREE.Vector3(side * 0.2, 0.75, 0.08),
                new THREE.Vector3(side * 0.19, 0.48, 0.12),
                new THREE.Vector3(side * 0.2, 0.18, 0.15),
                new THREE.Vector3(side * 0.2, -0.11, 0.14)
            ]);
            addMesh(this.frontAssembly, new THREE.TubeGeometry(brakeLine, 32, 0.007, 6, false), black, `front-brake-hose-${side}`);
        });

        if (isAdvFork) {
            // High ADV front fender on fork braces, clear of the tyre —
            // like the reference bike — instead of a hugger mudguard.
            const highFender = addBox(this.frontFork, [0.3, 0.03, 0.52], [0, this.specs.frontWheelRadius + 0.09, -0.08], fender, 'front-mudguard', [0.12, 0, 0]);
            highFender.castShadow = false;
            addBox(this.frontFork, [0.3, 0.025, 0.16], [0, this.specs.frontWheelRadius + 0.13, -0.3], fender, 'mudguard-tail', [0.3, 0, 0]);
            for (const side of [-1, 1]) {
                addBeam(this.frontFork, [side * 0.13, 0.62, -0.02], [side * 0.13, this.specs.frontWheelRadius + 0.07, -0.1], 0.014, black, `fender-brace-${side}`);
            }
        } else {
            const fenderGeometry = new THREE.TorusGeometry(this.specs.frontWheelRadius * 0.98, 0.035, 10, 40, Math.PI);
            const frontMudguard = addMesh(this.frontFork, fenderGeometry, fender, 'front-mudguard', [0, 0, 0]);
            frontMudguard.rotation.y = Math.PI / 2;
            const fenderTail = addBox(this.frontFork, [0.29, 0.025, 0.13], [0, 0.07, 0.34], fender, 'mudguard-tail', [-0.25, 0, 0]);
            fenderTail.castShadow = false;
        }
    }

    _buildRearSuspension() {
        const black = makeMaterial(0x2b3031, { metalness: 0.68, roughness: 0.38 });
        const spring = makeMaterial(0xd29a3b, { metalness: 0.74, roughness: 0.32 });
        const pivot = [0, 0.54, 0.12];
        const axle = [0, this.specs.rearWheelRadius, this.specs.wheelbase / 2];
        const isSingleSided = true;
        if (isSingleSided) {
            // Single-sided swingarm: one sculpted arm on the right carrying
            // the axle, leaving the left side of the wheel fully exposed.
            const armProfile = [[-0.06, -0.04], [0.1, 0.12], [0.42, 0.1], [0.62, -0.04], [0.3, -0.15]];
            addSidePanel(this.swingarm, 1, armProfile, 0.055, black, 'swingarm-single-arm', 0.13);
            addBeam(this.swingarm, [0.14, -0.02, -0.04], [0.15, axle[1] - pivot[1], axle[2] - pivot[2]], 0.04, black, 'swingarm-rail');
            addBeam(this.swingarm, [0.15, -0.01, 0], [0.15, -0.01, 0.2], 0.05, spring, 'axle-adjuster');
            // Exposed hub carrier + axle nut on the open left side.
            addMesh(this.swingarm, new THREE.CylinderGeometry(0.055, 0.055, 0.05, 18), makeMaterial(0x9da3a4, { metalness: 0.9, roughness: 0.25 }), 'rear-hub-carrier', [-0.12, axle[1] - pivot[1], axle[2] - pivot[2]]).rotation.z = Math.PI / 2;
            addMesh(this.swingarm, new THREE.CylinderGeometry(0.028, 0.028, 0.04, 6), makeMaterial(0x6d7375, { metalness: 0.9, roughness: 0.3 }), 'rear-axle-nut', [-0.16, axle[1] - pivot[1], axle[2] - pivot[2]]).rotation.z = Math.PI / 2;
        } else {
            for (const side of [-1, 1]) {
                addBeam(this.swingarm, [side * 0.09, -0.03, -0.06], [side * 0.1, axle[1] - pivot[1], axle[2] - pivot[2]], 0.035, black, `swingarm-rail-${side}`);
                addBeam(this.swingarm, [side * 0.1, -0.01, 0], [side * 0.1, -0.01, 0.2], 0.052, spring, `axle-adjuster-${side}`);
                addSidePanel(
                    this.swingarm,
                    side,
                    [[-0.04, -0.02], [0.12, 0.13], [0.48, 0.09], [0.64, -0.08], [0.28, -0.16]],
                    0.018,
                    black,
                    `swingarm-side-plate-${side}`,
                    0.11
                );
            }
        }
        addBeam(this.swingarm, [-0.1, axle[1] - pivot[1], axle[2] - pivot[2]], [0.1, axle[1] - pivot[1], axle[2] - pivot[2]], 0.035, black, 'swingarm-axle');
        const sprocketMaterial = makeMaterial(0x9da3a4, { metalness: 0.88, roughness: 0.28 });
        const rearSprocket = addMesh(this.swingarm, makeDrilledRotorGeometry(0.15, 0.075), sprocketMaterial, 'rear-sprocket', [0.115, axle[1] - pivot[1], axle[2] - pivot[2]]);
        rearSprocket.rotation.y = Math.PI / 2;
        const frontSprocket = addMesh(this.chassis, new THREE.CylinderGeometry(0.115, 0.115, 0.028, 24), sprocketMaterial, 'front-sprocket', [0.15, 0.33, 0.12]);
        frontSprocket.rotation.z = Math.PI / 2;
        // No exposed chain loop — the single-sided arm side stays clean.
        addBeam(this.rearSuspension, [0, 0.78, 0.22], [0, 0.57, 0.31], 0.045, black, 'rear-shock-damper');
        for (let turn = 0; turn < 7; turn++) {
            const y = 0.58 + turn * 0.026;
            const coil = addMesh(this.rearSuspension, new THREE.TorusGeometry(0.058, 0.009, 6, 16), spring, `rear-spring-coil-${turn + 1}`, [0, y, 0.285]);
            coil.rotation.x = Math.PI / 2;
        }
        const caliper = addBox(this.swingarm, [0.1, 0.16, 0.12], [0.16, -0.02, 0.08], spring, 'rear-brake-caliper');
        caliper.rotation.x = -0.18;
    }

    _buildWheels() {
        const tireTexture = makeTireTexture();
        const rubber = makeMaterial(0x1d1f20, { map: tireTexture, bumpMap: tireTexture, bumpScale: 0.012, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.35 });
        const sidewall = makeMaterial(0x1a1c1d, { roughness: 0.92, metalness: 0.0, envMapIntensity: 0.3 });
        const rim = makeMaterial(this.specs.rimColor, { metalness: 0.85, roughness: 0.28, envMapIntensity: 1.1 });
        const hub = makeMaterial(0x3a4043, { metalness: 0.9, roughness: 0.3, envMapIntensity: 1.0 });
        const rotorMetal = makeMaterial(0xc2c7c9, { metalness: 1.0, roughness: 0.18, envMapIntensity: 1.3 });
        const spec = this.specs;

        for (const [wheel, radius, width, label] of [
            [this.frontWheel, spec.frontWheelRadius, spec.tyres.frontWidth, 'front'],
            [this.rearWheel, spec.rearWheelRadius, spec.tyres.rearWidth, 'rear']
        ]) {
            const tyre = addMesh(wheel, new THREE.TorusGeometry(radius * 0.79, radius * 0.2, 18, 48), rubber, `${label}-tyre`);
            tyre.rotation.y = Math.PI / 2;
            const rimMesh = addMesh(wheel, new THREE.TorusGeometry(radius * 0.61, 0.023, 10, 48), rim, `${label}-rim`);
            rimMesh.rotation.y = Math.PI / 2;
            const hubMesh = addMesh(wheel, new THREE.CylinderGeometry(radius * 0.13, radius * 0.13, width * 1.25, 20), hub, `${label}-hub`);
            hubMesh.rotation.z = Math.PI / 2;
            const hubCollar = addMesh(wheel, new THREE.CylinderGeometry(radius * 0.19, radius * 0.19, width * 0.22, 20), rotorMetal, `${label}-hub-collar`);
            hubCollar.rotation.z = Math.PI / 2;

            for (const side of [-1, 1]) {
                const sideRing = addMesh(wheel, new THREE.TorusGeometry(radius * 0.89, 0.007, 6, 48), sidewall, `${label}-sidewall-ring-${side}`, [side * width * 0.43, 0, 0]);
                sideRing.rotation.y = Math.PI / 2;
                const spokeCount = spec.tyres.profile === 'dual-sport' ? 18 : 5;
                for (let spoke = 0; spoke < spokeCount; spoke++) {
                    const angle = spoke / spokeCount * Math.PI * 2;
                    const spokeThickness = spec.tyres.profile === 'dual-sport' ? 0.006 : 0.014;
                    const hubRadius = radius * (spec.tyres.profile === 'dual-sport' ? 0.14 : 0.18);
                    const rimRadius = radius * 0.59;
                    const start = [side * width * 0.4, hubRadius * Math.cos(angle), hubRadius * Math.sin(angle)];
                    const endAngle = angle + (spec.tyres.profile === 'dual-sport' ? 0.11 : 0.22);
                    const end = [side * width * 0.35, rimRadius * Math.cos(endAngle), rimRadius * Math.sin(endAngle)];
                    addBeam(wheel, start, end, spokeThickness, rim, `${label}-spoke-${side}-${spoke + 1}`, spec.tyres.profile === 'dual-sport' ? 6 : 8);
                    if (spec.tyres.profile !== 'dual-sport') {
                        const secondEndAngle = angle - 0.22;
                        const secondEnd = [side * width * 0.35, rimRadius * Math.cos(secondEndAngle), rimRadius * Math.sin(secondEndAngle)];
                        addBeam(wheel, start, secondEnd, spokeThickness, rim, `${label}-spoke-branch-${side}-${spoke + 1}`, 8);
                    }
                }

                const rotorRadius = radius * (label === 'front' ? 0.7 : 0.58);
                const rotor = addMesh(wheel, makeDrilledRotorGeometry(rotorRadius, rotorRadius * 0.48), rotorMetal, `${label}-brake-disc-${side}`, [side * width * 0.35, 0, 0]);
                rotor.rotation.y = Math.PI / 2;
                const rotorInner = addMesh(wheel, new THREE.CylinderGeometry(rotorRadius * 0.46, rotorRadius * 0.46, 0.02, 24), hub, `${label}-rotor-carrier-${side}`, [side * width * 0.37, 0, 0]);
                rotorInner.rotation.z = Math.PI / 2;
                for (let bolt = 0; bolt < 10; bolt++) {
                    const angle = bolt / 10 * Math.PI * 2;
                    const boltMesh = addMesh(wheel, new THREE.CylinderGeometry(0.009, 0.009, 0.016, 8), hub, `${label}-rotor-bolt-${side}-${bolt + 1}`,
                        [side * width * 0.4, rotorRadius * 0.5 * Math.cos(angle), rotorRadius * 0.5 * Math.sin(angle)]);
                    boltMesh.rotation.z = Math.PI / 2;
                }
            }

            if (spec.tyres.tread !== 'slick') {
                for (let tread = 0; tread < 28; tread++) {
                    const angle = tread / 28 * Math.PI * 2;
                    const block = addBox(wheel, [width * 0.72, 0.016, 0.042], [0, radius * 0.985 * Math.cos(angle), radius * 0.985 * Math.sin(angle)], sidewall, `${label}-tread-${tread + 1}`, [angle * 0.35, 0, 0]);
                    block.rotation.x = angle;
                }
            } else {
                for (const grooveRadius of [0.92, 0.98]) {
                    const groove = addMesh(wheel, new THREE.TorusGeometry(radius * grooveRadius, 0.0025, 4, 48), sidewall, `${label}-tread-groove-${grooveRadius}`);
                    groove.rotation.y = Math.PI / 2;
                }
            }
        }
    }

    _buildControlsAndLights() {
        const dark = makeMaterial(0x24292b, { metalness: 0.66, roughness: 0.38 });
        const chrome = makeMaterial(0x9ca2a3, { metalness: 0.88, roughness: 0.25 });
        const rubber = makeMaterial(0x141718, { roughness: 0.9 });
        const barSweepZ = this.specs.id === 'adventureTourer' ? 0.1 : 0.04;
        this.handlebars.position.set(0, 0.91, barSweepZ);
        const isAdvBars = true;
        if (isAdvBars) {
            // Wide gold tapered ADV bar: raised centre bend on risers,
            // sweeping back to the grips — like the reference cockpit.
            const goldBar = makeMaterial(0xc9a227, { metalness: 0.85, roughness: 0.28 });
            const barCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.54, -0.015, 0.03),
                new THREE.Vector3(-0.42, -0.01, 0.0),
                new THREE.Vector3(-0.2, 0.035, -0.015),
                new THREE.Vector3(0, 0.055, -0.02),
                new THREE.Vector3(0.2, 0.035, -0.015),
                new THREE.Vector3(0.42, -0.01, 0.0),
                new THREE.Vector3(0.54, -0.015, 0.03)
            ]);
            addMesh(this.handlebars, new THREE.TubeGeometry(barCurve, 40, 0.016, 10, false), goldBar, 'adv-handlebar');
            // Chunky silver risers + clamp caps holding the bar to the
            // triple clamp — sized to read clearly in cockpit and viewer.
            const riserMetal = makeMaterial(0xb9bfc2, { metalness: 0.85, roughness: 0.32 });
            for (const side of [-1, 1]) {
                addBox(this.handlebars, [0.055, 0.13, 0.055], [side * 0.09, -0.03, 0.0], riserMetal, `bar-riser-${side}`);
                addBox(this.handlebars, [0.075, 0.035, 0.07], [side * 0.09, 0.045, -0.01], riserMetal, `bar-clamp-cap-${side}`);
                addMesh(this.handlebars, new THREE.CylinderGeometry(0.016, 0.016, 0.024, 12), chrome, `bar-riser-bolt-${side}`, [side * 0.09, 0.068, -0.01]);
                addMesh(this.handlebars, new THREE.CylinderGeometry(0.013, 0.013, 0.02, 10), dark, `bar-riser-bolt-hole-${side}`, [side * 0.09, 0.068, -0.01]);
            }
            addBox(this.handlebars, [0.24, 0.04, 0.06], [0, -0.085, 0.005], riserMetal, 'bar-riser-base');
            // Switchgear pods with a red kill-switch accent.
            for (const side of [-1, 1]) {
                addBox(this.handlebars, [0.11, 0.055, 0.07], [side * 0.33, 0.0, 0.0], dark, `switch-pod-${side}`);
                if (side > 0) {
                    addBox(this.handlebars, [0.035, 0.02, 0.035], [side * 0.33, 0.035, 0.0], makeMaterial(0xc22e22, { roughness: 0.5 }), 'kill-switch');
                }
            }
        } else {
            addBeam(this.handlebars, [-0.43, 0, 0], [0.43, 0, 0], 0.022, chrome, 'handlebar-crossbar');
        }
        for (const side of [-1, 1]) {
            const gripX = isAdvBars ? 0.42 : 0.34;
            const grip = addMesh(this.handlebars, new THREE.CylinderGeometry(0.034, 0.034, 0.17, 14), rubber, `handlebar-grip-${side}`, [side * gripX, 0, 0]);
            grip.rotation.z = Math.PI / 2;
            addBox(this.handlebars, [0.09, 0.03, 0.075], [side * (isAdvBars ? 0.3 : 0.24), -0.035, -0.035], dark, `brake-clutch-lever-${side}`, [0.08, 0, side * 0.12]);
            // No hand guards — clean wide bar ends.

            if (isAdvBars) {
                // Bar-end mirrors: short stalks out of the bar ends with
                // round mirrors facing the rider.
                addBeam(this.handlebars, [side * 0.5, -0.01, 0.02], [side * 0.56, 0.05, 0.03], 0.011, dark, `mirror-stem-${side}`, 7);
                const endMirror = addMesh(this.handlebars, new THREE.CylinderGeometry(0.055, 0.055, 0.018, 24), dark, `mirror-${side}`, [side * 0.58, 0.06, 0.03]);
                endMirror.rotation.z = Math.PI / 2;
                endMirror.rotation.y = side * 0.35;
                const endGlass = addMesh(this.handlebars, new THREE.CylinderGeometry(0.048, 0.048, 0.006, 24), makeMaterial(0xa7c0c5, { metalness: 0.85, roughness: 0.12 }), `mirror-glass-${side}`, [side * 0.575, 0.06, 0.03]);
                endGlass.rotation.z = Math.PI / 2;
                endGlass.rotation.y = side * 0.35;
            } else {
                const mirrorStem = addBeam(this.handlebars, [side * 0.2, 0.02, 0], [side * 0.29, 0.24, -0.12], 0.009, chrome, `mirror-stem-${side}`, 7);
                mirrorStem.castShadow = false;
                const mirror = addMesh(this.handlebars, new THREE.SphereGeometry(1, 14, 10), dark, `mirror-${side}`, [side * 0.3, 0.25, -0.13]);
                mirror.scale.set(0.095, 0.045, 0.065);
                mirror.rotation.y = side * -0.25;
                const mirrorGlass = addMesh(this.handlebars, new THREE.SphereGeometry(1, 14, 10), makeMaterial(0xa7c0c5, { metalness: 0.72, roughness: 0.18 }), `mirror-glass-${side}`, [side * 0.3, 0.26, -0.18]);
                mirrorGlass.scale.set(0.085, 0.038, 0.012);
                mirrorGlass.rotation.y = side * -0.25;
            }

            if (isAdvBars) {
                // Slim LED stalk indicators flanking the headlight assembly.
                addBeam(this.lights, [side * 0.2, 0.78, -0.95], [side * 0.34, 0.78, -0.95], 0.012, dark, `front-indicator-stalk-${side}`);
                const led = addMesh(this.lights, new THREE.BoxGeometry(0.11, 0.035, 0.045), makeMaterial(0xffa12d, { emissive: 0xe8750a, emissiveIntensity: 0.6 }), `front-indicator-${side}`, [side * 0.38, 0.78, -0.95]);
                led.rotation.y = side * 0.15;
            } else {
                const indicator = addMesh(this.lights, new THREE.SphereGeometry(0.04, 16, 10), makeMaterial(0xffa12d, { emissive: 0xe8750a, emissiveIntensity: 0.5 }), `front-indicator-${side}`, [side * 0.34, 0.82, -0.82]);
                indicator.scale.set(1.3, 0.68, 0.72);
            }
            addMesh(this.lights, new THREE.SphereGeometry(0.043, 14, 9), makeMaterial(0xffa12d, { emissive: 0xe8750a, emissiveIntensity: 0.42 }), `rear-indicator-${side}`, [side * 0.31, this.specs.seatHeight + 0.08, 0.88]).scale.set(1.25, 0.72, 0.8);

            if (isAdvBars) {
                // Angular twin LED headlights with a central brow, like the
                // reference ADV front end.
                const advLens = new THREE.Shape();
                advLens.moveTo(-0.11, -0.05);
                advLens.lineTo(0.02, -0.075);
                advLens.lineTo(0.12, -0.02);
                advLens.lineTo(0.1, 0.055);
                advLens.lineTo(-0.04, 0.075);
                advLens.lineTo(-0.12, 0.02);
                advLens.closePath();
                const advHousing = addMesh(this.lights, new THREE.ShapeGeometry(advLens, 12), dark, `headlight-housing-${side}`, [side * 0.14, 0.8, -1.08]);
                advHousing.material.side = THREE.DoubleSide;
                advHousing.rotation.y = side * 0.18;
                const advLamp = addMesh(
                    this.lights,
                    new THREE.ShapeGeometry(advLens, 12),
                    new THREE.MeshPhysicalMaterial({ color: 0xf4f8ff, emissive: 0xdceaff, emissiveIntensity: 1.4, roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide }),
                    `headlight-${side}`,
                    [side * 0.14, 0.8, -1.088]
                );
                advLamp.rotation.y = side * 0.18;
                advLamp.scale.set(0.88, 0.82, 1);
                addBox(this.lights, [0.07, 0.03, 0.02], [side * 0.14, 0.8, -1.095], makeMaterial(0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.8 }), `headlight-projector-${side}`);
            } else {
                const lensShape = new THREE.Shape();
                lensShape.moveTo(-0.09, -0.018);
                lensShape.quadraticCurveTo(-0.04, -0.045, 0.075, -0.027);
                lensShape.lineTo(0.105, 0);
                lensShape.quadraticCurveTo(0.02, 0.044, -0.075, 0.026);
                lensShape.closePath();
                const housing = addMesh(this.lights, new THREE.ShapeGeometry(lensShape, 16), dark, `headlight-housing-${side}`, [side * 0.105, 0.79, -1.005]);
                housing.material.side = THREE.DoubleSide;
                const lamp = addMesh(
                    this.lights,
                    new THREE.ShapeGeometry(lensShape, 16),
                    new THREE.MeshPhysicalMaterial({ color: 0xffedc6, emissive: 0xffbc53, emissiveIntensity: 1.1, roughness: 0.12, clearcoat: 1, side: THREE.DoubleSide }),
                    `headlight-${side}`,
                    [side * 0.105, 0.79, -1.011]
                );
                lamp.scale.set(0.82, 0.7, 1);
            }
        }
        if (isAdvBars) {
            addBox(this.lights, [0.1, 0.045, 0.03], [0, 0.86, -1.06], dark, 'headlight-center-brow');
        }
        if (true) {
            // Full-width horizontal LED tail strip on the upswept tail tip.
            const tailY = this.specs.id === 'adventureTourer' ? this.specs.seatHeight + 0.175 : this.specs.seatHeight + 0.205;
            const tailZ = this.specs.id === 'adventureTourer' ? 1.05 : 1.03;
            addBox(this.lights, [0.19, 0.035, 0.02], [0, tailY, tailZ], makeMaterial(0xe84b35, { emissive: 0xc22e1a, emissiveIntensity: 1.2 }), 'tail-light', [0.18, 0, 0]);
            for (let slat = 0; slat < 3; slat++) {
                addBox(this.lights, [0.18, 0.008, 0.012], [0, tailY - 0.03 - slat * 0.018, tailZ - 0.01 - slat * 0.004], dark, `tail-slat-${slat + 1}`, [0.18, 0, 0]);
            }
        } else {
            const tailLightShape = new THREE.Shape();
            tailLightShape.moveTo(-0.1, 0.035);
            tailLightShape.quadraticCurveTo(0, 0.065, 0.1, 0.035);
            tailLightShape.lineTo(0.075, -0.035);
            tailLightShape.quadraticCurveTo(0, -0.055, -0.075, -0.035);
            tailLightShape.closePath();
            addMesh(this.lights, new THREE.ShapeGeometry(tailLightShape, 16), makeMaterial(0xe84b35, { emissive: 0xa32619, emissiveIntensity: 0.75, side: THREE.DoubleSide }), 'tail-light', [0, this.specs.seatHeight + 0.08, 0.95]);
        }
        const isAdventure = true;
        const displayCanvas = document.createElement('canvas');
        displayCanvas.width = 512;
        displayCanvas.height = 320;
        const displayContext = displayCanvas.getContext('2d');
        const displayTexture = new THREE.CanvasTexture(displayCanvas);
        displayTexture.colorSpace = THREE.SRGBColorSpace;
        this.dashboard = {
            canvas: displayCanvas,
            context: displayContext,
            texture: displayTexture,
            isAdventure,
            displacement: this.specs.engine.displacement,
            displayedSpeed: null,
            displayedSpeedLimit: null
        };
        this.setDashboardSpeed(0, 0);
        if (true) {
            // Twin upright brackets carry the tablet screen high and well
            // ahead of the bars, just behind the lower windscreen — with a
            // clear gap between dash and handlebars, on every bike.
            const dashY = this.specs.id === 'adventureTourer' ? 1.5 : 1.38;
            const dashZ = this.specs.id === 'adventureTourer' ? -0.965 : -0.88;
            for (const side of [-1, 1]) {
                addBeam(this.chassis, [side * 0.15, 1.0, dashZ - 0.035], [side * 0.19, dashY - 0.04, dashZ - 0.005], 0.018, dark, `dash-bracket-${side}`);
                addBox(this.chassis, [0.035, 0.24, 0.025], [side * 0.205, dashY - 0.04, dashZ - 0.005], dark, `dash-bracket-plate-${side}`, [-0.12, 0, 0]);
            }
            addBeam(this.chassis, [-0.19, dashY - 0.2, dashZ - 0.02], [0.19, dashY - 0.2, dashZ - 0.02], 0.014, dark, 'dash-bracket-crossbar');
            addBox(this.chassis, [0.47, 0.31, 0.035], [0, dashY, dashZ], dark, 'instrument-housing', [-0.12, 0, 0]);
            const display = addMesh(
                this.chassis,
                new THREE.PlaneGeometry(0.43, 0.27),
                new THREE.MeshBasicMaterial({ map: displayTexture, side: THREE.DoubleSide }),
                'instrument-display',
                [0, dashY, dashZ + 0.023]
            );
            display.rotation.x = -0.12;
        }

        this.firstPersonHands = new THREE.Group();
        this.firstPersonHands.name = 'firstPersonHands';
        this.root.add(this.firstPersonHands);
        // Grips sit at handlebars (±0.34, 0.91, barSweepZ) inside the front
        // assembly (y = frontWheelRadius, z = −wheelbase/2); compute the
        // root-space grip position from the specs so every variant lines up.
        const gripY = this.specs.frontWheelRadius + 0.91;
        const gripZ = -this.specs.wheelbase / 2 + (this.specs.id === 'adventureTourer' ? 0.1 : 0.04);
        const gripX = 0.42;
        for (const side of [-1, 1]) {
            const hand = addMesh(this.firstPersonHands, new THREE.SphereGeometry(1, 14, 10), makeMaterial(0x24282a, { roughness: 0.82 }), `first-person-hand-${side}`, [side * gripX, gripY, gripZ]);
            hand.scale.set(0.075, 0.052, 0.09);
            // Forearm from the (hidden) shoulder down to the grip,
            // so the cockpit view shows arms reaching the bars.
            addBeam(this.firstPersonHands, [side * 0.2, 1.08, 0.02], [side * gripX, gripY, gripZ], 0.045, makeMaterial(0x272d30, { roughness: 0.78 }), `first-person-forearm-${side}`);
        }
        // Cockpit dash cowl: a dark panel under the instrument display so
        // the first-person view has a visible cockpit surround. On the ADV
        // it sits forward with the tablet dash, clear of the bars.
        const cowlZ = this.specs.id === 'adventureTourer' ? -1.02 : -0.9;
        const cowlY = this.specs.id === 'adventureTourer' ? 1.28 : 0.98;
        addBox(this.firstPersonHands, [0.44, 0.16, 0.05], [0, cowlY, cowlZ], makeMaterial(0x1c2124, { metalness: 0.4, roughness: 0.55 }), 'cockpit-dash-cowl', [-0.18, 0, 0]);
    }

    _buildRider() {
        const suit = makeMaterial(0x272d30, { roughness: 0.78 });
        const armor = makeMaterial(0x3a4144, { metalness: 0.16, roughness: 0.68 });
        const trim = makeMaterial(this.specs.primaryColor, { metalness: 0.18, roughness: 0.55 });
        const helmetMaterial = makeMaterial(this.specs.primaryColor, { metalness: 0.34, roughness: 0.24 });
        const visorMaterial = new THREE.MeshPhysicalMaterial({ color: 0x668d98, metalness: 0.35, roughness: 0.14, transparent: true, opacity: 0.68, clearcoat: 1 });
        const lean = this.specs.riderLean;

        const torso = addCapsule(this.rider, 0.17, 0.32, [0, 1.03, 0.12], suit, 'rider-torso', [-lean, 0, 0]);
        torso.scale.set(0.93, 1, 0.78);
        addBox(this.rider, [0.27, 0.16, 0.1], [0, 1.03, 0.08], armor, 'rider-chest-armor', [-lean, 0, 0]);
        addBox(this.rider, [0.025, 0.12, 0.07], [0, 1.03, 0.025], trim, 'rider-chest-stripe', [-lean, 0, 0]);
        this.head = new THREE.Group();
        this.head.name = 'riderHead';
        this.head.position.set(0, 1.27, -0.13);
        this.rider.add(this.head);
        const helmet = addMesh(this.head, new THREE.SphereGeometry(0.145, 24, 16), helmetMaterial, 'helmet-shell');
        helmet.scale.set(0.96, 1.1, 1.08);
        addMesh(this.head, new THREE.SphereGeometry(0.1, 18, 12), visorMaterial, 'helmet-visor', [0, -0.005, -0.115]).scale.set(0.9, 0.5, 0.36);
        addBox(this.head, [0.19, 0.025, 0.025], [0, -0.09, -0.11], makeMaterial(0x202526), 'helmet-chin');

        for (const side of [-1, 1]) {
            addCapsule(this.rider, 0.06, 0.2, [side * 0.19, 1.1, 0.04], armor, `rider-shoulder-${side}`, [-lean * 0.6, 0, side * 0.28]);
            addBox(this.rider, [0.075, 0.035, 0.08], [side * 0.2, 1.17, 0.035], trim, `rider-shoulder-mark-${side}`, [0, 0, side * -0.18]);
            addBeam(this.rider, [side * 0.2, 1.08, 0.02], [side * 0.28, 1.02, -0.31], 0.047, suit, `rider-upper-arm-${side}`);
            addMesh(this.rider, new THREE.SphereGeometry(0.052, 10, 8), armor, `rider-elbow-${side}`, [side * 0.28, 1.02, -0.31]);
            addBeam(this.rider, [side * 0.28, 1.02, -0.31], [side * 0.33, 1.19, -0.67], 0.039, suit, `rider-forearm-${side}`);
            addMesh(this.rider, new THREE.SphereGeometry(0.047, 10, 8), makeMaterial(0x171b1c), `rider-glove-${side}`, [side * 0.34, 1.21, -0.69]);

            if (this.specs.id === 'adventureTourer') {
                // Relaxed ADV triangle: knee forward, shin dropping back
                // to the forward peg — comfortable upright posture.
                addBeam(this.rider, [side * 0.12, 0.86, 0.19], [side * 0.24, 0.68, 0.08], 0.072, suit, `rider-thigh-${side}`);
                addMesh(this.rider, new THREE.SphereGeometry(0.09, 12, 9), armor, `rider-knee-pad-${side}`, [side * 0.24, 0.68, 0.08]);
                addBeam(this.rider, [side * 0.24, 0.68, 0.08], [side * 0.22, 0.46, -0.06], 0.052, suit, `rider-lower-leg-${side}`);
                addCapsule(this.rider, 0.055, 0.16, [side * 0.22, 0.4, -0.09], makeMaterial(0x171a1b), `rider-boot-${side}`, [Math.PI / 2, 0, 0]);
            } else {
                addBeam(this.rider, [side * 0.12, 0.86, 0.19], [side * 0.22, 0.64, 0.38], 0.072, suit, `rider-thigh-${side}`);
                addMesh(this.rider, new THREE.SphereGeometry(0.09, 12, 9), armor, `rider-knee-pad-${side}`, [side * 0.22, 0.64, 0.38]);
                addBeam(this.rider, [side * 0.22, 0.64, 0.38], [side * 0.2, 0.43, 0.3], 0.052, suit, `rider-lower-leg-${side}`);
                addCapsule(this.rider, 0.055, 0.16, [side * 0.2, 0.37, 0.19], makeMaterial(0x171a1b), `rider-boot-${side}`, [Math.PI / 2, 0, 0]);
            }
        }
    }

    setSuspension(front = this.configs.frontCompression, rear = this.configs.rearCompression) {
        const frontCompressionLimit = this.specs.frontSuspensionTravel * 0.375;
        const rearCompressionLimit = this.specs.rearSuspensionTravel * 0.375;
        const frontExtensionLimit = this.specs.frontSuspensionTravel * 0.42;
        const rearExtensionLimit = this.specs.rearSuspensionTravel * 0.42;
        this.configs.frontCompression = THREE.MathUtils.clamp(front, -frontExtensionLimit, frontCompressionLimit);
        this.configs.rearCompression = THREE.MathUtils.clamp(rear, -rearExtensionLimit, rearCompressionLimit);
        this.frontAssembly.position.y = this.specs.frontWheelRadius + this.configs.frontCompression;
        this.frontSuspension.position.y = -this.configs.frontCompression;

        const initialY = this.specs.rearWheelRadius - this.swingarm.position.y;
        const initialZ = this.specs.wheelbase / 2 - this.swingarm.position.z;
        const targetY = initialY + this.configs.rearCompression;
        const targetZ = Math.sqrt(Math.max(0, initialY ** 2 + initialZ ** 2 - targetY ** 2));
        this.swingarm.rotation.x = Math.atan2(
            initialY * targetZ - initialZ * targetY,
            initialY * targetY + initialZ * targetZ
        );
        return this;
    }

    setDashboardSpeed(speed, speedLimit = 0) {
        if (!this.dashboard) return this;
        const roundedSpeed = Math.max(0, Math.round(Number(speed) || 0));
        const roundedLimit = Math.max(0, Math.round(Number(speedLimit) || 0));
        if (this.dashboard.displayedSpeed === roundedSpeed && this.dashboard.displayedSpeedLimit === roundedLimit) return this;
        drawInstrumentDisplay(this.dashboard, roundedSpeed, roundedLimit);
        this.dashboard.texture.needsUpdate = true;
        this.dashboard.displayedSpeed = roundedSpeed;
        this.dashboard.displayedSpeedLimit = roundedLimit;
        return this;
    }

    setState(state = {}) {
        Object.assign(this.configs, state);
        return this;
    }

    update(delta = 0, moveX = 0, moveZ = 0, active = true) {
        const input = active ? THREE.MathUtils.clamp(moveX, -1, 1) : 0;
        this.configs.steering = input;
        this.configs.lean = THREE.MathUtils.clamp(-input * 0.28, -this.specs.maxLeanAngle, this.specs.maxLeanAngle);
        this.frontAssembly.rotation.y = input * this.specs.maxSteeringAngle;
        this.root.rotation.z = THREE.MathUtils.damp(this.root.rotation.z, this.configs.lean, 8, Math.max(0, delta));
        this.rider.rotation.z = THREE.MathUtils.damp(this.rider.rotation.z, this.configs.lean * 0.55, 6, Math.max(0, delta));
        const distance = (Number.isFinite(this.configs.speed) ? this.configs.speed : 0) * Math.max(0, delta);
        this.frontWheel.rotation.x -= distance / this.specs.frontWheelRadius;
        this.rearWheel.rotation.x -= distance / this.specs.rearWheelRadius;
        return this;
    }

    getParts() {
        return {
            root: this.root,
            chassis: this.chassis,
            frontAssembly: this.frontAssembly,
            frontWheel: this.frontWheel,
            rearWheel: this.rearWheel,
            frontFork: this.frontFork,
            frontSuspension: this.frontSuspension,
            swingarm: this.swingarm,
            rearSuspension: this.rearSuspension,
            rider: this.rider,
            handlebars: this.handlebars,
            dashboard: this.dashboard
        };
    }

    dispose() {
        this.scene.remove(this.root);
        const geometries = new Set();
        const materials = new Set();
        const textures = new Set();
        this.root.traverse((object) => {
            if (object.geometry) geometries.add(object.geometry);
            if (Array.isArray(object.material)) object.material.forEach((item) => materials.add(item));
            else if (object.material) materials.add(object.material);
        });
        geometries.forEach((geometry) => geometry.dispose());
        materials.forEach((item) => {
            for (const key of ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap']) {
                if (item[key]) textures.add(item[key]);
            }
            item.dispose();
        });
        textures.forEach((texture) => texture.dispose());
    }
}

export class MotorcycleFactory {
    static specs = MOTORCYCLE_SPECS;

    static create(scene, specId = 'streetfighter') {
        return new MotorcycleV2(scene, specId);
    }

    static getSpecs(specId) {
        const normalizedId = SPEC_ALIASES[specId] || specId;
        const spec = MOTORCYCLE_SPECS[normalizedId];
        if (!spec) throw new RangeError(`Unknown motorcycle configuration: ${specId}`);
        return { ...spec, engine: { ...spec.engine }, tyres: { ...spec.tyres } };
    }
}

export { MOTORCYCLE_SPECS, MotorcycleV2 };
export const createMotorcycle = (scene, specId) => MotorcycleFactory.create(scene, specId);
export default MotorcycleFactory;

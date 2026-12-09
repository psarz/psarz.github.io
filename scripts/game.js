import * as THREE from 'three';

const portfolioLines = [
  'BHANU PRATAP SINGH',
  'LEAD PLATFORM ENGINEER',
  'S&P GLOBAL · MAR 2024—NOW',
  '10+ YEARS IN PLATFORM ENGINEERING',
  'CLOUD PLATFORMS · AWS · GCP',
  'KUBERNETES · TERRAFORM · DOCKER',
  'DEVELOPER EXPERIENCE · GOLDEN PATHS',
  'GITHUB ACTIONS · BACKSTAGE · PORT',
  'AI-ASSISTED ENGINEERING',
  'COPILOT · CURSOR · DEVELOPER AGENTS',
  'MCP · CODEQL · DEVSECOPS · DATABRICKS',
  '9 CLOUD, KUBERNETES & AI CERTIFICATIONS',
  'BENGALURU · OPEN TO OPPORTUNITIES',
  'LINKEDIN · GITHUB · BPSB97@GMAIL.COM'
];

const MAX_SPEED_KMH = 500;
const START_SPEED_LIMIT_KMH = 435;
const SPEED_LIMIT_STEP_KMH = 10;
const SPEED_BURST_PER_LEVEL_KMH = 10;
const BASE_ACCELERATION_KMH_PER_SECOND = 100;
const ACCELERATION_STEP_KMH_PER_SECOND = 10;
const MAX_ACCELERATION_LEVEL = 5;
const SCORE_PER_DIFFICULTY_LEVEL = 500;
const CURVE_PRESSURE_PER_LEVEL = .1;
const REPLAY_SLOW_MOTION_RATE = .75;
const BEST_SCORE_STORAGE_KEY = 'bps-race-day-best-score';
const MOTORCYCLE_STYLE_STORAGE_KEY = 'bps-race-day-motorcycle-style';
const PUBLIC_PORTFOLIO_URL = 'https://psarz.github.io/';
const MOTORCYCLE_STYLES = [
  {
    id: 'streetfighter',
    name: 'Streetfighter',
    model: '1390',
    number: '1390',
    primary: 0xff6500,
    fairing: 0xe4e4df,
    accent: 0xc53026,
    helmet: 0xff6900,
    bodywork: 'naked',
    windshield: [1, 1]
  },
  {
    id: 'circuit-racer',
    name: 'Circuit Racer',
    model: 'RR',
    number: 'RR',
    primary: 0xc9362c,
    fairing: 0xe8e8e2,
    accent: 0x182126,
    helmet: 0xc9362c,
    bodywork: 'race',
    windshield: [1.12, 1.08]
  },
  {
    id: 'adventure-tourer',
    name: 'Adventure Tourer',
    model: 'ADV',
    number: 'ADV',
    primary: 0x167d91,
    fairing: 0x26373b,
    accent: 0xe5b34a,
    helmet: 0x167d91,
    bodywork: 'adventure',
    windshield: [1.5, 1.45]
  }
];

function readBestScore() {
  try {
    const storedScore = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    if (storedScore === null) return 0;
    const score = Number(storedScore);
    if (Number.isSafeInteger(score) && score >= 0) return score;
    console.warn('Ignoring an invalid saved personal-best score.');
  } catch (error) {
    console.error('Unable to read the saved personal-best score.', error);
  }
  return 0;
}

function readMotorcycleStyle() {
  try {
    const storedStyle = window.localStorage.getItem(MOTORCYCLE_STYLE_STORAGE_KEY);
    return MOTORCYCLE_STYLES.find((style) => style.id === storedStyle) ?? MOTORCYCLE_STYLES[0];
  } catch (error) {
    console.error('Unable to read the saved motorcycle choice.', error);
    return MOTORCYCLE_STYLES[0];
  }
}

function formatScore(score) {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(score);
}

function scoreShareMessage(score) {
  return `My personal best is ${formatScore(score)} points in Bhanu Pratap Singh’s Race Day Portfolio. Can you beat it?`;
}

function getPortfolioShareUrl() {
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    return url.href;
  }
  return PUBLIC_PORTFOLIO_URL;
}

function drawScoreCardScene(context) {
  const x = 88;
  const y = 610;
  const width = 904;
  const height = 260;
  const radius = 16;

  context.save();
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
  context.clip();

  const sky = context.createLinearGradient(0, y, 0, y + height);
  sky.addColorStop(0, '#9bb1b6');
  sky.addColorStop(.58, '#607579');
  sky.addColorStop(1, '#3f514d');
  context.fillStyle = sky;
  context.fillRect(x, y, width, height);

  const sun = context.createRadialGradient(x + 760, y + 55, 2, x + 760, y + 55, 54);
  sun.addColorStop(0, 'rgba(255, 202, 130, .72)');
  sun.addColorStop(1, 'rgba(255, 202, 130, 0)');
  context.fillStyle = sun;
  context.fillRect(x + 700, y, 120, 115);

  context.fillStyle = '#51615d';
  context.beginPath();
  context.moveTo(x, y + 150);
  context.lineTo(x + 108, y + 68);
  context.lineTo(x + 190, y + 143);
  context.lineTo(x + 310, y + 48);
  context.lineTo(x + 428, y + 145);
  context.lineTo(x + 548, y + 79);
  context.lineTo(x + 688, y + 153);
  context.lineTo(x + 814, y + 66);
  context.lineTo(x + width, y + 145);
  context.lineTo(x + width, y + height);
  context.lineTo(x, y + height);
  context.closePath();
  context.fill();

  context.fillStyle = '#53674f';
  context.beginPath();
  context.moveTo(x, y + 164);
  context.bezierCurveTo(x + 210, y + 128, x + 266, y + 189, x + 430, y + 163);
  context.bezierCurveTo(x + 625, y + 128, x + 751, y + 185, x + width, y + 144);
  context.lineTo(x + width, y + height);
  context.lineTo(x, y + height);
  context.closePath();
  context.fill();

  const road = new Path2D();
  road.moveTo(x + 35, y + 282);
  road.bezierCurveTo(x + 150, y + 188, x + 300, y + 190, x + 408, y + 204);
  road.bezierCurveTo(x + 510, y + 216, x + 581, y + 224, x + 667, y + 174);
  road.bezierCurveTo(x + 740, y + 130, x + 812, y + 130, x + 918, y + 165);
  context.lineCap = 'round';
  context.setLineDash([]);
  context.lineWidth = 146;
  context.strokeStyle = '#ece8dc';
  context.stroke(road);
  context.setLineDash([22, 18]);
  context.lineWidth = 136;
  context.strokeStyle = '#ff6500';
  context.stroke(road);
  context.setLineDash([]);
  context.lineWidth = 120;
  context.strokeStyle = '#292f32';
  context.stroke(road);
  context.setLineDash([18, 22]);
  context.lineWidth = 4;
  context.strokeStyle = 'rgba(245, 245, 242, .56)';
  context.stroke(road);
  context.setLineDash([]);

  context.fillStyle = 'rgba(8, 11, 12, .48)';
  context.beginPath();
  context.ellipse(x + 754, y + 238, 154, 16, 0, 0, Math.PI * 2);
  context.fill();

  const drawWheel = (wheelX, wheelY) => {
    context.fillStyle = '#111416';
    context.beginPath();
    context.arc(wheelX, wheelY, 38, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#596263';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(wheelX, wheelY, 34, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = '#c2c8c6';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(wheelX, wheelY, 27, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = '#899291';
    context.lineWidth = 2;
    for (let spoke = 0; spoke < 10; spoke += 1) {
      const angle = spoke * Math.PI / 5;
      context.beginPath();
      context.moveTo(wheelX, wheelY);
      context.lineTo(wheelX + Math.cos(angle) * 25, wheelY + Math.sin(angle) * 25);
      context.stroke();
    }
    context.strokeStyle = '#a4acab';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(wheelX, wheelY, 18, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = '#d1d5d2';
    context.beginPath();
    context.arc(wheelX, wheelY, 6, 0, Math.PI * 2);
    context.fill();
  };

  const rearWheelX = x + 645;
  const frontWheelX = x + 854;
  const wheelY = y + 208;
  drawWheel(rearWheelX, wheelY);
  drawWheel(frontWheelX, wheelY);

  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = '#252b2d';
  context.lineWidth = 14;
  context.beginPath();
  context.moveTo(rearWheelX, wheelY);
  context.lineTo(x + 754, y + 181);
  context.lineTo(x + 814, y + 151);
  context.lineTo(frontWheelX - 8, wheelY - 4);
  context.stroke();

  context.strokeStyle = '#d15a08';
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(rearWheelX + 4, wheelY - 3);
  context.lineTo(x + 748, y + 174);
  context.lineTo(x + 789, y + 190);
  context.lineTo(x + 814, y + 151);
  context.lineTo(x + 741, y + 151);
  context.lineTo(rearWheelX + 4, wheelY - 3);
  context.moveTo(x + 741, y + 151);
  context.lineTo(x + 748, y + 174);
  context.closePath();
  context.stroke();

  context.fillStyle = '#353c3e';
  context.beginPath();
  context.moveTo(x + 731, y + 165);
  context.lineTo(x + 775, y + 160);
  context.lineTo(x + 795, y + 188);
  context.lineTo(x + 773, y + 198);
  context.lineTo(x + 738, y + 188);
  context.closePath();
  context.fill();
  context.strokeStyle = '#687172';
  context.lineWidth = 3;
  for (let fin = 0; fin < 4; fin += 1) {
    context.beginPath();
    context.moveTo(x + 741, y + 173 + fin * 5);
    context.lineTo(x + 778, y + 169 + fin * 5);
    context.stroke();
  }

  context.strokeStyle = '#9da6a5';
  context.lineWidth = 9;
  context.beginPath();
  context.moveTo(x + 778, y + 182);
  context.lineTo(x + 828, y + 186);
  context.lineTo(x + 842, y + 196);
  context.stroke();
  context.strokeStyle = '#e0e3de';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(x + 786, y + 180);
  context.lineTo(x + 827, y + 183);
  context.stroke();

  context.fillStyle = '#171b1d';
  context.beginPath();
  context.moveTo(x + 682, y + 141);
  context.lineTo(x + 706, y + 132);
  context.lineTo(x + 742, y + 137);
  context.lineTo(x + 756, y + 149);
  context.lineTo(x + 709, y + 154);
  context.closePath();
  context.fill();

  const tank = context.createLinearGradient(x + 742, y + 130, x + 824, y + 175);
  tank.addColorStop(0, '#ff8731');
  tank.addColorStop(.55, '#ff6500');
  tank.addColorStop(1, '#cb4100');
  context.fillStyle = tank;
  context.beginPath();
  context.moveTo(x + 735, y + 146);
  context.lineTo(x + 755, y + 130);
  context.lineTo(x + 797, y + 126);
  context.lineTo(x + 824, y + 144);
  context.lineTo(x + 815, y + 166);
  context.lineTo(x + 784, y + 174);
  context.lineTo(x + 746, y + 164);
  context.closePath();
  context.fill();

  context.fillStyle = '#d94a00';
  context.beginPath();
  context.moveTo(x + 747, y + 159);
  context.lineTo(x + 780, y + 169);
  context.lineTo(x + 773, y + 185);
  context.lineTo(x + 737, y + 177);
  context.closePath();
  context.fill();
  context.strokeStyle = 'rgba(255, 215, 176, .8)';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(x + 757, y + 135);
  context.lineTo(x + 791, y + 132);
  context.lineTo(x + 806, y + 145);
  context.stroke();

  context.fillStyle = '#161a1c';
  context.beginPath();
  context.moveTo(x + 808, y + 142);
  context.lineTo(x + 837, y + 137);
  context.lineTo(x + 860, y + 151);
  context.lineTo(x + 852, y + 178);
  context.lineTo(x + 820, y + 173);
  context.closePath();
  context.fill();
  context.fillStyle = '#eef1eb';
  context.beginPath();
  context.moveTo(x + 845, y + 153);
  context.lineTo(x + 857, y + 156);
  context.lineTo(x + 850, y + 165);
  context.lineTo(x + 841, y + 162);
  context.closePath();
  context.fill();
  context.fillStyle = '#ff6500';
  context.beginPath();
  context.moveTo(x + 831, y + 164);
  context.lineTo(x + 849, y + 169);
  context.lineTo(x + 842, y + 184);
  context.lineTo(x + 821, y + 181);
  context.closePath();
  context.fill();

  context.strokeStyle = '#1b2022';
  context.lineWidth = 13;
  context.beginPath();
  context.moveTo(x + 818, y + 149);
  context.lineTo(frontWheelX - 5, wheelY - 4);
  context.moveTo(x + 828, y + 148);
  context.lineTo(frontWheelX + 3, wheelY - 1);
  context.stroke();
  context.strokeStyle = '#bbc2c0';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(x + 819, y + 151);
  context.lineTo(frontWheelX - 5, wheelY - 4);
  context.moveTo(x + 829, y + 150);
  context.lineTo(frontWheelX + 3, wheelY - 1);
  context.stroke();

  context.strokeStyle = '#171b1d';
  context.lineWidth = 7;
  context.beginPath();
  context.moveTo(x + 814, y + 142);
  context.lineTo(x + 829, y + 126);
  context.lineTo(x + 852, y + 129);
  context.moveTo(x + 831, y + 132);
  context.lineTo(x + 824, y + 122);
  context.stroke();
  context.fillStyle = 'rgba(31, 39, 42, .88)';
  context.beginPath();
  context.moveTo(x + 829, y + 136);
  context.lineTo(x + 835, y + 112);
  context.lineTo(x + 850, y + 119);
  context.lineTo(x + 853, y + 140);
  context.closePath();
  context.fill();

  context.restore();
}

function createScoreShareImage(score) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable for creating the score card.');

  const background = context.createLinearGradient(0, 0, 1080, 1080);
  background.addColorStop(0, '#292d30');
  background.addColorStop(1, '#111416');
  context.fillStyle = background;
  context.fillRect(0, 0, 1080, 1080);
  context.fillStyle = '#ff6500';
  context.fillRect(0, 0, 1080, 16);

  context.fillStyle = '#ff6500';
  context.font = '800 38px Arial, sans-serif';
  context.textAlign = 'left';
  context.fillText('PERSONAL BEST', 88, 270);
  const formattedScore = formatScore(score);
  let scoreFontSize = 210;
  context.font = `900 ${scoreFontSize}px Impact, "Arial Narrow", sans-serif`;
  while (context.measureText(formattedScore).width > 900 && scoreFontSize > 96) {
    scoreFontSize -= 10;
    context.font = `900 ${scoreFontSize}px Impact, "Arial Narrow", sans-serif`;
  }
  context.fillStyle = '#f5f5f2';
  context.fillText(formattedScore, 88, 490);
  context.fillStyle = '#ff6500';
  context.font = '800 31px Arial, sans-serif';
  context.fillText('POINTS  ·  CAN YOU BEAT IT?', 92, 552);

  drawScoreCardScene(context);

  context.fillStyle = '#c1c4c5';
  context.font = '600 26px Arial, sans-serif';
  context.fillText('RIDE THE PORTFOLIO. MEET THE ENGINEER.', 88, 912);
  context.fillStyle = '#f5f5f2';
  context.font = '700 30px Arial, sans-serif';
  context.fillText('psarz.github.io', 88, 974);

  const encodedImage = canvas.toDataURL('image/png').split(',')[1];
  if (!encodedImage) throw new Error('Unable to encode the score card image.');
  const binaryImage = window.atob(encodedImage);
  const imageBytes = new Uint8Array(binaryImage.length);
  for (let index = 0; index < binaryImage.length; index += 1) {
    imageBytes[index] = binaryImage.charCodeAt(index);
  }
  return new File([imageBytes], 'bhanu-pratap-singh-best-score.png', { type: 'image/png' });
}

function downloadScoreShareImage(image) {
  const imageUrl = URL.createObjectURL(image);
  const downloadLink = document.createElement('a');
  downloadLink.href = imageUrl;
  downloadLink.download = image.name;
  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000);
}

function canShareScoreCard(image) {
  if (typeof navigator.share !== 'function') return false;
  if (typeof navigator.canShare !== 'function') return true;
  try {
    return navigator.canShare({ files: [image] });
  } catch (error) {
    console.error('Unable to check score-card sharing support.', error);
    return false;
  }
}

const colors = {
  terrain: 0x64734e,
  runOff: 0x754942,
  road: 0x454746,
  orange: 0xff6500,
  skin: 0xc99468
};

const makeMaterial = (color, options = {}) => new THREE.MeshStandardMaterial({
  color,
  roughness: .88,
  ...options
});

const makePaint = (color, options = {}) => new THREE.MeshPhysicalMaterial({
  color,
  roughness: .38,
  ...options
});

function box(parent, size, position, material, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? false;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, height, position, material, segments = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function beam(parent, start, end, radius, material, segments = 7) {
  const from = new THREE.Vector3(...start);
  const to = new THREE.Vector3(...end);
  const direction = to.clone().sub(from);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, direction.length(), segments),
    material
  );
  mesh.position.copy(from.add(to).multiplyScalar(.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function trackCenterX(z) {
  return 9 * Math.sin(z / 48) + 2 * Math.sin(z / 20);
}

function trackSlope(z) {
  const step = .1;
  return (trackCenterX(z + step) - trackCenterX(z - step)) / (step * 2);
}

function trackOffsetPosition(z, offset) {
  const slope = trackSlope(z);
  const normalLength = Math.sqrt(1 + slope * slope);
  return {
    x: trackCenterX(z) + offset / normalLength,
    z: z - offset * slope / normalLength
  };
}

function trackHeading(z) {
  return Math.atan(trackSlope(z));
}

function createTrackRibbon(
  scene,
  startZ,
  endZ,
  width,
  offset,
  material,
  y,
  segments = Math.max(120, Math.ceil(Math.abs(endZ - startZ) / 5))
) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let index = 0; index <= segments; index++) {
    const progress = index / segments;
    const z = THREE.MathUtils.lerp(startZ, endZ, progress);
    const left = trackOffsetPosition(z, offset - width / 2);
    const right = trackOffsetPosition(z, offset + width / 2);
    positions.push(left.x, y, left.z, right.x, y, right.z);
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
  return mesh;
}

function createAdvertisementBoard(scene) {
  const group = new THREE.Group();
  const frameMaterial = makeMaterial(0x1d2123, { metalness: .35, roughness: .55 });
  const boardMaterial = makeMaterial(0x111416, { metalness: .1, roughness: .72 });
  box(group, [.48, 6.4, .56], [-13.4, 3.2, 0], frameMaterial);
  box(group, [.48, 6.4, .56], [13.4, 3.2, 0], frameMaterial);
  box(group, [28, .42, .62], [0, 6.35, 0], frameMaterial);
  box(group, [27.2, 2.75, .42], [0, 5.12, 0], boardMaterial);
  box(group, [27.2, .12, .46], [0, 6.43, 0], makeMaterial(colors.orange));
  box(group, [27.2, .08, .46], [0, 3.83, 0], makeMaterial(0xeeeeea));

  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(26.9, 2.45),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
  );
  face.position.set(0, 5.12, .22);
  group.add(face);
  scene.add(group);
  return { group, canvas, context, texture, number: 0 };
}

function setAdvertisementLine(board, line, number) {
  const { canvas, context, texture } = board;
  context.fillStyle = '#111416';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#ff6500';
  context.fillRect(0, 0, canvas.width, 16);
  context.fillStyle = '#eeefed';
  context.font = '800 30px Arial, sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillText(`BPS   /   PLATFORM ENGINEERING     •     BOARD ${String(number).padStart(2, '0')}`, 64, 53);
  context.fillStyle = '#ffffff';
  context.font = '900 84px Impact, "Arial Narrow", sans-serif';
  context.textAlign = 'center';
  context.fillText(line, canvas.width / 2, 157, canvas.width - 128);
  texture.needsUpdate = true;
  board.number = number;
}

function setDashboardSpeed(dashboard, speed, speedLimit = MAX_SPEED_KMH) {
  if (dashboard.displayedSpeed === speed && dashboard.displayedSpeedLimit === speedLimit) return;
  const { context, texture, canvas } = dashboard;
  context.fillStyle = '#101416';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#ff6500';
  context.fillRect(0, 0, canvas.width, 8);
  context.fillStyle = '#d7dcda';
  context.font = '700 22px Arial, sans-serif';
  context.fillText('BPS  /  SPEED', 15, 36);
  context.textAlign = 'right';
  context.font = '700 16px Arial, sans-serif';
  context.fillText(`MAX ${speedLimit}`, 240, 36);
  context.textAlign = 'left';
  context.fillStyle = '#ff6500';
  context.font = '900 62px Arial, sans-serif';
  context.fillText(String(speed).padStart(3, '0'), 15, 105);
  context.fillStyle = '#eef1ef';
  context.font = '700 20px Arial, sans-serif';
  context.fillText('KM/H', 148, 101);
  texture.needsUpdate = true;
  dashboard.displayedSpeed = speed;
  dashboard.displayedSpeedLimit = speedLimit;
}

function createInlineFourEngineSound() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;

  const context = new AudioContextConstructor();
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  filter.Q.value = .7;

  const output = context.createGain();
  output.gain.value = 0;
  filter.connect(output);
  output.connect(context.destination);

  const oscillators = [
    { type: 'sawtooth', ratio: 1, gain: .28 },
    { type: 'square', ratio: 2, gain: .055 },
    { type: 'triangle', ratio: .5, gain: .16 }
  ].map(({ type, ratio, gain }) => {
    const oscillator = context.createOscillator();
    const level = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 45 * ratio;
    level.gain.value = gain;
    oscillator.connect(level);
    level.connect(filter);
    oscillator.start();
    return { oscillator, ratio };
  });

  return { context, filter, output, oscillators };
}

function createAvatar(scene) {
  const rider = new THREE.Group();
  const bike = new THREE.Group();
  bike.position.set(0, .53, .48);
  rider.add(bike);

  const tireMaterial = makeMaterial(0x111314, { roughness: 1 });
  const rimMaterial = makeMaterial(0x555b5d, { metalness: .78, roughness: .28 });
  const frameMaterial = makePaint(colors.orange, { metalness: .12, roughness: .38, clearcoat: .48 });
  const fairingWhite = makePaint(0xe4e4df, { metalness: .12, roughness: .32, clearcoat: .62 });
  const fairingRed = makePaint(0xc53026, { metalness: .08, roughness: .35, clearcoat: .5 });
  const darkMetal = makeMaterial(0x303638, { metalness: .55, roughness: .42 });
  const jacket = makeMaterial(0x202528, { roughness: .72 });
  const suitOrange = makeMaterial(0xff5d19, { roughness: .52 });
  const suitWhite = makeMaterial(0xb9bdbb, { roughness: .7 });
  const pants = makeMaterial(0x24282b, { roughness: .78 });
  const gloves = makeMaterial(0x293438);
  const helmet = makePaint(0xff6900, { roughness: .3, clearcoat: .8 });
  const visor = makePaint(0x6f9eaa, {
    metalness: .14,
    roughness: .16,
    transparent: true,
    opacity: .42,
    side: THREE.DoubleSide
  });

  function makeWheel(z, rear = false) {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(rear ? .48 : .49, .105, 16, 48), tireMaterial);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(.31, .027, 12, 40), rimMaterial);
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.105, .105, .24, 10), rimMaterial);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);

    [-1, 1].forEach((side) => {
      for (let spoke = 0; spoke < 10; spoke++) {
        const angle = (spoke / 10) * Math.PI * 2;
        const start = new THREE.Vector3(side * .055, .09 * Math.cos(angle), .09 * Math.sin(angle));
        const end = new THREE.Vector3(side * .055, .29 * Math.cos(angle + .12), .29 * Math.sin(angle + .12));
        const direction = end.clone().sub(start);
        const spokeMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(.012, .012, direction.length(), 5),
          rimMaterial
        );
        spokeMesh.position.copy(start.add(end).multiplyScalar(.5));
        spokeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
        wheel.add(spokeMesh);
      }
    });
    [-1, 1].forEach((side) => {
      const rotor = new THREE.Mesh(
        new THREE.CylinderGeometry(rear ? .25 : .29, rear ? .25 : .29, .035, 24),
        makeMaterial(0x85898a, { metalness: .82, roughness: .34 })
      );
      rotor.rotation.z = Math.PI / 2;
      rotor.position.x = side * .095;
      wheel.add(rotor);
      const rotorHub = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .045, 12), darkMetal);
      rotorHub.rotation.z = Math.PI / 2;
      rotorHub.position.x = side * .12;
      wheel.add(rotorHub);
    });
    bike.add(wheel);
    return wheel;
  }

  const rearWheel = makeWheel(0, true);
  const frontWheel = makeWheel(-1.55);

  const rearAxle = [0, 0, 0];
  const crank = [0, .34, -.66];
  const seatPost = [0, .89, -.38];
  const steeringHead = [0, .91, -1.24];
  beam(bike, rearAxle, crank, .065, frameMaterial);
  beam(bike, crank, seatPost, .065, frameMaterial);
  beam(bike, seatPost, rearAxle, .065, frameMaterial);
  beam(bike, crank, steeringHead, .07, frameMaterial);
  beam(bike, steeringHead, rearAxle, .055, darkMetal);
  beam(bike, steeringHead, [0, 0, -1.55], .045, darkMetal);
  [-.22, .22].forEach((x) => beam(bike, [x, .04, -1.55], [x, .91, -1.24], .055, darkMetal));
  [-1, 1].forEach((side) => {
    beam(bike, [side * .16, .08, .02], [side * .19, .32, -.66], .055, darkMetal);
    beam(bike, [side * .31, .23, .02], [side * .31, .34, -.66], .018, rimMaterial);
    beam(bike, [side * .31, .06, .02], [side * .31, .19, -.66], .018, rimMaterial);
  });
  const frontFender = new THREE.Mesh(new THREE.TorusGeometry(.51, .065, 10, 32, Math.PI), frameMaterial);
  frontFender.rotation.y = Math.PI / 2;
  frontFender.position.set(0, .02, -1.55);
  bike.add(frontFender);

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(.32, .23, 1.05, 8), frameMaterial);
  tank.rotation.x = Math.PI / 2;
  tank.position.set(0, .87, -.77);
  tank.castShadow = true;
  bike.add(tank);
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(.29, .065, .76, 8, 1, true), fairingWhite);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, .82, -1.43);
  nose.castShadow = true;
  bike.add(nose);
  const noseTip = new THREE.Mesh(new THREE.ConeGeometry(.2, .5, 8), frameMaterial);
  noseTip.rotation.x = -Math.PI / 2;
  noseTip.position.set(0, .78, -1.72);
  bike.add(noseTip);
  const windshieldShape = new THREE.Shape();
  windshieldShape.moveTo(-.26, 0);
  windshieldShape.lineTo(-.23, .25);
  windshieldShape.lineTo(-.15, .5);
  windshieldShape.lineTo(0, .64);
  windshieldShape.lineTo(.15, .5);
  windshieldShape.lineTo(.23, .25);
  windshieldShape.lineTo(.26, 0);
  windshieldShape.closePath();
  const windshield = new THREE.Mesh(
    new THREE.ShapeGeometry(windshieldShape),
    new THREE.MeshPhysicalMaterial({
      color: 0x9fc8d0,
      metalness: .12,
      roughness: .09,
      transparent: true,
      opacity: .5,
      clearcoat: 1,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  windshield.name = 'bikeWindshield';
  windshield.position.set(0, 1.02, -1.47);
  windshield.rotation.x = -.28;
  windshield.renderOrder = 2;
  bike.add(windshield);
  const windshieldEdge = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(windshieldShape.getPoints(8)),
    new THREE.LineBasicMaterial({ color: 0xc6edf1, transparent: true, opacity: .88 })
  );
  windshieldEdge.name = 'bikeWindshieldEdge';
  windshieldEdge.position.copy(windshield.position);
  windshieldEdge.rotation.copy(windshield.rotation);
  windshieldEdge.renderOrder = 3;
  bike.add(windshieldEdge);
  [-1, 1].forEach((side) => {
    beam(bike, [side * .23, 1.08, -1.3], [side * .14, 1.49, -1.48], .018, darkMetal);
  });

  [-1, 1].forEach((side) => {
    const sideFairing = new THREE.Mesh(new THREE.CylinderGeometry(.28, .13, .94, 6, 1, true), frameMaterial);
    sideFairing.rotation.x = Math.PI / 2;
    sideFairing.scale.set(.58, 1, 1);
    sideFairing.position.set(side * .3, .67, -1.02);
    sideFairing.castShadow = true;
    bike.add(sideFairing);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(.035, .12, .42), fairingRed);
    accent.position.set(side * .415, .55, -1.11);
    bike.add(accent);
    const whitePanel = new THREE.Mesh(new THREE.BoxGeometry(.035, .14, .38), fairingWhite);
    whitePanel.position.set(side * .42, .84, -1.19);
    bike.add(whitePanel);
    const engineCover = new THREE.Mesh(
      new THREE.CylinderGeometry(.22, .22, .055, 12),
      makeMaterial(0x42484a, { metalness: .48, roughness: .52 })
    );
    engineCover.rotation.z = Math.PI / 2;
    engineCover.position.set(side * .28, .4, -.64);
    bike.add(engineCover);
  });
  const tankStripe = new THREE.Mesh(new THREE.BoxGeometry(.15, .025, .64), darkMetal);
  tankStripe.position.set(0, 1.13, -.77);
  bike.add(tankStripe);
  const engine = new THREE.Mesh(
    new THREE.BoxGeometry(.46, .42, .48),
    makeMaterial(0x737a7b, { metalness: .58, roughness: .4 })
  );
  engine.position.set(0, .37, -.61);
  engine.castShadow = true;
  bike.add(engine);
  [-1, 1].forEach((side) => {
    for (let fin = 0; fin < 4; fin++) {
      const coolingFin = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, .34), darkMetal);
      coolingFin.position.set(side * .24, .26 + fin * .075, -.64);
      bike.add(coolingFin);
    }
  });
  const seat = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), makeMaterial(0x202426, { roughness: .88 }));
  seat.scale.set(.25, .085, .4);
  seat.position.set(0, .97, -.1);
  seat.castShadow = true;
  bike.add(seat);
  const tailCowl = new THREE.Mesh(new THREE.ConeGeometry(.13, .38, 16), frameMaterial);
  tailCowl.rotation.x = Math.PI / 2;
  tailCowl.position.set(0, .98, .12);
  bike.add(tailCowl);
  const tailStripe = new THREE.Mesh(new THREE.BoxGeometry(.085, .018, .22), fairingWhite);
  tailStripe.position.set(0, 1.13, .27);
  bike.add(tailStripe);
  beam(bike, [-.48, 1.03, -1.25], [.48, 1.03, -1.25], .035, darkMetal);
  [-1, 1].forEach((side) => beam(bike, [side * .26, .91, -1.24], [side * .42, 1.03, -1.25], .035, darkMetal));
  [-.4, .4].forEach((x) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .17, 10), gloves);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(x, 1.03, -1.25);
    bike.add(grip);
  });
  const firstPersonHands = new THREE.Group();
  firstPersonHands.name = 'firstPersonHands';
  bike.add(firstPersonHands);
  [-1, 1].forEach((side) => {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), gloves);
    hand.scale.set(.1, .075, .12);
    hand.position.set(side * .4, 1.03, -1.24);
    firstPersonHands.add(hand);
  });
  const dashboardHousing = new THREE.Mesh(new THREE.BoxGeometry(.38, .22, .1), darkMetal);
  dashboardHousing.position.set(0, 1.18, -1.27);
  dashboardHousing.rotation.x = -.24;
  bike.add(dashboardHousing);
  const dashboardCanvas = document.createElement('canvas');
  dashboardCanvas.width = 256;
  dashboardCanvas.height = 128;
  const dashboardContext = dashboardCanvas.getContext('2d');
  const dashboardTexture = new THREE.CanvasTexture(dashboardCanvas);
  dashboardTexture.colorSpace = THREE.SRGBColorSpace;
  const dashboard = {
    canvas: dashboardCanvas,
    context: dashboardContext,
    texture: dashboardTexture,
    displayedSpeed: null,
    displayedSpeedLimit: null
  };
  setDashboardSpeed(dashboard, 0, START_SPEED_LIMIT_KMH);
  const dashboardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(.31, .155),
    new THREE.MeshBasicMaterial({ map: dashboardTexture })
  );
  dashboardFace.position.set(0, 1.185, -1.214);
  dashboardFace.rotation.x = -.24;
  bike.add(dashboardFace);
  const headlightHousing = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .09), darkMetal);
  headlightHousing.position.set(0, .84, -1.89);
  bike.add(headlightHousing);
  [-1, 1].forEach((side) => {
    const headlight = new THREE.Mesh(
      new THREE.BoxGeometry(.12, .055, .025),
      makeMaterial(0xffe6a3, { emissive: 0xffc24d, emissiveIntensity: .8 })
    );
    headlight.position.set(side * .105, .84, -1.955);
    bike.add(headlight);
  });
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(.2, .12, .09),
    makeMaterial(0xef6147, { emissive: 0x8e291b, emissiveIntensity: .7 })
  );
  tailLight.position.set(0, .99, .31);
  bike.add(tailLight);
  beam(bike, [.29, .3, -.35], [.29, .3, .27], .085, darkMetal, 8);
  const exhaust = new THREE.Mesh(
    new THREE.CylinderGeometry(.1, .14, .68, 9),
    makeMaterial(0x62696a, { metalness: .78, roughness: .3 })
  );
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(.4, .35, .02);
  bike.add(exhaust);
  const exhaustTip = new THREE.Mesh(
    new THREE.CylinderGeometry(.13, .1, .12, 9),
    makeMaterial(0x1d2123, { metalness: .55, roughness: .45 })
  );
  exhaustTip.rotation.x = Math.PI / 2;
  exhaustTip.position.set(.4, .35, .38);
  bike.add(exhaustTip);
  const numberPlateCanvas = document.createElement('canvas');
  numberPlateCanvas.width = 256;
  numberPlateCanvas.height = 128;
  const plateContext = numberPlateCanvas.getContext('2d');
  plateContext.fillStyle = '#171a1c';
  plateContext.fillRect(0, 0, 256, 128);
  plateContext.fillStyle = '#ff6900';
  plateContext.fillRect(0, 0, 256, 12);
  plateContext.fillStyle = '#ffffff';
  plateContext.font = '900 76px system-ui, sans-serif';
  plateContext.textAlign = 'center';
  plateContext.textBaseline = 'middle';
  plateContext.fillText('1390', 128, 74);
  const numberPlateTexture = new THREE.CanvasTexture(numberPlateCanvas);
  numberPlateTexture.colorSpace = THREE.SRGBColorSpace;
  const plateMaterial = new THREE.MeshBasicMaterial({ map: numberPlateTexture, side: THREE.DoubleSide });
  [-1, 1].forEach((side) => {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.5, .25), plateMaterial);
    plate.position.set(side * .43, .66, -.9);
    plate.rotation.y = side * Math.PI / 2;
    bike.add(plate);
  });

  const trackFairings = new THREE.Group();
  trackFairings.name = 'trackFairings';
  const trackPanelShape = new THREE.Shape();
  trackPanelShape.moveTo(-.48, -.12);
  trackPanelShape.lineTo(-.32, .16);
  trackPanelShape.lineTo(.18, .22);
  trackPanelShape.lineTo(.5, .02);
  trackPanelShape.lineTo(.18, -.21);
  trackPanelShape.lineTo(-.2, -.25);
  trackPanelShape.closePath();
  [-1, 1].forEach((side) => {
    const panel = new THREE.Mesh(
      new THREE.ShapeGeometry(trackPanelShape),
      fairingWhite
    );
    panel.position.set(side * .39, .66, -1.02);
    panel.rotation.y = side * Math.PI / 2;
    panel.castShadow = true;
    trackFairings.add(panel);
    const winglet = new THREE.Mesh(
      new THREE.BoxGeometry(.2, .055, .3),
      fairingRed
    );
    winglet.position.set(side * .47, .62, -1.34);
    winglet.rotation.y = side * .14;
    trackFairings.add(winglet);
  });
  trackFairings.visible = false;
  bike.add(trackFairings);

  const adventureAccessories = new THREE.Group();
  adventureAccessories.name = 'adventureAccessories';
  [-1, 1].forEach((side) => {
    const pannier = box(
      adventureAccessories,
      [.22, .3, .42],
      [side * .52, .75, .12],
      fairingWhite
    );
    pannier.name = 'touringPannier';
    const pannierStripe = box(
      adventureAccessories,
      [.015, .045, .3],
      [side * .635, .77, .12],
      fairingRed
    );
    pannierStripe.name = 'touringPannierStripe';
    const handGuard = box(
      adventureAccessories,
      [.26, .035, .12],
      [side * .49, 1.08, -1.25],
      fairingRed
    );
    handGuard.rotation.z = side * -.08;
  });
  adventureAccessories.visible = false;
  bike.add(adventureAccessories);

  const riderBody = new THREE.Group();
  riderBody.position.set(0, .98, -.38);
  riderBody.rotation.x = -.42;
  bike.add(riderBody);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.235, .4, 8, 18), suitWhite);
  torso.position.set(0, .3, -.08);
  torso.castShadow = true;
  riderBody.add(torso);
  const backPanel = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), suitOrange);
  backPanel.scale.set(.09, .2, .025);
  backPanel.position.set(0, .2, .16);
  riderBody.add(backPanel);
  const riderHead = new THREE.Group();
  riderBody.add(riderHead);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.085, .1, .16, 12), makeMaterial(colors.skin));
  neck.position.set(0, .62, -.2);
  riderHead.add(neck);
  const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(.22, 28, 18), helmet);
  helmetShell.position.set(0, .78, -.37);
  helmetShell.scale.set(.98, 1.08, 1.08);
  helmetShell.castShadow = true;
  riderHead.add(helmetShell);
  const helmetBase = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), darkMetal);
  helmetBase.scale.set(.2, .055, .21);
  helmetBase.position.set(0, .61, -.37);
  riderHead.add(helmetBase);
  const helmetVisor = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), visor);
  helmetVisor.scale.set(.17, .075, .03);
  helmetVisor.position.set(0, .76, -.63);
  riderHead.add(helmetVisor);
  const helmetStripe = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), suitWhite);
  helmetStripe.scale.set(.03, .12, .008);
  helmetStripe.position.set(0, .83, -.13);
  riderHead.add(helmetStripe);
  [-1, 1].forEach((side) => {
    const helmetGraphic = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), fairingRed);
    helmetGraphic.scale.set(.012, .04, .08);
    helmetGraphic.position.set(side * .205, .77, -.38);
    riderHead.add(helmetGraphic);
  });

  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Mesh(new THREE.CapsuleGeometry(.065, .08, 5, 12), fairingRed);
    shoulder.scale.set(1.25, 1, 1.05);
    shoulder.rotation.z = side * -.3;
    shoulder.position.set(side * .23, .39, -.1);
    riderBody.add(shoulder);
    beam(riderBody, [side * .23, .39, -.1], [side * .35, .34, -.49], .095, jacket);
    const elbowPad = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), suitOrange);
    elbowPad.scale.set(.105, .09, .13);
    elbowPad.position.set(side * .35, .34, -.49);
    riderBody.add(elbowPad);
    beam(riderBody, [side * .35, .34, -.49], [side * .4, .56, -.7], .075, suitWhite);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), gloves);
    glove.scale.set(.09, .075, .12);
    glove.position.set(side * .4, .56, -.74);
    riderBody.add(glove);
    beam(riderBody, [side * .19, .12, .02], [side * .31, -.05, -.34], .14, pants);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), suitOrange);
    knee.scale.set(.14, .13, .12);
    knee.position.set(side * .31, -.05, -.34);
    riderBody.add(knee);
    beam(riderBody, [side * .31, -.05, -.34], [side * .36, -.34, -.19], .09, pants);
    const boot = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), darkMetal);
    boot.scale.set(.12, .11, .23);
    boot.position.set(side * .36, -.36, -.21);
    riderBody.add(boot);
  });

  rider.position.set(0, 0, 12);
  scene.add(rider);
  riderHead.visible = false;
  riderBody.visible = false;
  return {
    group: rider,
    bike,
    body: riderBody,
    head: riderHead,
    dashboard,
    wheels: [rearWheel, frontWheel],
    paintMaterials: { primary: frameMaterial, fairing: fairingWhite, accent: fairingRed, helmet },
    styleParts: { trackFairings, adventureAccessories, windshield },
    numberPlate: { context: plateContext, texture: numberPlateTexture }
  };
}

function createWorld(scene) {
  const trackEnd = -100000;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 200032),
    makeMaterial(colors.terrain, { flatShading: true })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -.15, -99984);
  ground.receiveShadow = true;
  scene.add(ground);

  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 256;
  asphaltCanvas.height = 256;
  const asphaltContext = asphaltCanvas.getContext('2d');
  const asphaltPixels = asphaltContext.createImageData(256, 256);
  let noise = 18731;
  for (let pixel = 0; pixel < asphaltPixels.data.length; pixel += 4) {
    noise = (noise * 16807) % 2147483647;
    const grain = 55 + noise % 20;
    asphaltPixels.data[pixel] = grain;
    asphaltPixels.data[pixel + 1] = grain;
    asphaltPixels.data[pixel + 2] = grain;
    asphaltPixels.data[pixel + 3] = 255;
  }
  asphaltContext.putImageData(asphaltPixels, 0, 0);
  const asphaltTexture = new THREE.CanvasTexture(asphaltCanvas);
  asphaltTexture.colorSpace = THREE.SRGBColorSpace;
  asphaltTexture.wrapS = THREE.RepeatWrapping;
  asphaltTexture.wrapT = THREE.RepeatWrapping;
  asphaltTexture.repeat.set(4, 25004);
  const asphalt = new THREE.MeshStandardMaterial({ map: asphaltTexture, roughness: .96 });
  const whiteLine = makeMaterial(0xf4f3ef, { roughness: .72 });
  const turquoiseRunOff = makeMaterial(0x35b9aa, { roughness: 1 });
  const curbCanvas = document.createElement('canvas');
  curbCanvas.width = 32;
  curbCanvas.height = 64;
  const curbContext = curbCanvas.getContext('2d');
  for (let stripe = 0; stripe < 8; stripe++) {
    curbContext.fillStyle = stripe % 2 ? '#f4f3ef' : '#df5149';
    curbContext.fillRect(0, stripe * 8, 32, 8);
  }
  const curbTexture = new THREE.CanvasTexture(curbCanvas);
  curbTexture.colorSpace = THREE.SRGBColorSpace;
  curbTexture.wrapS = THREE.RepeatWrapping;
  curbTexture.wrapT = THREE.RepeatWrapping;
  curbTexture.repeat.set(1, (16 - trackEnd) / 22.4);
  const curbMaterial = new THREE.MeshStandardMaterial({
    map: curbTexture,
    roughness: .85,
    side: THREE.DoubleSide
  });

  createTrackRibbon(scene, 16, trackEnd, 22, 0, asphalt, -.065);
  createTrackRibbon(scene, 16, trackEnd, 2.8, -13.1, makeMaterial(colors.runOff, { roughness: 1 }), -.06);
  createTrackRibbon(scene, 16, trackEnd, 3.8, -16.4, turquoiseRunOff, -.055);
  createTrackRibbon(scene, 16, trackEnd, .12, -10.8, whiteLine, -.025);
  createTrackRibbon(scene, 16, trackEnd, .12, 10.8, whiteLine, -.025);
  [-11, 11].forEach((offset) => {
    createTrackRibbon(scene, 16, trackEnd, .9, offset, curbMaterial, -.006);
  });

  const garage = new THREE.Group();
  const garagePosition = trackOffsetPosition(-120, -45);
  garage.position.set(garagePosition.x, 0, garagePosition.z);
  garage.rotation.y = trackHeading(-120);
  const concrete = makeMaterial(0xb7b5ad, { flatShading: true });
  const darkGlass = makeMaterial(0x53616a, { metalness: .14, roughness: .3 });
  const garageDoor = makeMaterial(0x34383a, { roughness: .78 });
  box(garage, [14, 7, 42], [0, 3.5, 0], concrete);
  box(garage, [14.8, .42, 43], [0, 7.2, 0], makeMaterial(0x35383a));
  box(garage, [14.25, .2, 42.4], [0, 6.65, 0], makeMaterial(0xa33f36));
  for (let bay = 0; bay < 5; bay++) {
    const z = -16 + bay * 7.5;
    box(garage, [.16, 3.2, 5.9], [7.1, 1.8, z], garageDoor);
    box(garage, [.18, .16, 6], [7.2, 3.48, z], makeMaterial(0xa33f36));
    box(garage, [.12, 1.3, 5.9], [7.18, 5.1, z], darkGlass);
  }
  scene.add(garage);

  const ridgePeriod = 180;
  const ridgeOffsets = [-90, -65, 65, 90];
  const ridgeColumns = ridgeOffsets.length;
  const ridgeRows = Math.ceil((16 - trackEnd) / ridgePeriod);
  const ridges = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38352e,
      emissiveIntensity: .7,
      flatShading: true,
      roughness: 1,
      vertexColors: false
    }),
    ridgeRows * ridgeColumns
  );
  const ridgePalette = [0xb0a99a, 0xc0b8a8, 0x9a9587].map((color) => new THREE.Color(color));
  const instance = new THREE.Object3D();
  for (let row = 0; row < ridgeRows; row++) {
    const z = -120 - row * ridgePeriod;
    for (let column = 0; column < ridgeColumns; column++) {
      const index = row * ridgeColumns + column;
      const position = trackOffsetPosition(z, ridgeOffsets[column]);
      instance.position.set(position.x, 7 + (column % 3) * 2, position.z);
      instance.rotation.set(0, trackHeading(z), 0);
      instance.scale.set(24 + (column % 3) * 6, 13 + (column % 4) * 3, 12);
      instance.updateMatrix();
      ridges.setMatrixAt(index, instance.matrix);
      ridges.setColorAt(index, ridgePalette[(row + column) % ridgePalette.length]);
    }
  }
  ridges.instanceMatrix.needsUpdate = true;
  ridges.instanceColor.needsUpdate = true;
  scene.add(ridges);

}

export function createPortfolioGame() {
  const canvas = document.querySelector('#game-canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    console.error('Unable to initialize the portfolio game renderer.', error);
    document.querySelector('#welcome-title').textContent = 'This browser cannot start the race.';
    document.querySelector('#start-button').disabled = true;
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb9d1da);
  scene.fog = new THREE.Fog(0xb9d1da, 86, 165);

  const camera = new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, .1, 160);
  camera.position.set(4.5, 1.95, 16);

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

  createWorld(scene);

  const avatar = createAvatar(scene);
  avatar.group.position.x = trackCenterX(avatar.group.position.z);
  const advertisementBoards = Array.from({ length: 4 }, () => createAdvertisementBoard(scene));
  const bikeViewerScene = new THREE.Scene();
  bikeViewerScene.background = new THREE.Color(0x15191d);
  bikeViewerScene.add(new THREE.HemisphereLight(0xe5edf2, 0x34383b, 1.8));
  const viewerKeyLight = new THREE.DirectionalLight(0xffead2, 3.2);
  viewerKeyLight.position.set(-4, 7, 5);
  bikeViewerScene.add(viewerKeyLight);
  const viewerRimLight = new THREE.DirectionalLight(0xff6500, 1.7);
  viewerRimLight.position.set(4, 3, -5);
  bikeViewerScene.add(viewerRimLight);
  const viewerPlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.15, .16, 64),
    makeMaterial(0x292d31, { metalness: .48, roughness: .42 })
  );
  viewerPlatform.position.set(0, -.135, -.48);
  viewerPlatform.receiveShadow = true;
  bikeViewerScene.add(viewerPlatform);
  const viewerBike = avatar.bike.clone(true);
  viewerBike.rotation.set(0, 0, 0);
  viewerBike.position.set(0, .53, 0);
  viewerBike.getObjectByName('firstPersonHands').visible = false;
  bikeViewerScene.add(viewerBike);
  const bikeViewerCamera = new THREE.PerspectiveCamera(43, window.innerWidth / window.innerHeight, .1, 40);
  const keys = new Set();
  let touchPointerId = null;
  let touchOrigin = null;
  let touchMoveX = 0;
  let touchMoveZ = 0;
  let gyroSteeringEnabled = false;
  let gyroSteeringTarget = 0;
  let gyroSteering = 0;
  let gyroNeutralAngle = null;
  const clock = new THREE.Clock();
  const bikeViewerTarget = new THREE.Vector3(0, 1.03, -.48);
  const replayCameraOffset = new THREE.Vector3();
  const replayLookTarget = new THREE.Vector3();
  let bikeViewerYaw = Math.PI - .68;
  let bikeViewerPitch = .2;
  let bikeViewerDistance = 5.3;
  let bikeViewerPointer = null;
  let bikeViewerOpen = false;
  let lateralOffset = 0;
  let vehicleSpeedKmh = 0;
  let raceScore = 0;
  let difficultyLevel = 0;
  let bestScore = readBestScore();
  let selectedMotorcycleStyle = readMotorcycleStyle();
  let distanceKm = 0;
  let wasOffRoad = false;
  let offRoadDuration = 0;
  let crashing = false;
  let crashProgress = 0;
  let crashDirection = 1;
  let gameOver = false;
  let replaying = false;
  let replayClock = 0;
  let replayElapsed = 0;
  let replayDuration = 0;
  let replayFrameIndex = 0;
  let replaySlowMotionStart = 0;
  const replayFrames = [];
  let nextBoardNumber = 0;
  let started = false;
  let paused = true;
  let engineSound = null;
  let engineSoundEnabled = true;
  let toastTimeout;

  const welcome = document.querySelector('#welcome-screen');
  const helpScreen = document.querySelector('#help-screen');
  const gameOverScreen = document.querySelector('#game-over-screen');
  const crashReplayControls = document.querySelector('#crash-replay');
  const skipReplayButton = document.querySelector('#skip-replay');
  const bikeViewerScreen = document.querySelector('#bike-viewer');
  const bikeViewerTitle = document.querySelector('#viewer-title');
  const helpButton = document.querySelector('#help-button');
  const bikeViewerButton = document.querySelector('#bike-viewer-button');
  const engineSoundToggle = document.querySelector('#engine-audio-toggle');
  const toast = document.querySelector('#toast');
  const speedValue = document.querySelector('#speed-value');
  const boardCounter = document.querySelector('#board-count');
  const scoreValue = document.querySelector('#score-value');
  const distanceValue = document.querySelector('#distance-value');
  const trackStatus = document.querySelector('#track-status');
  const finalScore = document.querySelector('#final-score');
  const bestScoreValue = document.querySelector('#best-score');
  const finalDistance = document.querySelector('#final-distance');
  const restartButton = document.querySelector('#restart-button');
  const shareInstagramButton = document.querySelector('#share-instagram');
  const shareFacebookButton = document.querySelector('#share-facebook');
  const shareStatus = document.querySelector('#share-status');
  const gyroToggle = document.querySelector('#gyro-toggle');
  const touchStick = document.querySelector('#touch-stick');
  const gameCanvas = document.querySelector('#game-canvas');
  const trackMapCanvas = document.querySelector('#track-map-canvas');
  const trackMapContext = trackMapCanvas.getContext('2d');

  const REPLAY_SECONDS = 2;
  const REPLAY_DURATION_SECONDS = 2;
  const REPLAY_CAMERA_FOV = 58;
  const TRACK_MAP_LOOKAHEAD = 340;
  const TRACK_MAP_SAMPLES = 72;
  const TRACK_MAP_SCALE = 2;

  function drawTrackMap() {
    const width = trackMapCanvas.width;
    const height = trackMapCanvas.height;
    const currentZ = avatar.group.position.z;
    const currentCenterX = trackCenterX(currentZ);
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

  function getSpeedLimitKmh() {
    return Math.min(MAX_SPEED_KMH, START_SPEED_LIMIT_KMH + difficultyLevel * SPEED_LIMIT_STEP_KMH);
  }

  function getAccelerationKmhPerSecond() {
    return BASE_ACCELERATION_KMH_PER_SECOND
      + Math.min(difficultyLevel, MAX_ACCELERATION_LEVEL) * ACCELERATION_STEP_KMH_PER_SECOND;
  }

  function applyMotorcycleStyle(style, announce = false) {
    selectedMotorcycleStyle = style;
    avatar.paintMaterials.primary.color.setHex(style.primary);
    avatar.paintMaterials.fairing.color.setHex(style.fairing);
    avatar.paintMaterials.accent.color.setHex(style.accent);
    avatar.paintMaterials.helmet.color.setHex(style.helmet);

    [avatar.bike, viewerBike].forEach((bike) => {
      bike.getObjectByName('trackFairings').visible = style.bodywork === 'race';
      bike.getObjectByName('adventureAccessories').visible = style.bodywork === 'adventure';
      bike.getObjectByName('bikeWindshield').scale.set(...style.windshield);
      bike.getObjectByName('bikeWindshieldEdge').scale.set(...style.windshield);
    });

    const { context, texture } = avatar.numberPlate;
    context.fillStyle = '#171a1c';
    context.fillRect(0, 0, 256, 128);
    context.fillStyle = `#${style.primary.toString(16).padStart(6, '0')}`;
    context.fillRect(0, 0, 256, 12);
    context.fillStyle = '#ffffff';
    context.font = `900 ${style.number.length > 3 ? 62 : 76}px system-ui, sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(style.number, 128, 74);
    texture.needsUpdate = true;

    bikeViewerTitle.textContent = `${style.model} · 360° view`;
    document.querySelectorAll('[data-bike-style]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.bikeStyle === style.id));
    });
    setDashboardSpeed(avatar.dashboard, Number(speedValue.textContent), getSpeedLimitKmh());
    try {
      window.localStorage.setItem(MOTORCYCLE_STYLE_STORAGE_KEY, style.id);
    } catch (error) {
      console.error('Unable to save the selected motorcycle.', error);
    }
    if (announce) showToast(`${style.name} selected.`);
  }

  applyMotorcycleStyle(selectedMotorcycleStyle);

  function keepDialogFocus(dialog) {
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const focusable = [...dialog.querySelectorAll('a[href], button:not([disabled])')]
        .filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const activeIndex = focusable.indexOf(document.activeElement);
      if (event.shiftKey && activeIndex <= 0) {
        event.preventDefault();
        focusable[focusable.length - 1].focus();
      } else if (!event.shiftKey && (activeIndex === focusable.length - 1 || activeIndex === -1)) {
        event.preventDefault();
        focusable[0].focus();
      }
    });
  }

  [welcome, helpScreen, gameOverScreen, bikeViewerScreen].forEach(keepDialogFocus);

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  function clearTouchInput(pointerId = null) {
    if (pointerId !== null && pointerId !== touchPointerId) return;
    touchPointerId = null;
    touchOrigin = null;
    touchMoveX = 0;
    touchMoveZ = 0;
    touchStick.classList.remove('is-active');
    touchStick.style.removeProperty('--touch-x');
    touchStick.style.removeProperty('--touch-y');
  }

  function updateTouchInput(event) {
    if (event.pointerId !== touchPointerId || !touchOrigin) return;
    const radius = 72;
    const deadZone = .12;
    const deltaX = event.clientX - touchOrigin.x;
    const deltaY = event.clientY - touchOrigin.y;
    const normalizeAxis = (delta) => {
      const axis = THREE.MathUtils.clamp(delta / radius, -1, 1);
      return Math.abs(axis) < deadZone
        ? 0
        : Math.sign(axis) * (Math.abs(axis) - deadZone) / (1 - deadZone);
    };
    touchMoveX = normalizeAxis(deltaX);
    touchMoveZ = normalizeAxis(deltaY);
    touchStick.style.setProperty('--touch-x', `${THREE.MathUtils.clamp(deltaX, -42, 42)}px`);
    touchStick.style.setProperty('--touch-y', `${THREE.MathUtils.clamp(deltaY, -42, 42)}px`);
  }

  function updateEngineSoundToggle() {
    engineSoundToggle.setAttribute('aria-pressed', String(engineSoundEnabled));
    engineSoundToggle.setAttribute('aria-label', engineSoundEnabled ? 'Mute engine sound' : 'Enable engine sound');
    engineSoundToggle.title = engineSoundEnabled ? 'Mute engine sound' : 'Enable engine sound';
    engineSoundToggle.textContent = engineSoundEnabled ? '♪' : '×';
  }

  function startEngineSound() {
    if (!engineSoundEnabled) return false;
    if (!engineSound) {
      try {
        engineSound = createInlineFourEngineSound();
      } catch (error) {
        console.error('Unable to create the inline-four engine sound.', error);
        engineSoundEnabled = false;
        updateEngineSoundToggle();
        showToast('Engine sound could not start; the ride will continue quietly.');
        return false;
      }
      if (!engineSound) {
        engineSoundEnabled = false;
        updateEngineSoundToggle();
        showToast('Engine sound is not supported in this browser.');
        return false;
      }
    }

    engineSound.context.resume().catch((error) => {
      console.error('Unable to resume the inline-four engine sound.', error);
      engineSoundEnabled = false;
      updateEngineSoundToggle();
      showToast('Engine sound could not start; the ride will continue quietly.');
    });
    return true;
  }

  function toggleEngineSound() {
    engineSoundEnabled = !engineSoundEnabled;
    updateEngineSoundToggle();
    if (engineSoundEnabled) {
      if (!startEngineSound()) return;
    } else if (engineSound) {
      engineSound.output.gain.setTargetAtTime(0, engineSound.context.currentTime, .04);
    }
    showToast(engineSoundEnabled ? 'Engine sound on.' : 'Engine sound muted.');
  }

  function updateInlineFourEngineSound(speedKmh, speedLimit, throttle, active) {
    if (!engineSound) return;
    const speedRatio = THREE.MathUtils.clamp(speedKmh / speedLimit, 0, 1);
    const rpm = 1350 + speedRatio * 10400 + (throttle ? 750 : 0);
    // A four-stroke inline-four fires twice per crankshaft revolution.
    const firingFrequency = rpm / 30;
    const now = engineSound.context.currentTime;
    engineSound.oscillators.forEach(({ oscillator, ratio }) => {
      oscillator.frequency.setTargetAtTime(firingFrequency * ratio, now, .06);
    });
    engineSound.filter.frequency.setTargetAtTime(
      900 + speedRatio * 3100 + (throttle ? 500 : 0),
      now,
      .08
    );
    const volume = active && engineSoundEnabled
      ? .055 + speedRatio * .055 + (throttle ? .025 : 0)
      : 0;
    engineSound.output.gain.setTargetAtTime(volume, now, .08);
  }

  function handleDeviceOrientation(event) {
    if (!gyroSteeringEnabled || !Number.isFinite(event.gamma)) return;
    if (gyroNeutralAngle === null) {
      gyroNeutralAngle = event.gamma;
      return;
    }
    gyroSteeringTarget = THREE.MathUtils.clamp((event.gamma - gyroNeutralAngle) / 22, -1, 1);
  }

  async function toggleGyroSteering() {
    if (gyroSteeringEnabled) {
      gyroSteeringEnabled = false;
      gyroSteeringTarget = 0;
      gyroSteering = 0;
      gyroNeutralAngle = null;
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      gyroToggle.setAttribute('aria-pressed', 'false');
      gyroToggle.setAttribute('aria-label', 'Enable tilt steering');
      gyroToggle.textContent = 'Gyro · Off';
      showToast('Tilt steering off. Use the arrows to steer.');
      return;
    }

    const orientationApi = window.DeviceOrientationEvent;
    if (!orientationApi) {
      showToast('Tilt steering is not supported on this device. Use the arrows.');
      return;
    }

    if (typeof orientationApi.requestPermission === 'function') {
      try {
        const permission = await orientationApi.requestPermission();
        if (permission !== 'granted') {
          showToast('Motion access was not granted. Use the arrows to steer.');
          return;
        }
      } catch (error) {
        console.error('Unable to request motion access for tilt steering.', error);
        showToast('Could not enable tilt steering. Check motion permissions.');
        return;
      }
    }

    gyroSteeringEnabled = true;
    gyroSteeringTarget = 0;
    gyroNeutralAngle = null;
    window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
    gyroToggle.setAttribute('aria-pressed', 'true');
    gyroToggle.setAttribute('aria-label', 'Disable tilt steering');
    gyroToggle.textContent = 'Gyro · On';
    showToast('Tilt steering on. Hold level, then tilt left or right.');
  }

  function startCrash() {
    if (crashing || gameOver) return;
    crashing = true;
    paused = true;
    crashProgress = 0;
    crashDirection = lateralOffset >= 0 ? 1 : -1;
    keys.clear();
    clearTouchInput();
    showToast('Balance lost — race over.');
  }

  function captureReplayFrame(delta) {
    replayClock += delta;
    replayFrames.push({
      time: replayClock,
      position: [avatar.group.position.x, avatar.group.position.y, avatar.group.position.z],
      heading: avatar.group.rotation.y,
      bikeRotation: [avatar.bike.rotation.x, avatar.bike.rotation.y, avatar.bike.rotation.z],
      wheelRotations: avatar.wheels.map((wheel) => wheel.rotation.x),
      speed: Math.round(Math.abs(vehicleSpeedKmh)),
      speedLimit: getSpeedLimitKmh(),
      crashing
    });
    const earliestTime = replayClock - REPLAY_SECONDS;
    while (replayFrames.length > 2 && replayFrames[1].time < earliestTime) replayFrames.shift();
  }

  function finishCrashReplay() {
    if (gameOver) return;
    replaying = false;
    crashReplayControls.hidden = true;
    avatar.body.visible = true;
    avatar.head.visible = true;
    avatar.bike.getObjectByName('firstPersonHands').visible = false;
    shareStatus.textContent = '';
    const completedScore = Math.floor(raceScore);
    if (completedScore > bestScore) {
      bestScore = completedScore;
      try {
        window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(bestScore));
      } catch (error) {
        console.error('Unable to save the new personal-best score.', error);
        shareStatus.textContent = 'Your new best is available for this visit but could not be saved in this browser.';
      }
    }
    bestScoreValue.textContent = String(bestScore).padStart(6, '0');
    gameOver = true;
    finalScore.textContent = scoreValue.textContent;
    finalDistance.textContent = `${distanceValue.textContent} km`;
    gameOverScreen.hidden = false;
    restartButton.focus();
  }

  function sharePersonalBestOnInstagram() {
    shareStatus.textContent = '';
    let scoreImage;
    try {
      scoreImage = createScoreShareImage(bestScore);
    } catch (error) {
      console.error('Unable to create the personal-best score card.', error);
      shareStatus.textContent = 'Could not create your score card. Please try sharing again.';
      return;
    }

    if (canShareScoreCard(scoreImage)) {
      try {
        navigator.share({
          files: [scoreImage],
          title: 'My personal best · Race Day Portfolio',
          text: `${scoreShareMessage(bestScore)} ${getPortfolioShareUrl()}`
        }).then(() => {
          shareStatus.textContent = 'Share sheet opened. Choose Instagram to post your score card.';
        }).catch((error) => {
          if (error.name === 'AbortError') return;
          console.error('Unable to share the score card from this browser.', error);
          downloadInstagramCard(scoreImage);
        });
        return;
      } catch (error) {
        console.error('Unable to share the score card from this browser.', error);
      }
    }

    downloadInstagramCard(scoreImage);
  }

  async function sharePersonalBestOnFacebook() {
    shareStatus.textContent = '';
    let scoreImage;
    try {
      scoreImage = createScoreShareImage(bestScore);
    } catch (error) {
      console.error('Unable to create the personal-best score card.', error);
      shareStatus.textContent = 'Could not create your score card. Please try sharing again.';
      return;
    }

    if (canShareScoreCard(scoreImage)) {
      try {
        await navigator.share({
          files: [scoreImage],
          title: 'My personal best · Race Day Portfolio',
          text: `${scoreShareMessage(bestScore)} ${getPortfolioShareUrl()}`
        });
        shareStatus.textContent = 'Share sheet opened. Choose Facebook to share the score card and portfolio link.';
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
        console.error('Unable to share the score card from this browser.', error);
      }
    }

    try {
      downloadScoreShareImage(scoreImage);
      const facebookUrl = new URL('https://www.facebook.com/sharer/sharer.php');
      facebookUrl.searchParams.set('u', getPortfolioShareUrl());
      facebookUrl.searchParams.set('quote', scoreShareMessage(bestScore));
      window.open(facebookUrl.href, '_blank', 'noopener,noreferrer');
      shareStatus.textContent = 'Score card downloaded. Attach the PNG in Facebook to share it with the portfolio link.';
    } catch (error) {
      console.error('Unable to prepare the Facebook score-card share.', error);
      shareStatus.textContent = 'Could not prepare your Facebook post. Please try sharing again.';
    }
  }

  function downloadInstagramCard(scoreImage) {
    try {
      downloadScoreShareImage(scoreImage);
      shareStatus.textContent = 'Score card downloaded. Upload it to an Instagram post or Story.';
    } catch (error) {
      console.error('Unable to download the personal-best score card.', error);
      shareStatus.textContent = 'Could not share the score card from this browser. Please try again.';
    }
  }

  function beginCrashReplay() {
    if (replayFrames.length < 2) {
      finishCrashReplay();
      return;
    }
    replaying = true;
    replayElapsed = 0;
    replayFrameIndex = 0;
    const lastFrameTime = replayFrames[replayFrames.length - 1].time;
    const firstCrashFrame = replayFrames.find((frame) => frame.crashing);
    replaySlowMotionStart = firstCrashFrame ? firstCrashFrame.time : lastFrameTime;
    replayDuration = REPLAY_DURATION_SECONDS;
    avatar.body.visible = true;
    avatar.head.visible = true;
    avatar.bike.getObjectByName('firstPersonHands').visible = false;
    crashReplayControls.hidden = false;
    camera.fov = REPLAY_CAMERA_FOV;
    camera.updateProjectionMatrix();
  }

  function interpolateAngle(start, end, amount) {
    const difference = THREE.MathUtils.euclideanModulo(end - start + Math.PI, Math.PI * 2) - Math.PI;
    return start + difference * amount;
  }

  function updateCrashReplay(delta) {
    replayElapsed = Math.min(replayDuration, replayElapsed + delta);
    const replayStartTime = replayFrames[0].time;
    const lastFrameTime = replayFrames[replayFrames.length - 1].time;
    const approachDuration = replaySlowMotionStart - replayStartTime;
    const crashDuration = lastFrameTime - replaySlowMotionStart;
    const slowMotionDuration = crashDuration / REPLAY_SLOW_MOTION_RATE;
    const approachPlaybackDuration = Math.max(0, replayDuration - slowMotionDuration);
    const targetTime = replayElapsed <= approachPlaybackDuration && approachPlaybackDuration > 0
      ? replayStartTime + (replayElapsed / approachPlaybackDuration) * approachDuration
      : replaySlowMotionStart + THREE.MathUtils.clamp(
        (replayElapsed - approachPlaybackDuration) / slowMotionDuration,
        0,
        1
      ) * crashDuration;
    while (
      replayFrameIndex < replayFrames.length - 2
      && replayFrames[replayFrameIndex + 1].time < targetTime
    ) {
      replayFrameIndex += 1;
    }
    const from = replayFrames[replayFrameIndex];
    const to = replayFrames[Math.min(replayFrameIndex + 1, replayFrames.length - 1)];
    const frameDuration = to.time - from.time;
    const amount = frameDuration > 0 ? THREE.MathUtils.clamp((targetTime - from.time) / frameDuration, 0, 1) : 0;
    avatar.group.position.set(
      THREE.MathUtils.lerp(from.position[0], to.position[0], amount),
      THREE.MathUtils.lerp(from.position[1], to.position[1], amount),
      THREE.MathUtils.lerp(from.position[2], to.position[2], amount)
    );
    avatar.group.rotation.y = interpolateAngle(from.heading, to.heading, amount);
    avatar.bike.rotation.set(
      THREE.MathUtils.lerp(from.bikeRotation[0], to.bikeRotation[0], amount),
      THREE.MathUtils.lerp(from.bikeRotation[1], to.bikeRotation[1], amount),
      THREE.MathUtils.lerp(from.bikeRotation[2], to.bikeRotation[2], amount)
    );
    avatar.wheels.forEach((wheel, index) => {
      wheel.rotation.x = interpolateAngle(from.wheelRotations[index], to.wheelRotations[index], amount);
    });
    speedValue.textContent = String(Math.round(THREE.MathUtils.lerp(from.speed, to.speed, amount))).padStart(3, '0');
    const speedLimit = Math.round(THREE.MathUtils.lerp(from.speedLimit, to.speedLimit, amount));
    setDashboardSpeed(avatar.dashboard, Number(speedValue.textContent), speedLimit);

    if (replayElapsed >= replayDuration) finishCrashReplay();
  }

  function updateRaceProgress(delta, speed, offRoad, active) {
    let travelledKm = 0;
    if (active && speed > 0) {
      travelledKm = speed * delta / 3600;
      distanceKm += travelledKm;
    }
    if (active && offRoad) raceScore = Math.max(0, raceScore - 180 * delta);
    else if (active) raceScore += travelledKm * 1000;

    let difficultyIncreased = false;
    const reachedDifficultyLevel = Math.floor(raceScore / SCORE_PER_DIFFICULTY_LEVEL);
    if (active && reachedDifficultyLevel > difficultyLevel) {
      const newLevels = reachedDifficultyLevel - difficultyLevel;
      difficultyLevel = reachedDifficultyLevel;
      if (vehicleSpeedKmh > 0) {
        vehicleSpeedKmh = Math.min(
          getSpeedLimitKmh(),
          vehicleSpeedKmh + newLevels * SPEED_BURST_PER_LEVEL_KMH
        );
      }
      difficultyIncreased = true;
    }

    const displayedScore = String(Math.floor(raceScore)).padStart(6, '0');
    if (scoreValue.textContent !== displayedScore) scoreValue.textContent = displayedScore;
    const displayedDistance = distanceKm.toFixed(2);
    if (distanceValue.textContent !== displayedDistance) distanceValue.textContent = displayedDistance;

    if (offRoad !== wasOffRoad) {
      trackStatus.textContent = offRoad ? 'OFF TRACK · SCORE DRAINING' : 'ON TRACK · SCORE BUILDING';
      trackStatus.classList.toggle('is-offroad', offRoad);
      if (active) showToast(offRoad ? 'Off track — score is draining.' : 'Back on track — score is building.');
      wasOffRoad = offRoad;
    }
    if (difficultyIncreased) {
      showToast(`Difficulty up · Level ${difficultyLevel + 1} · Max ${getSpeedLimitKmh()} km/h`);
    }
  }

  function closeScreen(screen) {
    screen.hidden = true;
  }

  function updateAdvertisementBoards() {
    const firstBoard = Math.max(1, Math.floor((16 - avatar.group.position.z) / 55) + 1);
    if (firstBoard === nextBoardNumber) return;
    advertisementBoards.forEach((board, index) => {
      const number = firstBoard + index;
      const z = 16 - number * 55;
      board.group.position.set(trackCenterX(z), 0, z);
      board.group.rotation.y = trackHeading(z);
      setAdvertisementLine(board, portfolioLines[(number - 1) % portfolioLines.length], number);
    });
    boardCounter.textContent = String(((firstBoard - 1) % portfolioLines.length) + 1).padStart(2, '0');
    nextBoardNumber = firstBoard;
  }

  function restartRace() {
    gameOverScreen.hidden = true;
    crashing = false;
    crashProgress = 0;
    crashDirection = 1;
    gameOver = false;
    replaying = false;
    replayClock = 0;
    replayElapsed = 0;
    replayDuration = 0;
    replayFrameIndex = 0;
    replaySlowMotionStart = 0;
    replayFrames.length = 0;
    crashReplayControls.hidden = true;
    offRoadDuration = 0;
    lateralOffset = 0;
    vehicleSpeedKmh = 0;
    raceScore = 0;
    difficultyLevel = 0;
    distanceKm = 0;
    wasOffRoad = false;
    nextBoardNumber = 0;
    avatar.group.position.set(trackCenterX(12), 0, 12);
    avatar.group.rotation.set(0, trackHeading(12), 0);
    avatar.bike.rotation.set(0, 0, 0);
    avatar.body.visible = false;
    avatar.head.visible = false;
    avatar.bike.getObjectByName('firstPersonHands').visible = true;
    avatar.wheels.forEach((wheel) => wheel.rotation.set(0, 0, 0));
    camera.fov = window.innerWidth < 680 ? 80 : 76;
    camera.updateProjectionMatrix();
    speedValue.textContent = '000';
    scoreValue.textContent = '000000';
    distanceValue.textContent = '0.00';
    boardCounter.textContent = '01';
    trackStatus.textContent = 'ON TRACK';
    trackStatus.classList.remove('is-offroad');
    setDashboardSpeed(avatar.dashboard, 0, getSpeedLimitKmh());
    toast.classList.remove('is-visible');
    toast.textContent = '';
    clearTimeout(toastTimeout);
    updateAdvertisementBoards();
    paused = false;
    started = true;
    keys.clear();
    clearTouchInput();
    gameCanvas.focus();
  }

  document.querySelector('#start-button').addEventListener('click', () => {
    started = true;
    paused = false;
    closeScreen(welcome);
    startEngineSound();
    gameCanvas.focus();
  });

  restartButton.addEventListener('click', restartRace);
  skipReplayButton.addEventListener('click', finishCrashReplay);
  engineSoundToggle.addEventListener('click', toggleEngineSound);
  document.querySelectorAll('[data-bike-style]').forEach((button) => {
    button.addEventListener('click', () => {
      const style = MOTORCYCLE_STYLES.find((candidate) => candidate.id === button.dataset.bikeStyle);
      if (!style) {
        console.error('Ignoring an unknown motorcycle selection.', button.dataset.bikeStyle);
        return;
      }
      if (style.id !== selectedMotorcycleStyle.id) applyMotorcycleStyle(style, true);
    });
  });
  shareInstagramButton.addEventListener('click', sharePersonalBestOnInstagram);
  shareFacebookButton.addEventListener('click', sharePersonalBestOnFacebook);

  helpButton.addEventListener('click', () => {
    if (crashing || replaying || gameOver) return;
    paused = true;
    keys.clear();
    clearTouchInput();
    helpScreen.hidden = false;
    document.querySelector('#close-help-button').focus();
  });

  bikeViewerButton.addEventListener('click', () => {
    if (crashing || replaying || gameOver) return;
    paused = true;
    keys.clear();
    clearTouchInput();
    bikeViewerOpen = true;
    bikeViewerScreen.hidden = false;
    document.body.classList.add('bike-viewing');
    document.querySelector('#close-bike-viewer').focus();
  });

  document.querySelector('#close-bike-viewer').addEventListener('click', () => {
    bikeViewerOpen = false;
    bikeViewerScreen.hidden = true;
    bikeViewerScreen.classList.remove('is-dragging');
    document.body.classList.remove('bike-viewing');
    paused = !started;
    bikeViewerButton.focus();
  });

  bikeViewerScreen.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    bikeViewerPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    bikeViewerScreen.setPointerCapture(event.pointerId);
    bikeViewerScreen.classList.add('is-dragging');
  });

  bikeViewerScreen.addEventListener('pointermove', (event) => {
    if (!bikeViewerOpen || bikeViewerPointer?.id !== event.pointerId) return;
    bikeViewerYaw -= (event.clientX - bikeViewerPointer.x) * .008;
    bikeViewerPitch = THREE.MathUtils.clamp(
      bikeViewerPitch + (event.clientY - bikeViewerPointer.y) * .006,
      -.12,
      .88
    );
    bikeViewerPointer.x = event.clientX;
    bikeViewerPointer.y = event.clientY;
  });

  const stopBikeViewerDrag = () => {
    bikeViewerPointer = null;
    bikeViewerScreen.classList.remove('is-dragging');
  };
  bikeViewerScreen.addEventListener('pointerup', stopBikeViewerDrag);
  bikeViewerScreen.addEventListener('pointercancel', stopBikeViewerDrag);
  bikeViewerScreen.addEventListener('wheel', (event) => {
    if (!bikeViewerOpen) return;
    event.preventDefault();
    bikeViewerDistance = THREE.MathUtils.clamp(bikeViewerDistance + event.deltaY * .006, 3.4, 8.2);
  }, { passive: false });

  document.querySelector('#close-help-button').addEventListener('click', () => {
    closeScreen(helpScreen);
    paused = !started;
    helpButton.focus();
  });

  document.querySelector('#fullscreen-button').addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (error) {
      console.error('Unable to toggle fullscreen mode.', error);
      showToast('Fullscreen is not available in this browser.');
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const movementKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
    if (movementKeys.includes(key)) {
      event.preventDefault();
      if (!paused && started && helpScreen.hidden) keys.add(key);
    }
    if (key === 'escape') {
      if (replaying) {
        finishCrashReplay();
      } else if (bikeViewerOpen) {
        bikeViewerOpen = false;
        bikeViewerScreen.hidden = true;
        bikeViewerScreen.classList.remove('is-dragging');
        document.body.classList.remove('bike-viewing');
        bikeViewerPointer = null;
        paused = !started;
        bikeViewerButton.focus();
      } else if (!helpScreen.hidden) {
        closeScreen(helpScreen);
        paused = !started;
        helpButton.focus();
      }
    }
  });

  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => {
    keys.clear();
    clearTouchInput();
    gyroSteeringTarget = 0;
    gyroSteering = 0;
    gyroNeutralAngle = null;
  });
  gameCanvas.addEventListener('pointerdown', (event) => {
    if (
      event.button !== 0
      || !event.isPrimary
      || touchPointerId !== null
      || paused
      || !started
      || !helpScreen.hidden
      || bikeViewerOpen
      || crashing
      || gameOver
      || event.target.closest('button, a, input, select, textarea, .screen:not([hidden]), #crash-replay')
    ) return;
    event.preventDefault();
    touchPointerId = event.pointerId;
    touchOrigin = { x: event.clientX, y: event.clientY };
    touchStick.style.left = `${touchOrigin.x}px`;
    touchStick.style.top = `${touchOrigin.y}px`;
    touchStick.classList.add('is-active');
    updateTouchInput(event);
  });
  window.addEventListener('pointermove', updateTouchInput, { passive: true });
  window.addEventListener('pointerup', (event) => clearTouchInput(event.pointerId));
  window.addEventListener('pointercancel', (event) => clearTouchInput(event.pointerId));
  gyroToggle.addEventListener('click', toggleGyroSteering);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = replaying ? REPLAY_CAMERA_FOV : window.innerWidth < 680 ? 80 : 76;
    camera.updateProjectionMatrix();
    bikeViewerCamera.aspect = window.innerWidth / window.innerHeight;
    bikeViewerCamera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
  }, { passive: true });

  const cameraTarget = new THREE.Vector3();
  const lookAtTarget = new THREE.Vector3();
  const firstPersonOffset = new THREE.Vector3();

  function updateAvatar(delta, moveX, moveZ, active) {
    const speedLimit = getSpeedLimitKmh();
    if (crashing && !replaying) {
      const deceleration = 230 * delta;
      vehicleSpeedKmh = Math.abs(vehicleSpeedKmh) <= deceleration
        ? 0
        : vehicleSpeedKmh - Math.sign(vehicleSpeedKmh) * deceleration;
    } else if (!active) {
      vehicleSpeedKmh = 0;
    } else if (moveZ < 0) {
      vehicleSpeedKmh = Math.min(
        speedLimit,
        vehicleSpeedKmh + getAccelerationKmhPerSecond() * -moveZ * delta
      );
    } else if (moveZ > 0) {
      vehicleSpeedKmh = Math.max(-60, vehicleSpeedKmh - 180 * moveZ * delta);
    } else if (vehicleSpeedKmh > 0) {
      vehicleSpeedKmh = Math.max(0, vehicleSpeedKmh - 42 * delta);
    } else {
      vehicleSpeedKmh = Math.min(0, vehicleSpeedKmh + 42 * delta);
    }

    const speed = Math.min(speedLimit, Math.round(Math.abs(vehicleSpeedKmh)));
    speedValue.textContent = String(speed).padStart(3, '0');
    setDashboardSpeed(avatar.dashboard, speed, speedLimit);
    if (active) {
      const previousZ = avatar.group.position.z;
      avatar.group.position.z -= vehicleSpeedKmh / 13 * delta;
      const curvePressure = 1 + difficultyLevel * CURVE_PRESSURE_PER_LEVEL;
      lateralOffset -= (trackCenterX(avatar.group.position.z) - trackCenterX(previousZ)) * curvePressure;
      const steeringSpeed = 2 + Math.abs(vehicleSpeedKmh) / speedLimit * 7;
      lateralOffset += moveX * steeringSpeed * delta;
    } else if (crashing && !replaying) {
      avatar.group.position.z -= vehicleSpeedKmh / 13 * delta;
      lateralOffset += crashDirection * Math.min(5, Math.abs(vehicleSpeedKmh) / 80) * delta;
    }
    avatar.group.position.x = trackCenterX(avatar.group.position.z) + lateralOffset;
    const offRoad = Math.abs(lateralOffset) > 10.5;
    updateRaceProgress(delta, speed, offRoad, active);
    if (active && offRoad) {
      offRoadDuration += delta;
      if (offRoadDuration >= 1.15) startCrash();
    } else if (active) {
      offRoadDuration = 0;
    }
    const heading = trackHeading(avatar.group.position.z);
    avatar.group.rotation.y = THREE.MathUtils.damp(avatar.group.rotation.y, heading - moveX * .12, 5, delta);
    if (Math.abs(vehicleSpeedKmh) > .01) {
      const spin = vehicleSpeedKmh * delta / (13 * .36);
      avatar.wheels.forEach((wheel) => {
        wheel.rotation.x = (wheel.rotation.x + spin) % (Math.PI * 2);
      });
    }
    if (!crashing) {
      const lean = THREE.MathUtils.clamp(-heading * 1.4 - moveX * .38, -.65, .65);
      avatar.bike.rotation.z = THREE.MathUtils.damp(avatar.bike.rotation.z, lean, 5, delta);
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), .05);
    let moveX = 0;
    let moveZ = 0;
    const gameActive = !paused && started && helpScreen.hidden && !bikeViewerOpen && !crashing && !gameOver;
    if (gameActive) {
      moveX = touchMoveX;
      moveZ = touchMoveZ;
      if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
      if (keys.has('d') || keys.has('arrowright')) moveX += 1;
      if (gyroSteeringEnabled) {
        gyroSteering = THREE.MathUtils.damp(gyroSteering, gyroSteeringTarget, 8, delta);
        if (moveX === 0) moveX = gyroSteering;
      }
      if (keys.has('w') || keys.has('arrowup')) moveZ -= 1;
      if (keys.has('s') || keys.has('arrowdown')) moveZ += 1;
      const length = Math.hypot(moveX, moveZ) || 1;
      moveX /= length;
      moveZ /= length;
    }
    updateAvatar(delta, moveX, moveZ, gameActive);
    updateInlineFourEngineSound(Math.abs(vehicleSpeedKmh), getSpeedLimitKmh(), moveZ < 0, gameActive);
    let fallAmount = 0;
    if (crashing) {
      crashProgress = Math.min(1, crashProgress + delta / 1.15);
      fallAmount = THREE.MathUtils.smoothstep(crashProgress, 0, 1);
      avatar.group.position.y = -.24 * fallAmount;
      avatar.bike.rotation.z = crashDirection * 1.42 * fallAmount;
      avatar.bike.rotation.x = .16 * fallAmount;
      avatar.bike.rotation.y = -crashDirection * .12 * fallAmount;
    }
    if (!replaying && !gameOver && (gameActive || crashing)) captureReplayFrame(delta);
    if (crashing && crashProgress >= 1 && !replaying && !gameOver) beginCrashReplay();
    if (replaying) updateCrashReplay(delta);
    updateAdvertisementBoards();
    drawTrackMap();

    if (bikeViewerOpen) {
      const horizontalDistance = Math.cos(bikeViewerPitch) * bikeViewerDistance;
      bikeViewerCamera.position.set(
        bikeViewerTarget.x + Math.sin(bikeViewerYaw) * horizontalDistance,
        bikeViewerTarget.y + Math.sin(bikeViewerPitch) * bikeViewerDistance,
        bikeViewerTarget.z + Math.cos(bikeViewerYaw) * horizontalDistance
      );
      bikeViewerCamera.lookAt(bikeViewerTarget);
      renderer.render(bikeViewerScene, bikeViewerCamera);
    } else if (replaying || (gameOver && crashing)) {
      const heading = avatar.group.rotation.y;
      replayCameraOffset.set(3, 3.4, 9).applyAxisAngle(THREE.Object3D.DEFAULT_UP, heading);
      cameraTarget.set(
        avatar.group.position.x + replayCameraOffset.x,
        avatar.group.position.y + replayCameraOffset.y,
        avatar.group.position.z + replayCameraOffset.z
      );
      replayLookTarget.set(
        avatar.group.position.x - Math.sin(heading) * .9,
        avatar.group.position.y + .8,
        avatar.group.position.z - Math.cos(heading) * .9
      );
      camera.position.lerp(cameraTarget, 1 - Math.exp(-delta * 6));
      camera.lookAt(replayLookTarget);
      renderer.render(scene, camera);
    } else {
      const heading = avatar.group.rotation.y;
      firstPersonOffset.set(0, 2.08 - .62 * fallAmount, -.3).applyAxisAngle(THREE.Object3D.DEFAULT_UP, heading);
      cameraTarget.set(
        avatar.group.position.x + firstPersonOffset.x,
        firstPersonOffset.y,
        avatar.group.position.z + firstPersonOffset.z
      );
      camera.position.lerp(cameraTarget, 1 - Math.exp(-delta * 12));
      lookAtTarget.set(
        cameraTarget.x - Math.sin(heading) * 24,
        cameraTarget.y - .8,
        cameraTarget.z - Math.cos(heading) * 24
      );
      camera.lookAt(lookAtTarget);
      if (crashing) camera.rotateZ(crashDirection * fallAmount * 1.15);
      renderer.render(scene, camera);
    }
  }

  animate();
}

createPortfolioGame();

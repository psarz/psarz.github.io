import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MotorcycleFactory } from '../src/motorcycle/MotorcycleFactory.js?v=186';
import { PhysicsDebugView } from '../src/physics/PhysicsDebugView.js?v=186';
import {
  loadProfile, saveProfile, updateProfile, resetProfile, replaceProfile
} from '../src/profile/ProfileStore.js?v=186';
import {
  isSignedIn, getCloudUser, register as cloudRegister, login as cloudLogin,
  logout as cloudLogout, fetchMyProfile, pushProfile, submitLap,
  fetchLeaderboard, checkHealth
} from '../src/cloud/CloudClient.js?v=186';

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

const MAX_SPEED_KMH = 350;
const START_SPEED_LIMIT_KMH = 350;
const SPEED_LIMIT_STEP_KMH = 10;
const SPEED_BURST_PER_LEVEL_KMH = 10;
const BASE_ACCELERATION_KMH_PER_SECOND = 210;
const ACCELERATION_STEP_KMH_PER_SECOND = 12;
const MAX_ACCELERATION_LEVEL = 5;
// Acceleration tapers as speed approaches the limit (like a real bike:
// violent off the line, gentle near top speed). At 0 km/h the bike gets
// the full rate; at the limit it gets ACCELERATION_MIN_FRACTION of it.
const ACCELERATION_MIN_FRACTION = .22;
const SCORE_PER_DIFFICULTY_LEVEL = 500;
const CURVE_PRESSURE_PER_LEVEL = .1;
const REPLAY_SLOW_MOTION_RATE = .75;
// Phase 1 persistence: the versioned profile (ProfileStore) is the
// single source of truth for best score/time, selected bike,
// settings and lifetime stats. Legacy loose keys are migrated on
// first load and then removed.
// Closed-loop race circuit (MotoGP-style plan): main straight with the
// start/finish line, hairpins and S-bends. One lap = one race; crossing
// the line after a full lap finishes the race.
const RACE_LENGTH_KM = 5.3;
const NPC_COUNT = 5;
const NPC_NAMES = ['V. Rossi', 'M. Marquez', 'J. Mir', 'F. Quartararo', 'P. Bagnaia'];
const NPC_STYLES = ['circuitRacer', 'streetfighter', 'adventureTourer', 'circuitRacer', 'streetfighter'];
const NPC_BASE_SPEEDS = [348, 342, 336, 330, 324]; // km/h cruise targets, pole first
const NPC_ACCELERATION = [150, 146, 142, 138, 134]; // km/h per second
const NPC_GRID_OFFSETS = [-3.4, 3.4, -3.4, 3.4, -3.4]; // lateral, staggered rows
const NPC_GRID_S = [-4, -4, -9.5, -9.5, -15]; // metres behind the start line
const COUNTDOWN_SECONDS = 3.2;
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

// The profile is loaded once at startup (migrating legacy keys on
// first run); these readers serve the in-memory copy.
const riderProfile = loadProfile();

function readBestScore() {
  return riderProfile.lifetime.bestScore;
}

function readBestTime() {
  return riderProfile.bestTime;
}

function formatRaceTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(1).padStart(4, '0')}`;
}

function readMotorcycleStyle() {
  return MOTORCYCLE_STYLES.find((style) => style.id === riderProfile.selectedBike)
    ?? MOTORCYCLE_STYLES[0];
}

// Rider's custom plate number wins over the bike style default.
function plateNumberFor(style) {
  return riderProfile.rider.number || style.number;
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

// --- Closed-loop circuit -------------------------------------------------
// Control points traced from the reference circuit plan (18 turns):
// start/finish (S) on the long top straight heading right, FL further
// along it, a tight right-hand kink (16-18) at the top-right, flowing
// esses down the right side (5-8), a long diagonal (9-13) to a tight
// bottom hairpin (11), then back up the left side through the
// top-left hairpin complex (1-4) onto the straight. The spline is
// sampled once into an arc-length table; everything (movement,
// ribbons, barriers, boards, map) reads from `trackPointAt(s)`.
const TRACK_CONTROL_POINTS = [
  // Start/finish straight (S -> FL), heading +X along the top.
  [-300, -320], [-180, -320], [-60, -320], [60, -320], [180, -320], [300, -320],
  // Top-right kink (16-18): flick right, then drop down the right side.
  [380, -300], [420, -250], [410, -190], [380, -140],
  // Right-side esses (5-8) flowing down.
  [360, -60], [385, 30], [360, 120], [330, 210],
  // Diagonal back straight (9-13) running down-left.
  [260, 300], [180, 380], [90, 460], [0, 540],
  // Bottom hairpin (11) and exit.
  [-90, 600], [-170, 610], [-230, 570], [-240, 500],
  // Left side climbing back up (14-15 area on the plan's left edge).
  [-260, 420], [-280, 340], [-300, 260],
  // Top-left hairpin complex (1-4): tight loop back onto the straight.
  [-330, 180], [-380, 110], [-400, 30], [-380, -60],
  [-330, -130], [-300, -200], [-320, -270]
].map(([x, z]) => new THREE.Vector3(x, 0, z));
// The traced plan is wider (X) than tall (Z) at unit scale; the
// world scale below is uniform, so the 3D circuit keeps true
// proportions. Only the minimap stretches axes (see trackMapPoint).

const trackCurve = new THREE.CatmullRomCurve3(TRACK_CONTROL_POINTS, true, 'catmullrom', .5);
const TRACK_SAMPLES = 1200;
const trackSamples = trackCurve.getSpacedPoints(TRACK_SAMPLES);
const trackCumulative = [0];
for (let index = 1; index <= TRACK_SAMPLES; index++) {
  trackCumulative.push(
    trackCumulative[index - 1] + trackSamples[index].distanceTo(trackSamples[index - 1])
  );
}
const SPLINE_LENGTH_M = trackCumulative[TRACK_SAMPLES];
// The control-point loop is ~2.6 km of spline at unit scale, but the
// world scrolls at true ground speed (km/h / 3.6), so the circuit is
// scaled to a genuine 5.3 km lap: lap times stay believable (~45-50s
// at race pace) while the background rushes past at real speed.
// RACE_LENGTH_M must be the SCALED total: wrapTrackS, the ribbons,
// barriers and the minimap all sample the scaled table by it.
const TRACK_WORLD_SCALE = (RACE_LENGTH_KM * 1000) / SPLINE_LENGTH_M;
trackSamples.forEach((point) => point.multiplyScalar(TRACK_WORLD_SCALE));
trackCumulative.forEach((value, index) => {
  trackCumulative[index] = value * TRACK_WORLD_SCALE;
});
const RACE_LENGTH_M = trackCumulative[TRACK_SAMPLES];

function wrapTrackS(s) {
  return ((s % RACE_LENGTH_M) + RACE_LENGTH_M) % RACE_LENGTH_M;
}

function trackPointAt(s) {
  const wrapped = wrapTrackS(s);
  let low = 0;
  let high = TRACK_SAMPLES;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (trackCumulative[mid + 1] < wrapped) low = mid + 1;
    else high = mid;
  }
  const index = Math.min(low, TRACK_SAMPLES - 1);
  const segmentLength = trackCumulative[index + 1] - trackCumulative[index] || 1;
  const amount = (wrapped - trackCumulative[index]) / segmentLength;
  const from = trackSamples[index];
  const to = trackSamples[index + 1];
  const x = THREE.MathUtils.lerp(from.x, to.x, amount);
  const z = THREE.MathUtils.lerp(from.z, to.z, amount);
  // Smooth the direction across neighbouring segments: the raw
  // per-segment heading is piecewise-constant (~2.2m steps), which
  // makes the bike yaw and the track normal snap at every sample
  // boundary in turns — visible as jitter. Blend the segment
  // direction with its neighbours (circular mean) for a continuous
  // heading/normal.
  const prev = trackSamples[(index - 1 + TRACK_SAMPLES) % TRACK_SAMPLES];
  const next = trackSamples[(index + 2) % TRACK_SAMPLES];
  let dx = (to.x - from.x) + (from.x - prev.x) * 0.5 + (next.x - to.x) * 0.5;
  let dz = (to.z - from.z) + (from.z - prev.z) * 0.5 + (next.z - to.z) * 0.5;
  const length = Math.hypot(dx, dz) || 1;
  dx /= length;
  dz /= length;
  return {
    x,
    z,
    // The motorcycle model faces local -Z, so yaw = atan2(-dx, -dz) points
    // the nose along travel. Normal is the model's local +X (right side).
    heading: Math.atan2(-dx, -dz),
    tangentX: dx,
    tangentZ: dz,
    normalX: -dz,
    normalZ: dx
  };
}

// Nearest centreline parameter for a world point (coarse-to-fine search
// over the arc-length table). Used to slope the gravel shoulder.
function nearestTrackS(x, z) {
  let bestS = 0;
  let bestDistance = Infinity;
  const coarseStep = RACE_LENGTH_M / 240;
  for (let s = 0; s < RACE_LENGTH_M; s += coarseStep) {
    const point = trackPointAt(s);
    const distance = (point.x - x) ** 2 + (point.z - z) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestS = s;
    }
  }
  let step = coarseStep;
  for (let pass = 0; pass < 3; pass++) {
    step /= 4;
    for (let candidate = bestS - step * 4; candidate <= bestS + step * 4; candidate += step) {
      const point = trackPointAt(candidate);
      const distance = (point.x - x) ** 2 + (point.z - z) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestS = candidate;
      }
    }
  }
  return wrapTrackS(bestS);
}

// Ground height under the bike: asphalt level on the track, sloping down
// the gravel shoulder, grass level beyond. The bike's ride height follows
// this so it never sinks into (or floats above) the verge.
function surfaceHeightAt(s, lateralOffset) {
  const distance = Math.abs(lateralOffset);
  if (distance <= 11) return -.065;
  if (distance >= 14.4) return -.15;
  const t = (distance - 11) / 3.4;
  return THREE.MathUtils.lerp(-.065, -.15, t * t * (3 - 2 * t));
}

function trackOffsetPosition(s, offset) {
  const point = trackPointAt(s);
  return {
    x: point.x + point.normalX * offset,
    z: point.z + point.normalZ * offset
  };
}

function trackHeadingAt(s) {
  return trackPointAt(s).heading;
}

// Signed curvature at s (positive = turning right). Used for lean and
// for the curve-pressure steering effect.
function trackCurvatureAt(s) {
  const ahead = trackPointAt(s + 6);
  const behind = trackPointAt(s - 6);
  let turn = ahead.heading - behind.heading;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  return turn / 12;
}

function createTrackRibbon(scene, width, offset, material, y) {
  const segments = TRACK_SAMPLES;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let index = 0; index <= segments; index++) {
    const s = index / segments * RACE_LENGTH_M;
    const left = trackOffsetPosition(s, offset - width / 2);
    const right = trackOffsetPosition(s, offset + width / 2);
    positions.push(left.x, y, left.z, right.x, y, right.z);
    uvs.push(0, s / 22.4, 1, s / 22.4);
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

function makeSignTexture(lines, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = options.width || 1024;
  canvas.height = options.height || 256;
  const context = canvas.getContext('2d');
  context.fillStyle = options.background || '#14181b';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = options.accent || '#ff6500';
  context.fillRect(0, 0, canvas.width, 14);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const lineHeight = canvas.height / (lines.length + 0.4);
  lines.forEach((line, index) => {
    context.fillStyle = index === 0 ? '#fff8e9' : 'rgba(255,248,233,.72)';
    context.font = `${index === 0 ? 900 : 700} ${index === 0 ? 92 : 54}px Arial, sans-serif`;
    context.fillText(line, canvas.width / 2, lineHeight * (index + 0.75));
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createStartLights(scene) {
  const group = new THREE.Group();
  const frame = makeMaterial(0x22262a, { metalness: .4, roughness: .5 });
  const housing = makeMaterial(0x14181b, { metalness: .3, roughness: .6 });
  box(group, [.5, 7.4, .5], [-12.6, 3.7, 0], frame);
  box(group, [.5, 7.4, .5], [12.6, 3.7, 0], frame);
  box(group, [26.4, .55, .55], [0, 7.35, 0], frame);
  box(group, [26.4, 1.5, .4], [0, 6.45, 0], housing);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(25.6, 1.3),
    new THREE.MeshBasicMaterial({ map: makeSignTexture(['BPS INTERNATIONAL CIRCUIT']) })
  );
  sign.position.set(0, 6.45, .21);
  group.add(sign);
  const lampOff = makeMaterial(0x2a2e30, { roughness: .4 });
  const lampRed = new THREE.MeshStandardMaterial({ color: 0x3a0d08, emissive: 0xff2a18, emissiveIntensity: 0, roughness: .35 });
  const lampGreen = new THREE.MeshStandardMaterial({ color: 0x0a2e16, emissive: 0x2aff66, emissiveIntensity: 0, roughness: .35 });
  const lamps = [];
  for (let index = 0; index < 5; index++) {
    const x = -4.8 + index * 2.4;
    const red = new THREE.Mesh(new THREE.SphereGeometry(.62, 20, 14), lampRed.clone());
    red.position.set(x, 6.45, .55);
    const green = new THREE.Mesh(new THREE.SphereGeometry(.62, 20, 14), lampGreen.clone());
    green.position.set(x, 6.45, .55);
    green.visible = false;
    group.add(red, green);
    lamps.push({ red, green });
  }
  const position = trackOffsetPosition(0, 0);
  group.position.set(position.x, 0, position.z);
  group.rotation.y = trackHeadingAt(0);
  // Nudge the start-lights gantry 3m ahead of the finish truss
  // so the two structures read as one start/finish line.
  group.translateZ(-3);
  scene.add(group);
  return {
    group,
    setState(state) {
      lamps.forEach((lamp) => {
        lamp.red.visible = state === 'red';
        lamp.green.visible = state === 'green';
        lamp.red.material.emissiveIntensity = state === 'red' ? 2.4 : 0;
        lamp.green.material.emissiveIntensity = state === 'green' ? 2.4 : 0;
      });
    }
  };
}

function createFinishGantry(scene) {
  // Redesigned real-race finish scene: light aluminium truss with
  // orange accent chords, a bordered FINISH banner (chequered
  // top/bottom borders, circuit name, illuminated strip), a
  // finish light panel that flashes green on crossing, chequered
  // marshal posts, tyre stacks, a framed chequered line with
  // painted FINISH text on the asphalt, and approach boards.
  // Sits on the s=0 line, just behind the start lights.
  const group = new THREE.Group();
  const truss = makeMaterial(0xd9dde2, { metalness: .55, roughness: .38 });
  const trussDark = makeMaterial(0x9aa1a8, { metalness: .6, roughness: .45 });
  const accent = makeMaterial(colors.orange, { roughness: .5 });
  const housingDark = makeMaterial(0x14181b, { metalness: .3, roughness: .6 });
  const span = 26.4;
  const columnX = 12.6;
  const topY = 8.4;

  // Lattice columns: four corner chords with X-bracing.
  [-columnX, columnX].forEach((x) => {
    const chordOffsets = [[-.32, -.32], [.32, -.32], [-.32, .32], [.32, .32]];
    chordOffsets.forEach(([dx, dz]) => {
      box(group, [.16, topY, .16], [x + dx, topY / 2, dz], truss);
    });
    for (let y = .8; y < topY - .4; y += 1.6) {
      box(group, [.8, .12, .12], [x, y, -.32], trussDark);
      box(group, [.8, .12, .12], [x, y, .32], trussDark);
      box(group, [.12, .12, .8], [x - .32, y, 0], trussDark);
      box(group, [.12, .12, .8], [x + .32, y, 0], trussDark);
      beam(group, [x - .32, y, -.32], [x + .32, y + 1.6, -.32], .045, trussDark, 6);
      beam(group, [x + .32, y, -.32], [x - .32, y + 1.6, -.32], .045, trussDark, 6);
    }
    // Concrete footing.
    box(group, [1.5, .5, 1.5], [x, .25, 0], makeMaterial(0x8f8c84, { roughness: .95 }));
  });

  // Lattice top beam: chords top/bottom with verticals + diagonals.
  box(group, [span, .18, .18], [0, topY, -.35], truss);
  box(group, [span, .18, .18], [0, topY, .35], truss);
  box(group, [span, .18, .18], [0, topY - 1.1, -.35], truss);
  box(group, [span, .18, .18], [0, topY - 1.1, .35], truss);
  for (let x = -columnX; x <= columnX; x += 2.2) {
    box(group, [.12, 1.1, .12], [x, topY - .55, -.35], trussDark);
    box(group, [.12, 1.1, .12], [x, topY - .55, .35], trussDark);
    beam(group, [x, topY - 1.1, -.35], [x + 2.2, topY, -.35], .04, trussDark, 6);
  }

  // Banner housing with bordered FINISH sign on both faces, both
  // bright orange (like real sponsor gantries) so the line reads
  // from either direction.
  box(group, [span - .8, 2.5, .5], [0, topY - 2.5, 0], housingDark);
  const finishTexture = makeFinishBannerTexture(true);
  [-1, 1].forEach((side) => {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(span - 1.6, 2.3),
      new THREE.MeshBasicMaterial({ map: finishTexture, side: THREE.DoubleSide })
    );
    sign.position.set(0, topY - 2.5, side * .35);
    if (side < 0) sign.rotation.y = Math.PI;
    group.add(sign);
  });

  // Illuminated strip under the banner (both faces): a thin
  // emissive bar that reads as LED lighting from down the straight.
  const stripMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff3d6, emissive: 0xffdf9e, emissiveIntensity: 1.6, roughness: .4
  });
  [-1, 1].forEach((side) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(span - 1.2, .14, .06), stripMaterial);
    strip.position.set(0, topY - 3.85, side * .28);
    group.add(strip);
  });
  box(group, [span - .8, .18, .52], [0, topY - 4.05, 0], accent);

  // Sponsor boards on the column faces.
  const sponsorTexture = makeSignTexture(['BPS'], { width: 256, height: 256 });
  [-columnX, columnX].forEach((x) => {
    [-1, 1].forEach((side) => {
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 1.1),
        new THREE.MeshBasicMaterial({ map: sponsorTexture })
      );
      board.position.set(x, 3.4, side * .42);
      if (side < 0) board.rotation.y = Math.PI;
      group.add(board);
    });
  });

  // Floodlight heads under the beam ends.
  const lampHousing = makeMaterial(0x14181b, { metalness: .4, roughness: .5 });
  const lampLens = new THREE.MeshStandardMaterial({
    color: 0xfff6dd, emissive: 0xffedb8, emissiveIntensity: .8, roughness: .3
  });
  [-9, -4.5, 4.5, 9].forEach((x) => {
    box(group, [.7, .35, .3], [x, topY - 1.35, 0], lampHousing);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(.58, .24), lampLens);
    lens.position.set(x, topY - 1.42, .16);
    lens.rotation.x = .5;
    group.add(lens);
  });

  // Finish light panel: a row of lamps on the approach face that
  // flash green when the player crosses (setFinishLight below).
  const panelLamps = [];
  const panelRed = new THREE.MeshStandardMaterial({ color: 0x3a0d08, emissive: 0xff2a18, emissiveIntensity: .15, roughness: .35 });
  const panelGreen = new THREE.MeshStandardMaterial({ color: 0x0a2e16, emissive: 0x2aff66, emissiveIntensity: 0, roughness: .35 });
  box(group, [7.2, .9, .18], [0, topY - 4.75, .3], housingDark);
  for (let index = 0; index < 5; index++) {
    const x = -2.8 + index * 1.4;
    const red = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), panelRed.clone());
    red.position.set(x, topY - 4.75, .42);
    const green = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), panelGreen.clone());
    green.position.set(x, topY - 4.75, .42);
    green.visible = false;
    group.add(red, green);
    panelLamps.push({ red, green });
  }

  const position = trackOffsetPosition(0, 0);
  group.position.set(position.x, 0, position.z);
  group.rotation.y = trackHeadingAt(0);
  scene.add(group);

  // Chequered marshal posts flanking the line (both sides).
  const postTexture = makeCheckerTexture(64, 256, 4, 16);
  [-13.8, 13.8].forEach((x) => {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(.5, 3.2, .5),
      new THREE.MeshStandardMaterial({ map: postTexture, roughness: .7 })
    );
    post.position.set(x, 1.6, 0);
    post.castShadow = true;
    group.add(post);
    box(group, [.9, .25, .9], [x, .12, 0], makeMaterial(0x8f8c84, { roughness: .95 }));
  });

  // Tyre stacks just outside the columns.
  const tyreMaterial = makeMaterial(0x1b1d1f, { roughness: .95 });
  const tyrePaint = makeMaterial(0xd8d5cc, { roughness: .8 });
  [-15.2, 15.2].forEach((x) => {
    for (let level = 0; level < 3; level++) {
      const tyre = new THREE.Mesh(
        new THREE.TorusGeometry(.55, .22, 10, 20),
        level === 1 ? tyrePaint : tyreMaterial
      );
      tyre.rotation.x = Math.PI / 2;
      tyre.position.set(x, .28 + level * .44, 0);
      tyre.castShadow = true;
      group.add(tyre);
    }
  });

  // Timing loop: dark strip across the asphalt at the line.
  const loop = new THREE.Mesh(
    new THREE.PlaneGeometry(22, .5),
    new THREE.MeshStandardMaterial({ color: 0x1c1f22, roughness: .9 })
  );
  loop.rotation.x = -Math.PI / 2;
  loop.rotation.z = -trackHeadingAt(0);
  loop.position.set(position.x, -.045, position.z);
  loop.receiveShadow = true;
  scene.add(loop);

  // Approach boards: FINISH markers 100m and 50m before the line
  // so the finish is visible well down the straight.
  const approachTexture = makeSignTexture(['FINISH'], { width: 512, height: 192, background: '#ff6500', accent: '#14181b' });
  [-100, -50].forEach((distance) => {
    [-13.5, 13.5].forEach((offset) => {
      const boardGroup = new THREE.Group();
      const boardPosition = trackOffsetPosition(distance, offset);
      boardGroup.position.set(boardPosition.x, 0, boardPosition.z);
      boardGroup.rotation.y = trackHeadingAt(distance);
      box(boardGroup, [.18, 2.2, .18], [-1.1, 1.1, 0], trussDark);
      box(boardGroup, [.18, 2.2, .18], [1.1, 1.1, 0], trussDark);
      box(boardGroup, [2.8, 1.05, .12], [0, 2.2, 0], housingDark);
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, .9),
        new THREE.MeshBasicMaterial({ map: approachTexture })
      );
      face.position.set(0, 2.2, -.07);
      face.rotation.y = Math.PI;
      boardGroup.add(face);
      scene.add(boardGroup);
    });
  });

  return {
    group,
    setFinishLight(on) {
      panelLamps.forEach((lamp) => {
        lamp.red.visible = !on;
        lamp.green.visible = on;
        lamp.green.material.emissiveIntensity = on ? 2.6 : 0;
      });
    }
  };
}

// Bordered FINISH banner texture: chequered top/bottom borders,
// big FINISH word, circuit name below. Approach face is bright
// orange; the back face is dark.
function makeFinishBannerTexture(bright) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = bright ? '#ff6500' : '#14181b';
  context.fillRect(0, 0, canvas.width, canvas.height);
  // Chequered borders top and bottom.
  const cell = 32;
  for (let column = 0; column < canvas.width / cell; column++) {
    context.fillStyle = column % 2 ? '#14181b' : '#f4f3ef';
    context.fillRect(column * cell, 0, cell, cell);
    context.fillStyle = column % 2 ? '#f4f3ef' : '#14181b';
    context.fillRect(column * cell, canvas.height - cell, cell, cell);
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = bright ? '#14181b' : '#fff8e9';
  context.font = '900 104px Arial, sans-serif';
  context.fillText('FINISH', canvas.width / 2, canvas.height / 2 - 18);
  context.fillStyle = bright ? 'rgba(20,24,27,.75)' : 'rgba(255,248,233,.72)';
  context.font = '700 40px Arial, sans-serif';
  context.fillText('BPS INTERNATIONAL CIRCUIT · 5.3 KM', canvas.width / 2, canvas.height / 2 + 52);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Small chequered canvas texture (columns x rows of squares).
function makeCheckerTexture(width, height, columns, rows) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const cellW = width / columns;
  const cellH = height / rows;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      context.fillStyle = (row + column) % 2 ? '#14181b' : '#f4f3ef';
      context.fillRect(column * cellW, row * cellH, cellW, cellH);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCheckeredLine(scene, s) {
  // Framed chequered finish line: white border frame around the
  // chequer field, plus painted FINISH text on the asphalt just
  // before the line so riders read it at speed.
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#f4f3ef';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const innerX = 16;
  const innerY = 16;
  const innerW = canvas.width - innerX * 2;
  const innerH = canvas.height - innerY * 2;
  const columns = 16;
  const rows = 3;
  const cellW = innerW / columns;
  const cellH = innerH / rows;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      context.fillStyle = (row + column) % 2 ? '#14181b' : '#f4f3ef';
      context.fillRect(innerX + column * cellW, innerY + row * cellH, cellW, cellH);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 3),
    new THREE.MeshStandardMaterial({ map: texture, roughness: .85 })
  );
  mesh.rotation.x = -Math.PI / 2;
  const position = trackOffsetPosition(s, 0);
  mesh.position.set(position.x, -.02, position.z);
  mesh.rotation.z = -trackHeadingAt(s);
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Painted FINISH text 12m before the line, readable to riders.
  const textCanvas = document.createElement('canvas');
  textCanvas.width = 1024;
  textCanvas.height = 256;
  const textContext = textCanvas.getContext('2d');
  textContext.clearRect(0, 0, textCanvas.width, textCanvas.height);
  textContext.fillStyle = 'rgba(244,243,239,.92)';
  textContext.font = '900 170px Arial, sans-serif';
  textContext.textAlign = 'center';
  textContext.textBaseline = 'middle';
  textContext.fillText('FINISH', textCanvas.width / 2, textCanvas.height / 2);
  const textTexture = new THREE.CanvasTexture(textCanvas);
  textTexture.colorSpace = THREE.SRGBColorSpace;
  textTexture.anisotropy = 4;
  // Bake the flat orientation into the geometry, then yaw only:
  // Euler rotation.x + rotation.z mirrored the text for riders.
  // With the baked rotation the texture top points along local
  // -Z, and yaw = heading puts that along travel, so approaching
  // riders read FINISH upright.
  const textGeometry = new THREE.PlaneGeometry(16, 4);
  textGeometry.rotateX(-Math.PI / 2);
  const textMesh = new THREE.Mesh(
    textGeometry,
    new THREE.MeshBasicMaterial({ map: textTexture, transparent: true, opacity: .9 })
  );
  const textPosition = trackOffsetPosition(s - 12, 0);
  textMesh.position.set(textPosition.x, -.015, textPosition.z);
  textMesh.rotation.y = trackHeadingAt(s - 12);
  scene.add(textMesh);
  return mesh;
}

function createGridSlots(scene) {
  const slotMaterial = makeMaterial(0xf4f3ef, { roughness: .8 });
  const group = new THREE.Group();
  for (let row = 0; row < 3; row++) {
    const s = -4 - row * 5.5;
    [-3.4, 3.4].forEach((offset) => {
      const position = trackOffsetPosition(s, offset);
      const slot = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.4), slotMaterial);
      slot.rotation.x = -Math.PI / 2;
      slot.rotation.z = -trackHeadingAt(s);
      slot.position.set(position.x, -.015, position.z);
      slot.receiveShadow = true;
      group.add(slot);
    });
  }
  scene.add(group);
  return group;
}

function createPitComplex(scene) {
  const group = new THREE.Group();
  const concrete = makeMaterial(0xb7b5ad, { flatShading: true });
  const darkGlass = makeMaterial(0x53616a, { metalness: .14, roughness: .3 });
  const doorMaterial = makeMaterial(0x34383a, { roughness: .78 });
  const accent = makeMaterial(colors.orange, { roughness: .55 });
  const roofMaterial = makeMaterial(0x35383a, { roughness: .7 });

  // Pit building with five garage bays facing the track.
  box(group, [13, 6.4, 46], [0, 3.2, 0], concrete);
  box(group, [13.8, .4, 47], [0, 6.6, 0], roofMaterial);
  box(group, [13.2, .22, 46.4], [0, 6.05, 0], accent);
  for (let bay = 0; bay < 5; bay++) {
    const z = -18 + bay * 9;
    box(group, [.16, 3.4, 6.4], [6.55, 1.9, z], doorMaterial);
    box(group, [.18, .18, 6.5], [6.6, 3.75, z], accent);
    box(group, [.12, 1.4, 6.4], [6.58, 4.9, z], darkGlass);
  }
  const pitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 2.2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture(['PIT LANE', 'BPS INTERNATIONAL CIRCUIT']) })
  );
  pitSign.position.set(6.62, 5.9, 0);
  pitSign.rotation.y = Math.PI / 2;
  group.add(pitSign);

  // Pit wall between the building and the track.
  box(group, [.5, 1.05, 52], [8.6, .52, 0], concrete);
  box(group, [.62, .14, 52], [8.6, 1.1, 0], accent);

  // Pit lane apron.
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 52), makeMaterial(0x8f8d85, { roughness: .95 }));
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(10.6, -.045, 0);
  apron.receiveShadow = true;
  group.add(apron);

  // Grandstand opposite the pits.
  const stand = new THREE.Group();
  stand.position.set(-26, 0, 0);
  const standMaterial = makeMaterial(0x9aa0a4, { flatShading: true });
  for (let tier = 0; tier < 6; tier++) {
    box(stand, [3.2, .5, 44], [tier * 1.15, 1.1 + tier * .85, 0], standMaterial);
  }
  box(stand, [8.6, .3, 45], [2.9, 7.1, 0], roofMaterial);
  [-20, 20].forEach((z) => box(stand, [.5, 7.1, .5], [5.6, 3.55, z], roofMaterial));
  const seatColors = [0xff6500, 0x2b6cb0, 0xe8e8e2, 0xc53026];
  for (let tier = 0; tier < 6; tier++) {
    for (let seat = 0; seat < 22; seat++) {
      box(stand, [.55, .5, .8], [tier * 1.15, 1.55 + tier * .85, -20 + seat * 1.9],
        makeMaterial(seatColors[(tier + seat) % seatColors.length], { roughness: .8 }));
    }
  }
  const standSign = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture(['GRANDSTAND', 'BPS INTERNATIONAL CIRCUIT']) })
  );
  standSign.position.set(6.4, 6.4, 0);
  standSign.rotation.y = Math.PI / 2;
  stand.add(standSign);
  group.add(stand);

  // Floodlight masts around the start/finish straight.
  const mastMaterial = makeMaterial(0x3a3f42, { metalness: .5, roughness: .5 });
  const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xd8dde2, emissive: 0xfff2cf, emissiveIntensity: .35, roughness: .4 });
  [[-16, -34], [16, -34], [-16, 34], [16, 34]].forEach(([x, z]) => {
    const mast = new THREE.Group();
    mast.position.set(x, 0, z);
    box(mast, [.45, 13, .45], [0, 6.5, 0], mastMaterial);
    box(mast, [3.4, 1.1, .3], [0, 13.2, 0], mastMaterial);
    for (let lamp = 0; lamp < 4; lamp++) {
      box(mast, [.62, .62, .18], [-1.2 + lamp * .8, 13.2, .22], lampMaterial);
    }
    mast.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(mast);
  });

  const position = trackOffsetPosition(-6, -30);
  group.position.set(position.x, 0, position.z);
  group.rotation.y = trackHeadingAt(-6);
  scene.add(group);
  return group;
}

function createTrackBarriers(scene) {
  const group = new THREE.Group();
  const barrierMaterial = makeMaterial(0xd8d5cc, { roughness: .8 });
  const accentMaterial = makeMaterial(colors.orange, { roughness: .6 });
  const postMaterial = makeMaterial(0x6b7073, { metalness: .5, roughness: .5 });
  const barrierLength = 6;
  const barrierCount = Math.ceil(RACE_LENGTH_M / barrierLength);
  const railGeometry = new THREE.BoxGeometry(.18, .42, barrierLength);
  const postGeometry = new THREE.BoxGeometry(.16, .85, .16);
  const rails = new THREE.InstancedMesh(railGeometry, barrierMaterial, barrierCount * 2);
  const posts = new THREE.InstancedMesh(postGeometry, postMaterial, barrierCount * 2);
  const instance = new THREE.Object3D();
  // Registry of breakable segments (world pos + original matrices) so a
  // crash slide can shatter the fence pieces it reaches.
  const segments = [];
  let index = 0;
  for (let i = 0; i < barrierCount; i++) {
    const s = (i + .5) * barrierLength;
    [-15.5, 15.5].forEach((offset) => {
      const position = trackOffsetPosition(s, offset);
      instance.position.set(position.x, .72, position.z);
      instance.rotation.set(0, trackHeadingAt(s), 0);
      instance.updateMatrix();
      rails.setMatrixAt(index, instance.matrix);
      const railMatrix = instance.matrix.clone();
      instance.position.y = .42;
      instance.updateMatrix();
      posts.setMatrixAt(index, instance.matrix);
      segments.push({
        index,
        x: position.x,
        z: position.z,
        s,
        offset,
        railMatrix,
        postMatrix: instance.matrix.clone(),
        broken: false
      });
      index++;
    });
  }
  rails.instanceMatrix.needsUpdate = true;
  posts.instanceMatrix.needsUpdate = true;
  rails.castShadow = true;
  group.add(rails, posts);

  // Orange marker boards every 200 m so riders can judge braking points.
  for (let distance = 200; distance < RACE_LENGTH_M; distance += 200) {
    [-14.2, 14.2].forEach((offset) => {
      const position = trackOffsetPosition(distance, offset);
      const board = new THREE.Group();
      board.position.set(position.x, 0, position.z);
      board.rotation.y = trackHeadingAt(distance) + (offset < 0 ? Math.PI / 2 : -Math.PI / 2);
      box(board, [.14, 1.5, .14], [0, .75, 0], postMaterial);
      box(board, [1.5, 1, .1], [0, 1.7, 0], accentMaterial);
      group.add(board);
    });
  }
  scene.add(group);

  const hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  return {
    group,
    segments,
    breakSegment(segment) {
      if (segment.broken) return;
      segment.broken = true;
      rails.setMatrixAt(segment.index, hiddenMatrix);
      posts.setMatrixAt(segment.index, hiddenMatrix);
      rails.instanceMatrix.needsUpdate = true;
      posts.instanceMatrix.needsUpdate = true;
    },
    restoreAll() {
      segments.forEach((segment) => {
        segment.broken = false;
        rails.setMatrixAt(segment.index, segment.railMatrix);
        posts.setMatrixAt(segment.index, segment.postMatrix);
      });
      rails.instanceMatrix.needsUpdate = true;
      posts.instanceMatrix.needsUpdate = true;
    }
  };
}

function setDashboardSpeed(motorcycle, speed, speedLimit = MAX_SPEED_KMH) {
  motorcycle?.setDashboardSpeed(speed, speedLimit);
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

function createAvatar(scene, styleId = 'streetfighter', existingGroup = null) {
  const group = existingGroup || new THREE.Group();
  if (!existingGroup) {
    group.position.set(0, 0, 12);
    scene.add(group);
  }

  const motorcycle = MotorcycleFactory.create(group, styleId);
  const bike = motorcycle.root;
  // On-track cockpit: no rider at all — just the motorcycle, bars and dash.
  // (External shots bring the rider back via setCameraMode.)
  motorcycle.rider.visible = false;
  motorcycle.head.visible = false;
  motorcycle.firstPersonHands.visible = false;

  // The factory's instrument-display is the live dash (ADV tablet sits
  // high under the windscreen; the others sit at the triple clamp).
  setDashboardSpeed(motorcycle, 0, START_SPEED_LIMIT_KMH);

  const numberPlateCanvas = document.createElement('canvas');
  numberPlateCanvas.width = 256;
  numberPlateCanvas.height = 128;
  const plateContext = numberPlateCanvas.getContext('2d');
  const numberPlateTexture = new THREE.CanvasTexture(numberPlateCanvas);
  numberPlateTexture.colorSpace = THREE.SRGBColorSpace;
  const numberPlateMaterial = new THREE.MeshBasicMaterial({
    map: numberPlateTexture,
    side: THREE.DoubleSide
  });
  [-1, 1].forEach((side) => {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.38, .2), numberPlateMaterial);
    plate.name = `number-plate-${side}`;
    plate.position.set(side * .36, .68, -.75);
    plate.rotation.y = side * Math.PI / 2;
    bike.add(plate);
  });

  return {
    group,
    bike,
    motorcycle,
    body: motorcycle.rider,
    head: motorcycle.head,
    dashboard: motorcycle.dashboard,
    wheels: [motorcycle.rearWheel, motorcycle.frontWheel],
    numberPlate: { context: plateContext, texture: numberPlateTexture }
  };
}

function makeGrassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#5d6b3f';
  context.fillRect(0, 0, 256, 256);
  // Mow stripes.
  for (let stripe = 0; stripe < 4; stripe++) {
    if (stripe % 2 === 0) continue;
    context.fillStyle = 'rgba(255,255,240,.07)';
    context.fillRect(stripe * 64, 0, 64, 256);
  }
  // Blade noise.
  let seed = 424243;
  for (let blade = 0; blade < 9000; blade++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % 256;
    seed = (seed * 16807) % 2147483647;
    const y = seed % 256;
    seed = (seed * 16807) % 2147483647;
    const shade = seed % 3;
    context.fillStyle = shade === 0 ? 'rgba(30,42,18,.5)' : shade === 1 ? 'rgba(140,160,90,.45)' : 'rgba(90,105,55,.5)';
    context.fillRect(x, y, 1, 2 + (seed % 3));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(90, 90);
  texture.anisotropy = 4;
  return texture;
}

function makeGravelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#8a8378';
  context.fillRect(0, 0, 256, 256);
  let seed = 987654;
  for (let stone = 0; stone < 2600; stone++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % 256;
    seed = (seed * 16807) % 2147483647;
    const y = seed % 256;
    seed = (seed * 16807) % 2147483647;
    const r = 1 + (seed % 3);
    const tones = ['#6f6a60', '#9a9488', '#7d776c', '#a8a294'];
    context.fillStyle = tones[seed % tones.length];
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 1);
  texture.anisotropy = 4;
  return texture;
}

function createWorld(scene) {
  // Closed-loop circuit: textured grass covers the whole loop footprint.
  const grassTexture = makeGrassTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2200, 2200),
    new THREE.MeshStandardMaterial({ map: grassTexture, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -.15, 150);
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
  asphaltTexture.repeat.set(4, 1);
  const asphalt = new THREE.MeshStandardMaterial({ map: asphaltTexture, roughness: .96, side: THREE.DoubleSide });
  const whiteLine = makeMaterial(0xf4f3ef, { roughness: .72, side: THREE.DoubleSide });
  const turquoiseRunOff = makeMaterial(0x35b9aa, { roughness: 1, side: THREE.DoubleSide });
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
  curbTexture.repeat.set(1, 1);
  const curbMaterial = new THREE.MeshStandardMaterial({
    map: curbTexture,
    roughness: .85,
    side: THREE.DoubleSide
  });

  createTrackRibbon(scene, 22, 0, asphalt, -.065);
  // Gravel shoulder sloping from the asphalt edge down to the grass, so
  // the verge reads as one continuous surface instead of a hard step.
  const gravelMaterial = new THREE.MeshStandardMaterial({
    map: makeGravelTexture(),
    roughness: 1,
    side: THREE.DoubleSide
  });
  [-1, 1].forEach((side) => {
    const shoulder = createTrackRibbon(scene, 3.4, side * 12.7, gravelMaterial, -.1);
    shoulder.geometry = shoulder.geometry.clone();
    const positions = shoulder.geometry.getAttribute('position');
    for (let vertex = 0; vertex < positions.count; vertex++) {
      const x = positions.getX(vertex);
      const z = positions.getZ(vertex);
      const point = trackPointAt(nearestTrackS(x, z));
      const lateral = (x - point.x) * point.normalX + (z - point.z) * point.normalZ;
      const edgeDistance = Math.abs(Math.abs(lateral) - 11);
      const t = THREE.MathUtils.clamp(edgeDistance / 3.4, 0, 1);
      positions.setY(vertex, THREE.MathUtils.lerp(-.065, -.15, t * t * (3 - 2 * t)));
    }
    positions.needsUpdate = true;
    shoulder.geometry.computeVertexNormals();
  });
  createTrackRibbon(scene, .12, -10.8, whiteLine, -.025);
  createTrackRibbon(scene, .12, 10.8, whiteLine, -.025);
  [-11, 11].forEach((offset) => {
    createTrackRibbon(scene, .9, offset, curbMaterial, -.006);
  });

  // Race infrastructure: start lights gantry + finish gantry on
  // the same s=0 line (start lights just ahead of the finish
  // truss), grid slots, chequered line, pit complex and barriers.
  const startLights = createStartLights(scene);
  const finishGantry = createFinishGantry(scene);
  createCheckeredLine(scene, 0);
  createGridSlots(scene);
  createPitComplex(scene);
  const barriers = createTrackBarriers(scene);

  const ridgePeriod = 180;
  const ridgeOffsets = [-150, -110, 110, 150];
  const ridgeColumns = ridgeOffsets.length;
  const ridgeRows = Math.ceil(RACE_LENGTH_M / ridgePeriod);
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
  // The circuit folds back on itself, so a ridge placed 110-150m
  // from one straight can land right on another part of the track.
  // Check each ridge against the nearest centreline point and
  // shrink/hide any that intrude on the circuit (asphalt half-width
  // 11m + barrier margin; ridge footprint radius ~scale.x).
  const ridgeClearanceM = 26;
  for (let row = 0; row < ridgeRows; row++) {
    const s = row * ridgePeriod;
    for (let column = 0; column < ridgeColumns; column++) {
      const index = row * ridgeColumns + column;
      const position = trackOffsetPosition(s, ridgeOffsets[column]);
      const scaleX = 24 + (column % 3) * 6;
      const scaleY = 13 + (column % 4) * 3;
      const nearestS = nearestTrackS(position.x, position.z);
      const nearestPoint = trackPointAt(nearestS);
      const nearestDistance = Math.hypot(nearestPoint.x - position.x, nearestPoint.z - position.z);
      const intrusion = nearestDistance - ridgeClearanceM;
      if (intrusion <= 0) {
        // On (or under) the track: hide the instance entirely.
        instance.position.set(position.x, -60, position.z);
        instance.scale.set(0.001, 0.001, 0.001);
      } else {
        // Shrink so the footprint edge stays clear of the circuit.
        const fit = Math.min(1, intrusion / scaleX);
        instance.position.set(position.x, 7 + (column % 3) * 2, position.z);
        instance.scale.set(scaleX * fit, scaleY * fit, 12 * fit);
      }
      instance.rotation.set(0, trackHeadingAt(s), 0);
      instance.updateMatrix();
      ridges.setMatrixAt(index, instance.matrix);
      ridges.setColorAt(index, ridgePalette[(row + column) % ridgePalette.length]);
    }
  }
  ridges.instanceMatrix.needsUpdate = true;
  ridges.instanceColor.needsUpdate = true;
  scene.add(ridges);

  return { startLights, barriers, finishGantry };
}

// Visible viewport size: visualViewport tracks mobile URL-bar collapse,
// so the canvas never ends up taller than the screen the player sees.
function getViewportSize() {
  const viewport = window.visualViewport;
  return {
    width: Math.round(viewport?.width || window.innerWidth),
    height: Math.round(viewport?.height || window.innerHeight)
  };
}

// Cap pixel ratio so 3x phones don't pay for 9x the pixels; 1.5 keeps
// the 3D scene smooth while text/HUD (DOM) stays crisp.
function getPixelRatioCap() {
  return Math.min(window.devicePixelRatio || 1, 1.5);
}

// Wider FOV on narrow/portrait screens so the bike and track edges stay
// in frame instead of being cropped by the aspect ratio.
function getCameraFov(width, height) {
  const aspect = width / Math.max(height, 1);
  if (aspect < 0.8) return 88;
  if (aspect < 1.1) return 82;
  return 76;
}

export function createPortfolioGame() {
  const canvas = document.querySelector('#game-canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    console.error('Unable to initialize the portfolio game renderer.', error);
    document.querySelector('#welcome-title').textContent = 'This browser cannot start the race.';
    document.querySelector('#open-garage-button').disabled = true;
    return;
  }

  const initialViewport = getViewportSize();
  renderer.setPixelRatio(getPixelRatioCap());
  renderer.setSize(initialViewport.width, initialViewport.height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Image-based lighting so paint, chrome, gold forks and rubber read as
  // real materials instead of flat toy plastic.
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const environmentTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb9d1da);
  scene.environment = environmentTexture;
  scene.environmentIntensity = 0.55;
  scene.fog = new THREE.Fog(0xb9d1da, 86, 165);

  const camera = new THREE.PerspectiveCamera(
    getCameraFov(initialViewport.width, initialViewport.height),
    initialViewport.width / initialViewport.height,
    .05,
    160
  );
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
  scene.add(sunLight.target);
  // The light follows the rider around the loop so shadows stay crisp
  // everywhere (updated per frame in animate()).

  const { startLights, barriers, finishGantry } = createWorld(scene);

  let selectedMotorcycleStyle = readMotorcycleStyle();
  let motorcyclePhysics = null;
  let physicsDebugView = null;
  let physicsInitializationStarted = false;
  let physicsBuildId = 0;
  const physicsDebugRequested = new URLSearchParams(window.location.search).get('physicsDebug') === '1';
  const avatar = createAvatar(scene, selectedMotorcycleStyle.id);
  // Player progress along the loop (metres from the start line, unwrapped
  // so a full lap reads RACE_LENGTH_M). Lateral offset is signed distance
  // from the centreline (positive = right of travel direction).
  let playerS = 0;
  {
    const start = trackPointAt(0);
    avatar.group.position.set(start.x, 0, start.z);
    avatar.group.rotation.y = start.heading;
  }

  // Rival riders: full factory motorcycles with simple track-following AI.
  // They share the player's sine track, each with its own pace, line and
  // overtaking behaviour. No physics bodies — arcade transforms only.
  const npcRacers = NPC_NAMES.map((name, index) => {
    const group = new THREE.Group();
    scene.add(group);
    const motorcycle = MotorcycleFactory.create(group, NPC_STYLES[index]);
    motorcycle.rider.visible = true;
    motorcycle.head.visible = true;
    motorcycle.firstPersonHands.visible = false;
    const racer = {
      name,
      group,
      motorcycle,
      bike: motorcycle.root,
      wheels: [motorcycle.rearWheel, motorcycle.frontWheel],
      speedKmh: 0,
      s: NPC_GRID_S[index],
      lateralOffset: NPC_GRID_OFFSETS[index],
      targetOffset: NPC_GRID_OFFSETS[index],
      cruiseSpeedKmh: NPC_BASE_SPEEDS[index],
      accelerationKmhPerSecond: NPC_ACCELERATION[index],
      finished: false,
      finishTime: null,
      weavePhase: Math.random() * Math.PI * 2,
      weaveSpeed: .25 + Math.random() * 2,
      weaveAmplitude: 1.2 + Math.random() * 1.6,
      reactionDelay: .15 + index * .12
    };
    const gridPoint = trackPointAt(racer.s);
    group.position.set(
      gridPoint.x + gridPoint.normalX * racer.lateralOffset,
      0,
      gridPoint.z + gridPoint.normalZ * racer.lateralOffset
    );
    group.rotation.y = gridPoint.heading;
    return racer;
  });
  const advertisementBoards = Array.from({ length: 4 }, () => createAdvertisementBoard(scene));
  const bikeViewerScene = new THREE.Scene();
  bikeViewerScene.background = new THREE.Color(0x15191d);
  bikeViewerScene.environment = environmentTexture;
  bikeViewerScene.environmentIntensity = 0.9;
  bikeViewerScene.add(new THREE.HemisphereLight(0xe5edf2, 0x34383b, 1.2));
  const viewerKeyLight = new THREE.DirectionalLight(0xffead2, 3.2);
  viewerKeyLight.position.set(-4, 7, 5);
  viewerKeyLight.castShadow = true;
  bikeViewerScene.add(viewerKeyLight);
  const viewerRimLight = new THREE.DirectionalLight(0xff6500, 1.7);
  viewerRimLight.position.set(4, 3, -5);
  bikeViewerScene.add(viewerRimLight);
  const viewerFillLight = new THREE.DirectionalLight(0xc7e1ed, 1.25);
  viewerFillLight.position.set(5, 4, 4);
  bikeViewerScene.add(viewerFillLight);
  const viewerTopLight = new THREE.DirectionalLight(0xffffff, 1.1);
  viewerTopLight.position.set(0, 7, 0);
  bikeViewerScene.add(viewerTopLight);
  const viewerPlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.15, .16, 64),
    makeMaterial(0x292d31, { metalness: .48, roughness: .42 })
  );
  viewerPlatform.position.set(0, -.08, 0);
  viewerPlatform.receiveShadow = true;
  bikeViewerScene.add(viewerPlatform);
  // Showroom row: all three motorcycles parked side by side. The
  // spotlighted bike is fully lit; the others are dimmed to ghosts.
  // Arrow keys (or the ‹ › buttons / swipe) move the spotlight.
  const VIEWER_BIKE_SPACING = 3.1;
  const viewerAvatars = MOTORCYCLE_STYLES.map((style, index) => {
    const avatarModel = createAvatar(bikeViewerScene, style.id);
    avatarModel.group.position.set((index - 1) * VIEWER_BIKE_SPACING, 0, 0);
    avatarModel.group.rotation.y = Math.PI / 2 + .38;
    // 360° viewer shows the motorcycles on their own — no rider.
    avatarModel.body.visible = false;
    avatarModel.head.visible = false;
    avatarModel.bike.getObjectByName('firstPersonHands').visible = false;
    const { context, texture } = avatarModel.numberPlate;
    const plateNumber = plateNumberFor(style);
    context.fillStyle = '#171a1c';
    context.fillRect(0, 0, 256, 128);
    context.fillStyle = `#${style.primary.toString(16).padStart(6, '0')}`;
    context.fillRect(0, 0, 256, 12);
    context.fillStyle = '#ffffff';
    context.font = `900 ${plateNumber.length > 3 ? 62 : 76}px system-ui, sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(plateNumber, 128, 74);
    texture.needsUpdate = true;
    const materials = new Set();
    avatarModel.bike.traverse((object) => {
      if (object.isMesh && object.material) materials.add(object.material);
    });
    return { style, avatar: avatarModel, materials: [...materials], dim: 1 };
  });
  const viewerAvatar = viewerAvatars[0].avatar;
  let viewerBike = viewerAvatar.bike;
  let viewerSpotlightIndex = Math.max(
    0,
    MOTORCYCLE_STYLES.findIndex((style) => style.id === selectedMotorcycleStyle.id)
  );
  let viewerSpotlightX = (viewerSpotlightIndex - 1) * VIEWER_BIKE_SPACING;

  function setViewerSpotlight(index, announce = false) {
    const wrapped = ((index % MOTORCYCLE_STYLES.length) + MOTORCYCLE_STYLES.length) % MOTORCYCLE_STYLES.length;
    viewerSpotlightIndex = wrapped;
    viewerSpotlightX = (wrapped - 1) * VIEWER_BIKE_SPACING;
    const style = MOTORCYCLE_STYLES[wrapped];
    if (style.id !== selectedMotorcycleStyle.id) applyMotorcycleStyle(style, announce);
  }

  function updateViewerShowroom(delta) {
    viewerAvatars.forEach((entry, index) => {
      const target = index === viewerSpotlightIndex ? 1 : 0.16;
      entry.dim = THREE.MathUtils.damp(entry.dim, target, 6, delta);
      entry.materials.forEach((material) => {
        material.transparent = entry.dim < 0.999;
        material.opacity = entry.dim;
        material.depthWrite = entry.dim > 0.5;
      });
      entry.avatar.group.visible = entry.dim > 0.02;
    });
    viewerPlatform.position.x = THREE.MathUtils.damp(viewerPlatform.position.x, viewerSpotlightX, 6, delta);
  }
  const bikeViewerCamera = new THREE.PerspectiveCamera(43, initialViewport.width / initialViewport.height, .1, 40);

  // Race-over hero showcase: the Adventure Tourer on a turntable over a
  // mini circuit backdrop (asphalt strip, grass, barriers), rendered to
  // the card's canvas only while the card is visible.
  const raceoverCanvas = document.querySelector('#raceover-canvas');
  const raceoverRenderer = raceoverCanvas
    ? new THREE.WebGLRenderer({ canvas: raceoverCanvas, antialias: true, alpha: true })
    : null;
  const raceoverScene = new THREE.Scene();
  raceoverScene.environment = environmentTexture;
  raceoverScene.environmentIntensity = 0.9;
  raceoverScene.add(new THREE.HemisphereLight(0xe5edf2, 0x34383b, 1.2));
  const raceoverKey = new THREE.DirectionalLight(0xffead2, 3);
  raceoverKey.position.set(-4, 7, 5);
  raceoverKey.castShadow = true;
  raceoverScene.add(raceoverKey);
  const raceoverRim = new THREE.DirectionalLight(0xff6500, 1.5);
  raceoverRim.position.set(4, 3, -5);
  raceoverScene.add(raceoverRim);
  // Mini circuit backdrop: grass base, asphalt strip with white lines,
  // red/white kerb and a barrier row behind the bike.
  const raceoverGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 18),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1 })
  );
  raceoverGrass.rotation.x = -Math.PI / 2;
  raceoverGrass.position.y = -.16;
  raceoverGrass.receiveShadow = true;
  raceoverScene.add(raceoverGrass);
  const raceoverAsphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 5.2),
    makeMaterial(0x3a3f42, { roughness: .95 })
  );
  raceoverAsphalt.rotation.x = -Math.PI / 2;
  raceoverAsphalt.position.y = -.065;
  raceoverAsphalt.receiveShadow = true;
  raceoverScene.add(raceoverAsphalt);
  [-2.45, 2.45].forEach((z) => {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(30, .14),
      makeMaterial(0xf4f3ef, { roughness: .8 })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, -.03, z);
    raceoverScene.add(line);
  });
  const raceoverKerb = new THREE.Mesh(
    new THREE.BoxGeometry(30, .07, .55),
    makeMaterial(0xdf5149, { roughness: .8 })
  );
  raceoverKerb.position.set(0, -.02, -2.85);
  raceoverScene.add(raceoverKerb);
  const raceoverBarrierMat = makeMaterial(0xd8d5cc, { roughness: .8 });
  for (let i = 0; i < 7; i++) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.2, .42, .18), raceoverBarrierMat);
    rail.position.set(-12.6 + i * 4.2, .72, -4.6);
    rail.castShadow = true;
    raceoverScene.add(rail);
    const post = new THREE.Mesh(new THREE.BoxGeometry(.16, .85, .16), makeMaterial(0x6b7073, { metalness: .5, roughness: .5 }));
    post.position.set(-12.6 + i * 4.2, .42, -4.6);
    raceoverScene.add(post);
  }
  const raceoverAvatar = createAvatar(raceoverScene, 'adventureTourer');
  raceoverAvatar.group.position.set(0, 0, 0);
  raceoverAvatar.body.visible = false;
  raceoverAvatar.head.visible = false;
  raceoverAvatar.bike.getObjectByName('firstPersonHands').visible = false;
  const raceoverHeroLabel = document.querySelector('.raceover-hero-label');
  const resultsCanvas = document.querySelector('#results-canvas');
  const resultsHeroLabel = document.querySelector('#results-hero-label');
  let resultsRenderer = null;
  let resultsAvatar = null;
  let resultsYaw = 0;
  if (resultsCanvas) {
    try {
      resultsRenderer = new THREE.WebGLRenderer({ canvas: resultsCanvas, antialias: true, alpha: true });
      resultsRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      resultsRenderer.outputColorSpace = THREE.SRGBColorSpace;
      resultsRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      resultsRenderer.toneMappingExposure = 1.12;
    } catch (error) {
      console.error('Results hero renderer unavailable.', error);
    }
  }
  const resultsScene = new THREE.Scene();
  resultsScene.environment = environmentTexture;
  resultsScene.environmentIntensity = 0.9;
  resultsScene.add(new THREE.HemisphereLight(0xf4f0e5, 0x635b4d, 1.1));
  const resultsKeyLight = new THREE.DirectionalLight(0xffedcf, 2.2);
  resultsKeyLight.position.set(3, 5, 4);
  resultsScene.add(resultsKeyLight);
  const resultsRimLight = new THREE.DirectionalLight(0xbcd8ff, 1.1);
  resultsRimLight.position.set(-4, 3, -3);
  resultsScene.add(resultsRimLight);
  const resultsGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 18),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1 })
  );
  resultsGrass.rotation.x = -Math.PI / 2;
  resultsGrass.position.y = -0.16;
  resultsScene.add(resultsGrass);
  const resultsAsphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: .95 })
  );
  resultsAsphalt.rotation.x = -Math.PI / 2;
  resultsAsphalt.position.y = -0.065;
  resultsScene.add(resultsAsphalt);
  [-2.45, 2.45].forEach((z) => {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(30, .18),
      new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .8 })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, -0.06, z);
    resultsScene.add(line);
  });
  const resultsKerb = new THREE.Mesh(
    new THREE.BoxGeometry(30, .12, .5),
    new THREE.MeshStandardMaterial({ color: 0xc9362c, roughness: .8 })
  );
  resultsKerb.position.set(0, -0.02, -2.85);
  resultsScene.add(resultsKerb);
  for (let i = 0; i < 7; i++) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, .28, .08),
      makeMaterial(0x9aa0a3, { metalness: .6, roughness: .45 })
    );
    rail.position.set(-12.6 + i * 4.2, .72, -4.6);
    resultsScene.add(rail);
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(.16, .85, .16),
      makeMaterial(0x6b7073, { metalness: .5, roughness: .5 })
    );
    post.position.set(-12.6 + i * 4.2, .42, -4.6);
    resultsScene.add(post);
  }
  resultsAvatar = createAvatar(resultsScene, 'adventureTourer');
  resultsAvatar.group.position.set(0, 0, 0);
  resultsAvatar.body.visible = false;
  resultsAvatar.head.visible = false;
  resultsAvatar.bike.getObjectByName('firstPersonHands').visible = false;
  const resultsCamera = new THREE.PerspectiveCamera(38, 2.4, .1, 60);
  resultsCamera.position.set(3.6, 1.6, 4.8);
  resultsCamera.lookAt(0, .85, 0);
  function showRandomResultsBike() {
    const style = MOTORCYCLE_STYLES[Math.floor(Math.random() * MOTORCYCLE_STYLES.length)];
    replaceMotorcycle(resultsAvatar, style.id);
    resultsAvatar.body.visible = false;
    resultsAvatar.head.visible = false;
    resultsAvatar.bike.getObjectByName('firstPersonHands').visible = false;
    if (resultsHeroLabel) {
      resultsHeroLabel.innerHTML = `${style.name} · <strong>${style.model}</strong>`;
    }
  }
  function renderResultsHero(delta) {
    if (!resultsRenderer || raceResultsScreen.hidden) return;
    resultsYaw += delta * .35;
    resultsAvatar.group.rotation.y = resultsYaw;
    const width = resultsCanvas.clientWidth || 520;
    const height = resultsCanvas.clientHeight || 190;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (resultsCanvas.width !== Math.round(width * dpr) || resultsCanvas.height !== Math.round(height * dpr)) {
      resultsRenderer.setPixelRatio(dpr);
      resultsRenderer.setSize(width, height, false);
    }
    resultsCamera.aspect = width / height;
    resultsCamera.updateProjectionMatrix();
    resultsRenderer.render(resultsScene, resultsCamera);
  }
  function showRandomRaceoverBike() {
    const style = MOTORCYCLE_STYLES[Math.floor(Math.random() * MOTORCYCLE_STYLES.length)];
    replaceMotorcycle(raceoverAvatar, style.id);
    raceoverAvatar.body.visible = false;
    raceoverAvatar.head.visible = false;
    raceoverAvatar.bike.getObjectByName('firstPersonHands').visible = false;
    if (raceoverHeroLabel) {
      raceoverHeroLabel.innerHTML = `${style.name} · <strong>${style.model}</strong>`;
    }
  }
  const raceoverCamera = new THREE.PerspectiveCamera(38, 2.4, .1, 60);
  raceoverCamera.position.set(3.6, 1.6, 4.8);
  raceoverCamera.lookAt(0, .85, 0);
  let raceoverYaw = 0;

  function renderRaceoverHero(delta) {
    if (!raceoverRenderer || gameOverScreen.hidden) return;
    raceoverYaw += delta * .35;
    raceoverAvatar.group.rotation.y = raceoverYaw;
    const width = raceoverCanvas.clientWidth || 520;
    const height = raceoverCanvas.clientHeight || 210;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (raceoverCanvas.width !== Math.round(width * dpr) || raceoverCanvas.height !== Math.round(height * dpr)) {
      raceoverRenderer.setPixelRatio(dpr);
      raceoverRenderer.setSize(width, height, false);
    }
    raceoverCamera.aspect = width / height;
    raceoverCamera.updateProjectionMatrix();
    raceoverRenderer.render(raceoverScene, raceoverCamera);
  }
  const keys = new Set();
  let touchPointerId = null;
  let touchOrigin = null;
  let touchMoveX = 0;
  let touchMoveZ = 0;
  let gyroSteeringEnabled = riderProfile.settings.gyro;
  let gyroSteeringTarget = 0;
  let gyroSteering = 0;
  let gyroNeutralAngle = null;
  const clock = new THREE.Clock();
  const bikeViewerTarget = new THREE.Vector3(0, 0.78, 0);
  const replayCameraOffset = new THREE.Vector3();
  const replayLookTarget = new THREE.Vector3();
  let bikeViewerYaw = Math.PI / 2 + .38;
  let bikeViewerPitch = .2;
  let bikeViewerDistance = 5.2;
  let bikeViewerPointer = null;
  let bikeViewerOpen = false;
  let lateralOffset = 0;
  // Lateral velocity (m/s, + = right of travel). Steering accelerates
  // it, cornering pushes it outward; it is damped so the bike needs
  // active counter-steering in bends instead of following the spline.
  let lateralVelocity = 0;
  let vehicleSpeedKmh = 0;
  let raceScore = 0;
  let difficultyLevel = 0;
  let bestScore = readBestScore();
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
  let pauseOverlayOpen = false;
  let physicsReady = false;
  let falseStartShown = false;
  // Race state machine: 'grid' (countdown) -> 'racing' -> 'finished'.
  let racePhase = 'grid';
  let raceClock = 0;
  let countdownClock = 0;
  let playerFinished = false;
  let playerFinishTime = null;
  let bestRaceTime = readBestTime();
  let raceResultsShown = false;
  // Seconds between crossing the line and the results card, so
  // the finish-line drone shot gets its moment first.
  const RESULTS_DELAY_SECONDS = 5;
  let resultsReadyAt = null;
  // Slow-motion finish (5s): timescale eases in over the final
  // 60m, holds at FINISH_SLOWMO_SCALE while the bike crosses
  // the line and brakes to a stop, then the results card
  // appears at RESULTS_DELAY_SECONDS. Real-time delta is scaled
  // for world updates; raceClock keeps real time.
  const FINISH_SLOWMO_SCALE = .2;
  const FINISH_SLOWMO_START_M = 60;
  let finishSlowmo = false;
  let finishSlowmoBlend = 0;
  let engineSound = null;
  let engineSoundEnabled = riderProfile.settings.sound;
  let toastTimeout;

  const welcome = document.querySelector('#welcome-screen');
  const helpScreen = document.querySelector('#help-screen');
  const gameOverScreen = document.querySelector('#game-over-screen');
  const crashReplayControls = document.querySelector('#crash-replay');
  const skipReplayButton = document.querySelector('#skip-replay');
  const bikeViewerScreen = document.querySelector('#bike-viewer');
  const helpButton = document.querySelector('#help-button');
  const engineSoundToggle = document.querySelector('#engine-audio-toggle');
  const toast = document.querySelector('#toast');
  const speedValue = document.querySelector('#speed-value');
  const boardCounter = document.querySelector('#board-count');
  const scoreValue = document.querySelector('#score-value');
  const distanceValue = document.querySelector('#distance-value');
  const trackStatus = document.querySelector('#track-status');
  const racePositionValue = document.querySelector('#race-position');
  const standingsList = document.querySelector('#standings-list');
  const standingsGapLabel = document.querySelector('#standings-gap-label');
  const raceTimerValue = document.querySelector('#race-timer');
  const raceBestValue = document.querySelector('#race-best');
  // Show the saved best immediately (standings panel on the intro
  // screen), not only once racing starts.
  raceBestValue.textContent = bestRaceTime ? `Best ${formatRaceTime(bestRaceTime)}` : 'Best —';
  const countdownValue = document.querySelector('#countdown');
  const finishVignette = document.querySelector('#finish-vignette');
  const launchPrompt = document.querySelector('#launch-prompt');
  const pauseScreen = document.querySelector('#pause-screen');
  const pauseCopy = document.querySelector('#pause-copy');
  const resumeButton = document.querySelector('#resume-button');
  const pauseRestartButton = document.querySelector('#pause-restart-button');
  const startButton = document.querySelector('#open-garage-button');
  const openGarageButton = document.querySelector('#open-garage-button');
  const viewerStartRaceButton = document.querySelector('#viewer-start-race');
  const viewerBikeName = document.querySelector('#viewer-bike-name');
  const viewerPrevButton = document.querySelector('#viewer-prev');
  const viewerNextButton = document.querySelector('#viewer-next');
  const raceResultsScreen = document.querySelector('#race-results-screen');
  const raceResultsSummary = document.querySelector('#race-results-summary');
  const raceResultsList = document.querySelector('#race-results-list');
  const finalTimeValue = document.querySelector('#final-time');
  const bestTimeValue = document.querySelector('#best-time');
  const resultsRestartButton = document.querySelector('#results-restart-button');
  const finalScore = document.querySelector('#final-score');
  const bestScoreValue = document.querySelector('#best-score');
  const finalDistance = document.querySelector('#final-distance');
  const restartButton = document.querySelector('#restart-button');
  const shareInstagramButton = document.querySelector('#share-instagram');
  const shareFacebookButton = document.querySelector('#share-facebook');
  const shareStatus = document.querySelector('#share-status');
  const resultsShareInstagramButton = document.querySelector('#results-share-instagram');
  const resultsShareFacebookButton = document.querySelector('#results-share-facebook');
  const resultsShareStatus = document.querySelector('#results-share-status');
  // Share feedback goes to whichever end-of-race card is visible
  // (crash card or Chequered Flag results card).
  function setShareStatus(message) {
    if (raceResultsScreen && !raceResultsScreen.hidden && resultsShareStatus) {
      resultsShareStatus.textContent = message;
    } else if (shareStatus) {
      shareStatus.textContent = message;
    }
  }
  const gyroToggle = document.querySelector('#gyro-toggle');
  const touchStick = document.querySelector('#touch-stick');
  const gameCanvas = document.querySelector('#game-canvas');
  const trackMapCanvas = document.querySelector('#track-map-canvas');
  const trackMapContext = trackMapCanvas.getContext('2d');
  // Logical (CSS-pixel) map size; the backing store is scaled by DPR in
  // sizeTrackMapCanvas() so the plan stays crisp at any panel size.
  const TRACK_MAP_WIDTH = 220;
  const TRACK_MAP_HEIGHT = 280;
  let trackMapScaleFactor = 1;

  function sizeTrackMapCanvas() {
    const rect = trackMapCanvas.getBoundingClientRect();
    const displayWidth = rect.width || TRACK_MAP_WIDTH;
    const displayHeight = displayWidth * TRACK_MAP_HEIGHT / TRACK_MAP_WIDTH;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    trackMapScaleFactor = displayWidth / TRACK_MAP_WIDTH;
    const backingWidth = Math.round(displayWidth * dpr);
    const backingHeight = Math.round(displayHeight * dpr);
    if (trackMapCanvas.width !== backingWidth || trackMapCanvas.height !== backingHeight) {
      trackMapCanvas.width = backingWidth;
      trackMapCanvas.height = backingHeight;
    }
    trackMapContext.setTransform(
      backingWidth / TRACK_MAP_WIDTH,
      0,
      0,
      backingHeight / TRACK_MAP_HEIGHT,
      0,
      0
    );
  }

  const REPLAY_SECONDS = 4;
  const REPLAY_DURATION_SECONDS = 3.2;
  const REPLAY_CAMERA_FOV = 58;
  // Full-circuit map: the whole loop centreline, uniformly scaled to fit
  // the panel (true plan shape). Precomputed once from the spline.
  const TRACK_MAP_SAMPLES = 480;
  const trackMapPoints = Array.from({ length: TRACK_MAP_SAMPLES }, (_, index) => {
    const point = trackPointAt(index / TRACK_MAP_SAMPLES * RACE_LENGTH_M);
    return { x: point.x, z: point.z };
  });
  const trackMapMinX = Math.min(...trackMapPoints.map((point) => point.x)) - 30;
  const trackMapMaxX = Math.max(...trackMapPoints.map((point) => point.x)) + 30;
  const trackMapMinZ = Math.min(...trackMapPoints.map((point) => point.z)) - 30;
  const trackMapMaxZ = Math.max(...trackMapPoints.map((point) => point.z)) + 30;

  // Circuit-plan style (like official MotoGP track maps): white ground,
  // thick dark ribbon, yellow grandstand blocks, ACCESS points and a
  // chequered finish strip.
  function trackMapPoint(x, z) {
    // North-up plan projection: uniform scale, centred, with -Z at
    // the top so the start straight (z=-320) sits at the top of the
    // panel exactly as on the reference plan. (The previous Y-flip
    // put the straight at the bottom and read as a sliver.)
    const scale = Math.min(
      (TRACK_MAP_WIDTH - 24) / (trackMapMaxX - trackMapMinX),
      (TRACK_MAP_HEIGHT - 24) / (trackMapMaxZ - trackMapMinZ)
    );
    const usedWidth = (trackMapMaxX - trackMapMinX) * scale;
    const usedHeight = (trackMapMaxZ - trackMapMinZ) * scale;
    return {
      x: (TRACK_MAP_WIDTH - usedWidth) / 2 + (x - trackMapMinX) * scale,
      y: (TRACK_MAP_HEIGHT - usedHeight) / 2 + (z - trackMapMinZ) * scale
    };
  }

  function traceTrackMapPath(points, context = trackMapContext) {
    context.beginPath();
    points.forEach((point, index) => {
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    });
  }

  function drawTrackMapStand(context, point, angle, length, label, labelSide) {
    context.save();
    context.translate(point.x, point.y);
    context.rotate(angle);
    context.fillStyle = '#f2c230';
    context.strokeStyle = '#14181b';
    context.lineWidth = 1;
    context.beginPath();
    context.rect(-length / 2, -3.5, length, 7);
    context.fill();
    context.stroke();
    context.restore();
    context.font = '800 9px Arial, sans-serif';
    context.textBaseline = 'middle';
    context.fillStyle = '#14181b';
    context.textAlign = labelSide < 0 ? 'right' : 'left';
    context.fillText(label, point.x + labelSide * (length / 2 + 5), point.y);
  }

  // Static circuit-plan layer, rendered once to an offscreen canvas.
  // Per frame we only blit it and draw the dynamic bits (progress
  // tint + dots) — redrawing the whole plan every frame was a
  // measurable stall source.
  const trackMapStaticCanvas = document.createElement('canvas');
  trackMapStaticCanvas.width = TRACK_MAP_WIDTH;
  trackMapStaticCanvas.height = TRACK_MAP_HEIGHT;
  let trackMapStaticReady = false;
  let trackMapDrawTimer = 0;

  function renderTrackMapStatic() {
    const width = TRACK_MAP_WIDTH;
    const height = TRACK_MAP_HEIGHT;
    const points = trackMapPoints.map((point) => trackMapPoint(point.x, point.z));
    const context = trackMapStaticCanvas.getContext('2d');
    const atDistance = (distance) => points[Math.round(distance / RACE_LENGTH_M * TRACK_MAP_SAMPLES)];

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.lineJoin = 'round';
    context.lineCap = 'round';

    // Grandstand blocks (yellow) beside the track, MAIN on the start straight.
    const finishPoint = points[0];
    const startPoint = points[0];
    const standAt = (distance, side, angle, length, label) => {
      const point = atDistance(distance);
      drawTrackMapStand(context, { x: point.x + side * 16, y: point.y }, angle, length, label, side);
    };
    drawTrackMapStand(context, { x: finishPoint.x + 30, y: finishPoint.y + 2 }, 0, 30, 'MAIN', 1);
    // Spread by lap fraction so the stands cover the whole
    // 5.3 km circuit instead of clustering on the first half.
    standAt(RACE_LENGTH_M * .04, -1, 0, 22, 'A');
    standAt(RACE_LENGTH_M * .18, 1, .3, 20, 'B');
    standAt(RACE_LENGTH_M * .34, -1, -.3, 20, 'C');
    standAt(RACE_LENGTH_M * .50, 1, .2, 18, 'D');
    standAt(RACE_LENGTH_M * .66, -1, -.2, 20, 'E');
    standAt(RACE_LENGTH_M * .80, 1, .3, 20, 'F');
    standAt(RACE_LENGTH_M * .92, -1, -.15, 18, 'G');

    // ACCESS points with leader lines.
    context.font = '800 8px Arial, sans-serif';
    context.textBaseline = 'middle';
    [[startPoint.x - 44, startPoint.y - 20, 'ACCESS 1', startPoint], [finishPoint.x + 44, finishPoint.y + 24, 'ACCESS 2', finishPoint]].forEach(([x, y, label, anchor]) => {
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(anchor.x, anchor.y);
      context.lineWidth = 1;
      context.strokeStyle = '#14181b';
      context.stroke();
      context.beginPath();
      context.arc(x, y, 4, 0, Math.PI * 2);
      context.fillStyle = '#2b9fd8';
      context.fill();
      context.fillStyle = '#ffffff';
      context.font = '900 6px Arial, sans-serif';
      context.textAlign = 'center';
      context.fillText('P', x, y + .5);
      context.font = '800 8px Arial, sans-serif';
      context.fillStyle = '#14181b';
      context.textAlign = x > width / 2 ? 'right' : 'left';
      context.fillText(label, x + (x > width / 2 ? -7 : 7), y);
    });

    // Track ribbon: thick dark stroke on white.
    traceTrackMapPath(points, context);
    context.lineWidth = 9;
    context.strokeStyle = '#2b2f33';
    context.stroke();

    // Chequered finish strip across the ribbon.
    context.save();
    context.translate(finishPoint.x, finishPoint.y);
    for (let row = 0; row < 2; row++) {
      for (let column = 0; column < 6; column++) {
        context.fillStyle = (row + column) % 2 ? '#14181b' : '#ffffff';
        context.fillRect(-9 + column * 3, -3 + row * 3, 3, 3);
      }
    }
    context.restore();

    // Sector markers like the reference plan: S/FL at the start
    // line, i1/i2/i3 ticks at the sector boundaries.
    context.font = '800 8px Arial, sans-serif';
    context.textBaseline = 'middle';
    context.fillStyle = '#14181b';
    context.textAlign = 'left';
    context.fillText('S/FL', finishPoint.x + 12, finishPoint.y - 8);
    [[RACE_LENGTH_M * .33, 'i1'], [RACE_LENGTH_M * .66, 'i2'], [RACE_LENGTH_M * .92, 'i3']].forEach(([distance, label]) => {
      const point = atDistance(distance);
      context.fillText(label, point.x + 8, point.y - 7);
    });

    // Direction arrows pointing up-track (by lap fraction).
    [RACE_LENGTH_M * .15, RACE_LENGTH_M * .38, RACE_LENGTH_M * .62, RACE_LENGTH_M * .85].forEach((distance) => {
      const point = atDistance(distance);
      context.beginPath();
      context.moveTo(point.x, point.y - 4);
      context.lineTo(point.x - 3.5, point.y + 3);
      context.lineTo(point.x + 3.5, point.y + 3);
      context.closePath();
      context.fillStyle = 'rgba(255, 255, 255, .9)';
      context.fill();
    });
    trackMapStaticReady = true;
  }

  function drawTrackMap(delta = 0) {
    // ~15 Hz is plenty for a minimap and keeps the main thread free.
    trackMapDrawTimer -= delta;
    if (trackMapDrawTimer > 0) return;
    trackMapDrawTimer = 1 / 15;
    // Always re-render the static layer from the live spline on
    // the first draw after load (flag starts false), so a rebuilt
    // circuit can never show a stale cached plan.
    if (!trackMapStaticReady) renderTrackMapStatic();
    sizeTrackMapCanvas();
    const width = TRACK_MAP_WIDTH;
    const height = TRACK_MAP_HEIGHT;
    const points = trackMapPoints.map((point) => trackMapPoint(point.x, point.z));
    const context = trackMapContext;

    context.clearRect(0, 0, width, height);
    context.drawImage(trackMapStaticCanvas, 0, 0, width, height);

    // Completed portion tinted orange.
    const playerProgress = THREE.MathUtils.clamp(playerS, 0, RACE_LENGTH_M);
    const playerIndex = Math.floor(playerProgress / RACE_LENGTH_M * TRACK_MAP_SAMPLES);
    if (playerIndex > 0) {
      traceTrackMapPath(points.slice(0, playerIndex + 1));
      context.lineWidth = 9;
      context.strokeStyle = 'rgba(255, 101, 0, .35)';
      context.stroke();
    }

    // Rival dots.
    npcRacers.forEach((racer) => {
      const dot = trackMapPoint(racer.group.position.x, racer.group.position.z);
      context.beginPath();
      context.arc(dot.x, dot.y, 3, 0, Math.PI * 2);
      context.fillStyle = '#ffffff';
      context.fill();
      context.lineWidth = 1.4;
      context.strokeStyle = '#14181b';
      context.stroke();
    });

    // Player dot: orange with a dark ring so it stands out from the pack.
    const player = trackMapPoint(avatar.group.position.x, avatar.group.position.z);
    context.beginPath();
    context.arc(player.x, player.y, 4.5, 0, Math.PI * 2);
    context.fillStyle = Math.abs(lateralOffset) > 10.5 ? '#ff755f' : '#ff6500';
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = '#14181b';
    context.stroke();
  }

  function getSpeedLimitKmh() {
    return Math.min(MAX_SPEED_KMH, START_SPEED_LIMIT_KMH + difficultyLevel * SPEED_LIMIT_STEP_KMH);
  }

  function getAccelerationKmhPerSecond() {
    const base = BASE_ACCELERATION_KMH_PER_SECOND
      + Math.min(difficultyLevel, MAX_ACCELERATION_LEVEL) * ACCELERATION_STEP_KMH_PER_SECOND;
    const speedFraction = THREE.MathUtils.clamp(
      Math.abs(vehicleSpeedKmh) / Math.max(getSpeedLimitKmh(), 1),
      0,
      1
    );
    return base * (1 - speedFraction * (1 - ACCELERATION_MIN_FRACTION));
  }

  function replaceMotorcycle(avatarModel, styleId) {
    if (avatarModel.motorcycle.specId === styleId) return;

    const previous = {
      position: avatarModel.bike.position.clone(),
      rotation: avatarModel.bike.rotation.clone(),
      scale: avatarModel.bike.scale.clone(),
      wheelRotations: avatarModel.wheels.map((wheel) => wheel.rotation.clone()),
      bodyVisible: avatarModel.body.visible,
      headVisible: avatarModel.head.visible,
      handsVisible: avatarModel.bike.getObjectByName('firstPersonHands').visible
    };
    avatarModel.motorcycle.dispose();
    avatarModel.numberPlate.texture.dispose();

    const replacement = createAvatar(avatarModel.group, styleId, avatarModel.group);
    Object.assign(avatarModel, replacement);
    avatarModel.bike.position.copy(previous.position);
    avatarModel.bike.rotation.copy(previous.rotation);
    avatarModel.bike.scale.copy(previous.scale);
    avatarModel.wheels.forEach((wheel, index) => wheel.rotation.copy(previous.wheelRotations[index]));
    avatarModel.body.visible = previous.bodyVisible;
    avatarModel.head.visible = previous.headVisible;
    avatarModel.bike.getObjectByName('firstPersonHands').visible = previous.handsVisible;
  }

  function applyMotorcycleStyle(style, announce = false) {
    selectedMotorcycleStyle = style;
    replaceMotorcycle(avatar, style.id);
    viewerSpotlightIndex = Math.max(
      0,
      MOTORCYCLE_STYLES.findIndex((candidate) => candidate.id === style.id)
    );
    viewerSpotlightX = (viewerSpotlightIndex - 1) * VIEWER_BIKE_SPACING;
    viewerBike = viewerAvatars[viewerSpotlightIndex].avatar.bike;

    [avatar].forEach((avatarModel) => {
      const { context, texture } = avatarModel.numberPlate;
      const plateNumber = plateNumberFor(style);
      context.fillStyle = '#171a1c';
      context.fillRect(0, 0, 256, 128);
      context.fillStyle = `#${style.primary.toString(16).padStart(6, '0')}`;
      context.fillRect(0, 0, 256, 12);
      context.fillStyle = '#ffffff';
      context.font = `900 ${plateNumber.length > 3 ? 62 : 76}px system-ui, sans-serif`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(plateNumber, 128, 74);
      texture.needsUpdate = true;
    });

    if (viewerBikeName) {
      viewerBikeName.innerHTML = `${style.name} · <strong>${style.model}</strong><span class="viewer-bar-detail">${style.bodywork === 'race' ? 'Full fairing' : style.bodywork === 'adventure' ? 'Touring' : 'Naked'}</span>`;
    }
    setDashboardSpeed(avatar.motorcycle, Number(speedValue.textContent), getSpeedLimitKmh());
    updateProfile((profile) => {
      profile.selectedBike = style.id;
    });
    if (physicsInitializationStarted) void initializeMotorcyclePhysics();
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

  [welcome, helpScreen, gameOverScreen, bikeViewerScreen, raceResultsScreen, pauseScreen].forEach(keepDialogFocus);

  let toastQueue = [];
  let toastShowing = false;
  function showToast(message) {
    // Queue instead of clobbering: rapid events (difficulty up,
    // off-track, finish) each get their moment instead of the
    // last one overwriting the rest mid-read.
    if (toastShowing) {
      if (!toastQueue.includes(message)) toastQueue.push(message);
      return;
    }
    toastShowing = true;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove('is-visible');
      toastShowing = false;
      const next = toastQueue.shift();
      if (next) showToast(next);
    }, 2200);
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
    const radius = 88;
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
    touchStick.style.setProperty('--touch-x', `${THREE.MathUtils.clamp(deltaX, -52, 52)}px`);
    touchStick.style.setProperty('--touch-y', `${THREE.MathUtils.clamp(deltaY, -52, 52)}px`);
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
    updateProfile((profile) => {
      profile.settings.sound = engineSoundEnabled;
    });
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
      updateProfile((profile) => {
        profile.settings.gyro = false;
      });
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
    updateProfile((profile) => {
      profile.settings.gyro = true;
    });
    showToast('Tilt steering on. Hold level, then tilt left or right.');
  }

  // Restore a saved gyro preference without a permission prompt
  // (iOS still needs a tap on the toggle to grant motion access;
  // elsewhere the listener attaches immediately).
  if (gyroSteeringEnabled && window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
    gyroToggle.setAttribute('aria-pressed', 'true');
    gyroToggle.setAttribute('aria-label', 'Disable tilt steering');
    gyroToggle.textContent = 'Gyro · On';
  }

  // --- Crash effects -----------------------------------------------------
  // Spark/dust particle pool for the fall: emitted at the bike's contact
  // points while it tumbles and slides. Deterministic per-frame state is
  // captured into replay frames so the slow-mo highlight matches.
  const CRASH_PARTICLE_COUNT = 260;
  const crashParticleGeometry = new THREE.BufferGeometry();
  const crashParticlePositions = new Float32Array(CRASH_PARTICLE_COUNT * 3);
  const crashParticleColors = new Float32Array(CRASH_PARTICLE_COUNT * 3);
  crashParticleGeometry.setAttribute('position', new THREE.BufferAttribute(crashParticlePositions, 3));
  crashParticleGeometry.setAttribute('color', new THREE.BufferAttribute(crashParticleColors, 3));
  const crashParticles = new THREE.Points(
    crashParticleGeometry,
    new THREE.PointsMaterial({
      size: .09,
      vertexColors: true,
      transparent: true,
      opacity: .95,
      depthWrite: false,
      sizeAttenuation: true
    })
  );
  crashParticles.frustumCulled = false;
  crashParticles.visible = false;
  scene.add(crashParticles);
  const crashParticleState = Array.from({ length: CRASH_PARTICLE_COUNT }, () => ({
    life: 0,
    maxLife: 1,
    x: 0, y: -10, z: 0,
    vx: 0, vy: 0, vz: 0,
    kind: 0 // 0 = spark (orange), 1 = dust (tan), 2 = finish confetti
  }));
  let crashParticleCursor = 0;
  let crashShake = 0;
  let crashSlideS = 0;
  let crashSlideLateral = 0;
  let crashTumble = 0;
  let crashBounce = 0;
  let crashHighside = false;
  let crashDebrisBurstDone = false;

  function emitCrashParticles(origin, count, spread, kind) {
    for (let i = 0; i < count; i++) {
      const particle = crashParticleState[crashParticleCursor];
      crashParticleCursor = (crashParticleCursor + 1) % CRASH_PARTICLE_COUNT;
      particle.kind = kind;
      particle.life = 0;
      particle.maxLife = kind === 0
        ? .35 + Math.random() * .5
        : kind === 2 ? 1.6 + Math.random() * 1.4 : .7 + Math.random() * .9;
      particle.x = origin.x + (Math.random() - .5) * .5;
      particle.y = Math.max(origin.y, .02);
      particle.z = origin.z + (Math.random() - .5) * .5;
      particle.vx = (Math.random() - .5) * spread;
      particle.vy = kind === 2
        ? 2.5 + Math.random() * 3.5
        : Math.random() * (kind === 0 ? 3.2 : 1.6);
      particle.vz = (Math.random() - .5) * spread;
    }
  }

  function updateCrashParticles(delta) {
    let anyAlive = false;
    for (let i = 0; i < CRASH_PARTICLE_COUNT; i++) {
      const particle = crashParticleState[i];
      if (particle.life < particle.maxLife) {
        anyAlive = true;
        particle.life += delta;
        particle.vy -= (particle.kind === 0 ? 9.8 : particle.kind === 2 ? 3.2 : 2.2) * delta;
        if (particle.kind === 1) {
          particle.vx *= (1 - 1.8 * delta);
          particle.vz *= (1 - 1.8 * delta);
        }
        if (particle.kind === 2) {
          // Confetti flutters: strong drag + sideways sway.
          particle.vx *= (1 - 1.2 * delta);
          particle.vz *= (1 - 1.2 * delta);
          particle.vy = Math.max(particle.vy, -1.1);
          particle.x += Math.sin(particle.life * 9 + i) * .6 * delta;
        }
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.z += particle.vz * delta;
        if (particle.y < .02) {
          particle.y = .02;
          particle.vy *= particle.kind === 0 ? -.35 : 0;
        }
        const fade = 1 - particle.life / particle.maxLife;
        const base = particle.kind === 0
          ? [1.0 * fade + .25, .55 * fade, .12 * fade]
          : particle.kind === 2
            ? (i % 3 === 0 ? [.95, .95, .92] : i % 3 === 1 ? [1.0, .4, .05] : [.08, .09, .1]).map((c) => c * fade)
            : [.62 * fade, .55 * fade, .42 * fade];
        crashParticleColors[i * 3] = base[0];
        crashParticleColors[i * 3 + 1] = base[1];
        crashParticleColors[i * 3 + 2] = base[2];
      } else {
        crashParticleColors[i * 3] = 0;
        crashParticleColors[i * 3 + 1] = 0;
        crashParticleColors[i * 3 + 2] = 0;
        particle.y = -10;
      }
      crashParticlePositions[i * 3] = particle.x;
      crashParticlePositions[i * 3 + 1] = particle.y;
      crashParticlePositions[i * 3 + 2] = particle.z;
    }
    crashParticles.visible = anyAlive;
    crashParticleGeometry.getAttribute('position').needsUpdate = true;
    crashParticleGeometry.getAttribute('color').needsUpdate = true;
  }

  // Fence debris: small white/grey chunks that fly when a barrier
  // segment shatters. Pooled meshes with simple ballistic motion.
  const CRASH_DEBRIS_COUNT = 40;
  const crashDebris = [];
  {
    const debrisMaterial = makeMaterial(0xd8d5cc, { roughness: .85 });
    const debrisGeometry = new THREE.BoxGeometry(.5, .16, .9);
    for (let i = 0; i < CRASH_DEBRIS_COUNT; i++) {
      const mesh = new THREE.Mesh(debrisGeometry, debrisMaterial);
      mesh.castShadow = true;
      mesh.visible = false;
      scene.add(mesh);
      crashDebris.push({
        mesh,
        active: false,
        vx: 0, vy: 0, vz: 0,
        spinX: 0, spinY: 0, spinZ: 0,
        restY: 0
      });
    }
  }
  let crashDebrisCursor = 0;

  function spawnCrashDebris(origin, count, spread) {
    for (let i = 0; i < count; i++) {
      const chunk = crashDebris[crashDebrisCursor];
      crashDebrisCursor = (crashDebrisCursor + 1) % CRASH_DEBRIS_COUNT;
      chunk.active = true;
      chunk.mesh.visible = true;
      chunk.mesh.position.set(
        origin.x + (Math.random() - .5) * 2.4,
        .7 + Math.random() * .3,
        origin.z + (Math.random() - .5) * 2.4
      );
      chunk.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      chunk.mesh.scale.setScalar(.6 + Math.random() * .9);
      chunk.vx = (Math.random() - .5) * spread;
      chunk.vy = 2.5 + Math.random() * 4;
      chunk.vz = (Math.random() - .5) * spread;
      chunk.spinX = (Math.random() - .5) * 14;
      chunk.spinY = (Math.random() - .5) * 14;
      chunk.spinZ = (Math.random() - .5) * 14;
      chunk.restY = .1;
    }
  }

  function updateCrashDebris(delta) {
    crashDebris.forEach((chunk) => {
      if (!chunk.active) return;
      chunk.vy -= 9.8 * delta;
      chunk.mesh.position.x += chunk.vx * delta;
      chunk.mesh.position.y += chunk.vy * delta;
      chunk.mesh.position.z += chunk.vz * delta;
      chunk.mesh.rotation.x += chunk.spinX * delta;
      chunk.mesh.rotation.y += chunk.spinY * delta;
      chunk.mesh.rotation.z += chunk.spinZ * delta;
      if (chunk.mesh.position.y <= chunk.restY) {
        chunk.mesh.position.y = chunk.restY;
        chunk.vy = 0;
        chunk.vx *= .6;
        chunk.vz *= .6;
        chunk.spinX *= .5;
        chunk.spinY *= .5;
        chunk.spinZ *= .5;
      }
    });
  }

  function resetCrashDebris() {
    crashDebris.forEach((chunk) => {
      chunk.active = false;
      chunk.mesh.visible = false;
    });
  }

  function resetCrashEffects() {
    resetCrashDebris();
    barriers.restoreAll();
    crashParticleState.forEach((particle) => {
      particle.life = particle.maxLife;
      particle.y = -10;
    });
    crashParticles.visible = false;
    crashShake = 0;
    crashSlideS = 0;
    crashSlideLateral = 0;
    crashTumble = 0;
    crashBounce = 0;
    crashHighside = false;
    crashDebrisBurstDone = false;
    avatar.body.position.set(0, 0, 0);
    avatar.body.rotation.set(0, 0, 0);
    avatar.head.position.set(0, 1.27, -0.13);
    avatar.head.rotation.set(0, 0, 0);
  }

  function startCrash() {
    if (crashing || gameOver || playerFinished) return;
    updateProfile((profile) => {
      profile.lifetime.crashes += 1;
    });
    crashing = true;
    paused = true;
    crashProgress = 0;
    crashDirection = lateralOffset >= 0 ? 1 : -1;
    crashSlideS = playerS;
    crashSlideLateral = lateralOffset;
    crashTumble = 0;
    crashBounce = 0;
    crashShake = 0;
    // Highside (bike flips up and over, like the reference photos) when
    // the crash happens at speed in a bend; otherwise a lowside slide.
    crashHighside = Math.abs(vehicleSpeedKmh) > 260 && Math.abs(trackCurvatureAt(playerS)) > .004;
    crashDebrisBurstDone = false;
    // Rider separates from the bike as the fall begins.
    avatar.body.visible = true;
    avatar.head.visible = true;
    keys.clear();
    clearTouchInput();
    showToast('Off track — losing balance…');
  }

  function captureReplayFrame(delta) {
    replayClock += delta;
    replayFrames.push({
      time: replayClock,
      position: [avatar.group.position.x, avatar.group.position.y, avatar.group.position.z],
      heading: avatar.group.rotation.y,
      bikeRotation: [avatar.bike.rotation.x, avatar.bike.rotation.y, avatar.bike.rotation.z],
      riderPosition: [avatar.body.position.x, avatar.body.position.y, avatar.body.position.z],
      riderRotation: [avatar.body.rotation.x, avatar.body.rotation.y, avatar.body.rotation.z],
      headPosition: [avatar.head.position.x, avatar.head.position.y, avatar.head.position.z],
      headRotation: [avatar.head.rotation.x, avatar.head.rotation.y, avatar.head.rotation.z],
      wheelRotations: avatar.wheels.map((wheel) => wheel.rotation.x),
      // Particle snapshot (positions only; colors recomputed on restore).
      particles: crashParticleState.map((p) => [p.x, p.y, p.z, p.life, p.maxLife, p.kind]),
      debris: crashDebris.map((chunk) => chunk.active
        ? [chunk.mesh.position.x, chunk.mesh.position.y, chunk.mesh.position.z,
           chunk.mesh.rotation.x, chunk.mesh.rotation.y, chunk.mesh.rotation.z,
           chunk.mesh.scale.x]
        : null),
      brokenBarriers: barriers.segments.filter((s) => s.broken).map((s) => s.index),
      speed: Math.round(Math.abs(vehicleSpeedKmh)),
      speedLimit: getSpeedLimitKmh(),
      crashing
    });
    const earliestTime = replayClock - REPLAY_SECONDS;
    while (replayFrames.length > 2 && replayFrames[1].time < earliestTime) replayFrames.shift();
  }

  function restoreCrashParticles(snapshot) {
    if (!snapshot) return;
    snapshot.forEach((saved, index) => {
      const particle = crashParticleState[index];
      [particle.x, particle.y, particle.z, particle.life, particle.maxLife, particle.kind] = saved;
    });
    updateCrashParticles(0);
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
      const saved = updateProfile((profile) => {
        profile.lifetime.bestScore = Math.max(profile.lifetime.bestScore, completedScore);
        const bike = profile.bikes[selectedMotorcycleStyle.id];
        if (bike) bike.bestScore = Math.max(bike.bestScore, completedScore);
      });
      if (!saved) {
        shareStatus.textContent = 'Your new best is available for this visit but could not be saved in this browser.';
      }
    }
    bestScoreValue.textContent = String(bestScore).padStart(6, '0');
    gameOver = true;
    finalScore.textContent = scoreValue.textContent;
    finalDistance.textContent = `${distanceValue.textContent} km`;
    // Race-aware crash summary: where you were when the run ended.
    const standings = getRaceStandings();
    const playerIndex = standings.findIndex((entry) => entry.isPlayer);
    const crashPosition = document.querySelector('#crash-position');
    const crashTime = document.querySelector('#crash-time');
    if (crashPosition) crashPosition.textContent = `P${playerIndex + 1}`;
    if (crashTime) crashTime.textContent = formatRaceTime(raceClock);
    const crashCopy = document.querySelector('#crash-copy');
    if (crashCopy) {
      crashCopy.textContent = playerFinished
        ? 'You had already finished — the run ends here. Race again to beat your best time.'
        : `You went off the asphalt in P${playerIndex + 1} after ${formatRaceTime(raceClock)}. Stay on the racing line and pick your way past rivals.`;
    }
    showRandomRaceoverBike();
    gameOverScreen.hidden = false;
    gameOverScreen.classList.remove('is-entering');
    void gameOverScreen.offsetWidth; // restart the entrance animation
    gameOverScreen.classList.add('is-entering');
    restartButton.focus();
  }

  // Winner-card share image: a 1080x1350 (4:5) PNG mirroring the
  // end-of-race card on screen — hero bike render, title, summary,
  // standings/facts and footer — so what you share looks like what
  // you just saw. Falls back to the personal-best card when no end
  // card is showing.
  function buildEndCardShareImage() {
    const isResults = raceResultsScreen && !raceResultsScreen.hidden;
    const isRaceover = gameOverScreen && !gameOverScreen.hidden;
    if (!isResults && !isRaceover) return createScoreShareImage(bestScore);

    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is unavailable for creating the share card.');

    // Card background: same dark gradient + orange top bar as .card.
    const background = context.createLinearGradient(0, 0, W, H);
    background.addColorStop(0, '#1c1e20');
    background.addColorStop(1, '#0f1113');
    context.fillStyle = background;
    context.fillRect(0, 0, W, H);
    context.fillStyle = '#ff6500';
    context.fillRect(0, 0, W, 14);

    const margin = 64;
    const contentW = W - margin * 2;

    // Hero strip: render the visible card's 3D hero scene at capture
    // size (camera pulled closer so the bike fills the strip), then
    // draw it in with rounded corners + bike label chip.
    const heroH = 400;
    const heroY = 56;
    const renderer = isResults ? resultsRenderer : raceoverRenderer;
    const heroScene = isResults ? resultsScene : raceoverScene;
    const heroCamera = isResults ? resultsCamera : raceoverCamera;
    const heroCanvas = isResults ? resultsCanvas : raceoverCanvas;
    const heroLabel = isResults ? resultsHeroLabel : raceoverHeroLabel;
    if (renderer && heroScene && heroCamera && heroCanvas) {
      const prevW = heroCanvas.width;
      const prevH = heroCanvas.height;
      const prevCamPos = heroCamera.position.clone();
      renderer.setPixelRatio(1);
      renderer.setSize(W, heroH, false);
      heroCamera.aspect = W / heroH;
      heroCamera.position.set(2.7, 1.25, 3.6);
      heroCamera.lookAt(0, .8, 0);
      heroCamera.updateProjectionMatrix();
      renderer.render(heroScene, heroCamera);
      heroCamera.position.copy(prevCamPos);
      heroCamera.lookAt(0, .85, 0);
      context.save();
      context.beginPath();
      context.roundRect(margin, heroY, contentW, heroH, 18);
      context.clip();
      context.drawImage(heroCanvas, margin, heroY, contentW, heroH);
      context.restore();
      context.strokeStyle = 'rgba(255,255,255,.18)';
      context.lineWidth = 2;
      context.beginPath();
      context.roundRect(margin, heroY, contentW, heroH, 18);
      context.stroke();
      // Restore the live hero size; the per-frame render fixes the
      // rest, but avoid a one-frame stretch.
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(prevW, prevH, false);
      if (heroLabel) {
        context.font = '800 26px Arial, sans-serif';
        const labelText = heroLabel.textContent.replace(/\s+/g, ' ').trim().toUpperCase();
        const labelW = context.measureText(labelText).width + 36;
        context.fillStyle = 'rgba(10,12,14,.62)';
        context.beginPath();
        context.roundRect(margin + 20, heroY + heroH - 58, labelW, 38, 8);
        context.fill();
        context.fillStyle = '#fff8e9';
        context.textAlign = 'left';
        context.textBaseline = 'middle';
        context.fillText(labelText, margin + 38, heroY + heroH - 38);
      }
    }

    let y = heroY + heroH + 54;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';

    // Kicker + title + summary, mirroring the on-screen card.
    context.fillStyle = '#ff6500';
    context.font = '700 32px Arial, sans-serif';
    context.fillText(isResults ? 'RACE FINISHED' : 'RACE OVER', margin, y);
    y += 88;
    context.fillStyle = '#fff8e9';
    context.font = '900 104px Impact, "Arial Narrow", sans-serif';
    const title = isResults ? 'CHEQUERED FLAG' : 'OFF THE TRACK';
    context.fillText(title, margin, y);
    y += 52;
    context.fillStyle = '#b8bcbe';
    context.font = '400 34px Arial, sans-serif';
    const summaryEl = document.querySelector(isResults ? '#race-results-summary' : '#crash-copy');
    const summary = summaryEl ? summaryEl.textContent : '';
    // Word-wrap the summary to the content width (max 2 lines).
    const words = summary.split(' ');
    let line = '';
    let lines = 0;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (context.measureText(test).width > contentW && line) {
        context.fillText(line, margin, y);
        y += 44;
        lines++;
        line = word;
        if (lines >= 2) break;
      } else {
        line = test;
      }
    }
    if (line && lines < 2) {
      context.fillText(line, margin, y);
      y += 44;
    }
    y += 26;

    if (isResults) {
      // Standings table: position, name, time; player row orange.
      const standings = getRaceStandings();
      context.font = '600 38px Arial, sans-serif';
      standings.forEach((entry, index) => {
        const rowY = y + 46;
        context.fillStyle = entry.isPlayer ? '#ff6500' : '#e8e6df';
        context.textAlign = 'left';
        context.fillText(String(index + 1), margin, rowY);
        context.fillText(entry.name, margin + 90, rowY);
        context.textAlign = 'right';
        context.fillText(entry.finished ? formatRaceTime(entry.finishTime) : 'DNF', W - margin, rowY);
        context.textAlign = 'left';
        y = rowY;
        if (index < standings.length - 1) {
          context.strokeStyle = 'rgba(255,255,255,.12)';
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(margin, y + 14);
          context.lineTo(W - margin, y + 14);
          context.stroke();
          y += 14;
        }
      });
      y += 30;
      // Facts row: your time / best time / run score as chips.
      const facts = [
        ['Your time', formatRaceTime(playerFinishTime)],
        ['Best time', formatRaceTime(bestRaceTime)],
        ['Run score', String(Math.floor(raceScore)).padStart(6, '0')]
      ];
      drawShareFacts(context, facts, margin, y, contentW);
      y += 104;
      context.fillStyle = '#ff6500';
      context.font = '800 34px Arial, sans-serif';
      context.fillText('CAN YOU BEAT IT?', margin, y);
    } else {
      // Race-over facts: position / race time / score / best / distance.
      const standings = getRaceStandings();
      const playerIndex = standings.findIndex((entry) => entry.isPlayer);
      const facts = [
        ['Position', `P${playerIndex + 1}`],
        ['Race time', formatRaceTime(raceClock)],
        ['Run score', String(Math.floor(raceScore)).padStart(6, '0')],
        ['Personal best', String(bestScore).padStart(6, '0')],
        ['Distance', `${distanceValue.textContent} km`]
      ];
      drawShareFacts(context, facts, margin, y, contentW);
      y += 104;
      context.fillStyle = '#ff6500';
      context.font = '800 34px Arial, sans-serif';
      context.fillText('RIDE AGAIN — BEAT YOUR BEST', margin, y);
    }

    // Footer: portfolio link.
    context.fillStyle = '#ff6500';
    context.font = '800 34px Arial, sans-serif';
    context.fillText('psarz.github.io', margin, H - 64);
    context.fillStyle = '#8a8f93';
    context.font = '600 26px Arial, sans-serif';
    context.textAlign = 'right';
    context.fillText('RACE DAY · BPS INTERNATIONAL CIRCUIT', W - margin, H - 64);
    context.textAlign = 'left';

    const encodedImage = canvas.toDataURL('image/png').split(',')[1];
    if (!encodedImage) throw new Error('Unable to encode the share card image.');
    const binaryImage = window.atob(encodedImage);
    const imageBytes = new Uint8Array(binaryImage.length);
    for (let index = 0; index < binaryImage.length; index += 1) {
      imageBytes[index] = binaryImage.charCodeAt(index);
    }
    return new File(
      [imageBytes],
      isResults ? 'bhanu-pratap-singh-race-result.png' : 'bhanu-pratap-singh-race-over.png',
      { type: 'image/png' }
    );
  }

  // Fact chips row for the share card: rounded pills laid out left
  // to right, wrapping if needed. Returns nothing; caller advances y.
  function drawShareFacts(context, facts, x, y, maxW) {
    context.font = '600 30px Arial, sans-serif';
    let cursorX = x;
    let cursorY = y;
    facts.forEach(([label, value]) => {
      const text = `${label} `;
      const valueText = String(value);
      const w = context.measureText(text).width + context.measureText(valueText).width + 44;
      if (cursorX + w > x + maxW && cursorX > x) {
        cursorX = x;
        cursorY += 64;
      }
      context.fillStyle = 'rgba(255,255,255,.06)';
      context.strokeStyle = 'rgba(255,255,255,.16)';
      context.lineWidth = 1.5;
      context.beginPath();
      context.roundRect(cursorX, cursorY, w, 52, 26);
      context.fill();
      context.stroke();
      context.fillStyle = '#e8e6df';
      context.textAlign = 'left';
      context.fillText(text, cursorX + 22, cursorY + 36);
      const labelW = context.measureText(text).width;
      context.fillStyle = '#ff6500';
      context.font = '700 30px Arial, sans-serif';
      context.fillText(valueText, cursorX + 22 + labelW, cursorY + 36);
      context.font = '600 30px Arial, sans-serif';
      cursorX += w + 16;
    });
  }

  // Share message matching the visible end card.
  function endCardShareMessage() {
    const isResults = raceResultsScreen && !raceResultsScreen.hidden;
    if (isResults && playerFinishTime) {
      const standings = getRaceStandings();
      const playerIndex = standings.findIndex((entry) => entry.isPlayer);
      return playerIndex === 0
        ? `I won the race at BPS International Circuit in ${formatRaceTime(playerFinishTime)}! Race Day Portfolio — can you beat it?`
        : `I finished P${playerIndex + 1} in ${formatRaceTime(playerFinishTime)} at BPS International Circuit. Race Day Portfolio — can you beat it?`;
    }
    return scoreShareMessage(bestScore);
  }

  function sharePersonalBestOnInstagram() {
    setShareStatus('');
    let scoreImage;
    try {
      scoreImage = buildEndCardShareImage();
    } catch (error) {
      console.error('Unable to create the share card.', error);
      setShareStatus('Could not create your share card. Please try sharing again.');
      return;
    }

    if (canShareScoreCard(scoreImage)) {
      try {
        navigator.share({
          files: [scoreImage],
          title: 'Race Day Portfolio',
          text: `${endCardShareMessage()} ${getPortfolioShareUrl()}`
        }).then(() => {
          setShareStatus('Share sheet opened. Choose Instagram to post your score card.');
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
    setShareStatus('');
    let scoreImage;
    try {
      scoreImage = buildEndCardShareImage();
    } catch (error) {
      console.error('Unable to create the share card.', error);
      setShareStatus('Could not create your share card. Please try sharing again.');
      return;
    }

    if (canShareScoreCard(scoreImage)) {
      try {
        await navigator.share({
          files: [scoreImage],
          title: 'Race Day Portfolio',
          text: `${endCardShareMessage()} ${getPortfolioShareUrl()}`
        });
        setShareStatus('Share sheet opened. Choose Facebook to share the score card and portfolio link.');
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
      facebookUrl.searchParams.set('quote', endCardShareMessage());
      window.open(facebookUrl.href, '_blank', 'noopener,noreferrer');
      setShareStatus('Score card downloaded. Attach the PNG in Facebook to share it with the portfolio link.');
    } catch (error) {
      console.error('Unable to prepare the Facebook score-card share.', error);
      setShareStatus('Could not prepare your Facebook post. Please try sharing again.');
    }
  }

  function downloadInstagramCard(scoreImage) {
    try {
      downloadScoreShareImage(scoreImage);
      setShareStatus('Score card downloaded. Upload it to an Instagram post or Story.');
    } catch (error) {
      console.error('Unable to download the personal-best score card.', error);
      setShareStatus('Could not share the score card from this browser. Please try again.');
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
    const replayLabel = crashReplayControls.querySelector('.replay-label');
    if (replayLabel) replayLabel.textContent = 'Crash highlight · Slow-mo fall';
    showToast('Crash highlight — watch the fall.');
    camera.fov = REPLAY_CAMERA_FOV;
    camera.updateProjectionMatrix();
  }

  function interpolateAngle(start, end, amount) {
    const difference = THREE.MathUtils.euclideanModulo(end - start + Math.PI, Math.PI * 2) - Math.PI;
    return start + difference * amount;
  }

  // Shortest-path damped yaw: plain damp() on raw angles spins
  // the long way round when heading wraps past ±π (the bike
  // visibly flips for a moment). Damp toward the equivalent
  // angle nearest the current yaw instead.
  function dampAngle(current, target, lambda, delta) {
    const nearest = current + (THREE.MathUtils.euclideanModulo(target - current + Math.PI, Math.PI * 2) - Math.PI);
    return THREE.MathUtils.damp(current, nearest, lambda, delta);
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
    if (from.riderPosition && to.riderPosition) {
      avatar.body.position.set(
        THREE.MathUtils.lerp(from.riderPosition[0], to.riderPosition[0], amount),
        THREE.MathUtils.lerp(from.riderPosition[1], to.riderPosition[1], amount),
        THREE.MathUtils.lerp(from.riderPosition[2], to.riderPosition[2], amount)
      );
      avatar.body.rotation.set(
        THREE.MathUtils.lerp(from.riderRotation[0], to.riderRotation[0], amount),
        THREE.MathUtils.lerp(from.riderRotation[1], to.riderRotation[1], amount),
        THREE.MathUtils.lerp(from.riderRotation[2], to.riderRotation[2], amount)
      );
      avatar.head.position.set(
        THREE.MathUtils.lerp(from.headPosition[0], to.headPosition[0], amount),
        THREE.MathUtils.lerp(from.headPosition[1], to.headPosition[1], amount),
        THREE.MathUtils.lerp(from.headPosition[2], to.headPosition[2], amount)
      );
      avatar.head.rotation.set(
        THREE.MathUtils.lerp(from.headRotation[0], to.headRotation[0], amount),
        THREE.MathUtils.lerp(from.headRotation[1], to.headRotation[1], amount),
        THREE.MathUtils.lerp(from.headRotation[2], to.headRotation[2], amount)
      );
    }
    restoreCrashParticles(amount < .5 ? from.particles : to.particles);
    // Restore fence debris + broken segments for this replay moment.
    const debrisSnapshot = amount < .5 ? from.debris : to.debris;
    if (debrisSnapshot) {
      debrisSnapshot.forEach((saved, index) => {
        const chunk = crashDebris[index];
        if (!saved) {
          chunk.active = false;
          chunk.mesh.visible = false;
          return;
        }
        chunk.active = true;
        chunk.mesh.visible = true;
        chunk.mesh.position.set(saved[0], saved[1], saved[2]);
        chunk.mesh.rotation.set(saved[3], saved[4], saved[5]);
        chunk.mesh.scale.setScalar(saved[6]);
      });
    }
    const brokenSnapshot = amount < .5 ? from.brokenBarriers : to.brokenBarriers;
    if (brokenSnapshot) {
      barriers.restoreAll();
      brokenSnapshot.forEach((segmentIndex) => {
        const segment = barriers.segments.find((s) => s.index === segmentIndex);
        if (segment) barriers.breakSegment(segment);
      });
    }
    crashShake = Math.max(0, crashShake - delta * .8);
    speedValue.textContent = String(Math.round(THREE.MathUtils.lerp(from.speed, to.speed, amount))).padStart(3, '0');
    const speedLimit = Math.round(THREE.MathUtils.lerp(from.speedLimit, to.speedLimit, amount));
    setDashboardSpeed(avatar.motorcycle, Number(speedValue.textContent), speedLimit);

    if (replayElapsed >= replayDuration) finishCrashReplay();
  }

  // Lifetime distance/play-time accumulation, flushed to the
  // profile every few seconds (and on tab hide/unload) so a closed
  // tab never loses more than a few seconds of stats.
  let profileFlushTimer = 0;
  let pendingDistanceKm = 0;
  let pendingPlaySeconds = 0;
  function flushProfileStats() {
    if (pendingDistanceKm <= 0 && pendingPlaySeconds <= 0) return;
    const addKm = pendingDistanceKm;
    const addSeconds = pendingPlaySeconds;
    pendingDistanceKm = 0;
    pendingPlaySeconds = 0;
    updateProfile((profile) => {
      profile.lifetime.totalDistanceKm += addKm;
      profile.lifetime.totalPlaySeconds += addSeconds;
    });
    syncProfileToCloud();
  }

  // --- Phase 2 cloud sync (best-effort; local profile always works) -----
  let cloudSyncTimer = null;
  function syncProfileToCloud() {
    if (!isSignedIn()) return;
    if (cloudSyncTimer) return;
    cloudSyncTimer = setTimeout(() => {
      cloudSyncTimer = null;
      pushProfile(riderProfile).catch(() => {});
    }, 1500);
  }

  async function pullProfileFromCloud() {
    if (!isSignedIn()) return false;
    try {
      const me = await fetchMyProfile();
      if (me.profile) {
        // replaceProfile swaps ProfileStore's in-memory object; copy the
        // sanitized result back into riderProfile so every closure
        // reference (which captured the original object) sees the cloud
        // data — and so updateProfile keeps mutating this same object.
        const adopted = replaceProfile(me.profile);
        Object.assign(riderProfile, adopted);
        saveProfile(riderProfile);
        refreshProfileUI();
        syncIntroNameField();
        redrawAllPlates();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function updateRaceProgress(delta, speed, offRoad, active) {
    let travelledKm = 0;
    if (active && speed > 0) {
      // True ground speed: km/h / 3.6 = m/s.
      travelledKm = speed / 3.6 * delta / 1000;
      distanceKm += travelledKm;
      pendingDistanceKm += travelledKm;
    }
    if (active) {
      pendingPlaySeconds += delta;
      profileFlushTimer += delta;
      if (profileFlushTimer >= 5) {
        profileFlushTimer = 0;
        flushProfileStats();
      }
    }
    if (active && offRoad) raceScore = Math.max(0, raceScore - 180 * delta);
    else if (active) raceScore += travelledKm * 1000;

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
    // Difficulty levels still raise curve pressure silently;
    // no toast (the warning was removed by request).
  }

  function closeScreen(screen) {
    screen.hidden = true;
  }

  function updateAdvertisementBoards() {
    const firstBoard = Math.max(1, Math.floor(playerS / 55) + 1);
    if (firstBoard === nextBoardNumber) return;
    advertisementBoards.forEach((board, index) => {
      const number = firstBoard + index;
      const s = number * 55;
      const point = trackPointAt(s);
      board.group.position.set(point.x, 0, point.z);
      board.group.rotation.y = point.heading;
      setAdvertisementLine(board, portfolioLines[(number - 1) % portfolioLines.length], number);
    });
    boardCounter.textContent = String(((firstBoard - 1) % portfolioLines.length) + 1).padStart(2, '0');
    nextBoardNumber = firstBoard;
  }

  function racerProgressM(racer) {
    return racer.s;
  }

  function playerProgressM() {
    return playerS;
  }

  function getRaceStandings() {
    const entries = [{
      name: riderProfile.rider.name || 'You',
      isPlayer: true,
      progress: playerProgressM(),
      finished: playerFinished,
      finishTime: playerFinishTime
    }];
    npcRacers.forEach((racer) => {
      entries.push({
        name: racer.name,
        isPlayer: false,
        progress: racerProgressM(racer),
        finished: racer.finished,
        finishTime: racer.finishTime
      });
    });
    entries.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    return entries;
  }

  let raceHudTimer = 0;
  let raceHudCache = '';

  function updateRaceHud(delta = 0) {
    // Throttle DOM writes: rebuilding the standings list every frame
    // forces layout thrash and can stall the render loop (visible as
    // repeated frames). 10 Hz is plenty for gaps/timer text.
    raceHudTimer -= delta;
    if (raceHudTimer > 0) return;
    raceHudTimer = 0.1;
    const standings = getRaceStandings();
    const playerIndex = standings.findIndex((entry) => entry.isPlayer);
    racePositionValue.textContent = `P${playerIndex + 1}`;
    const leader = standings[0];
    standingsGapLabel.textContent = playerIndex === 0 ? 'Leader' : 'Gap';
    const html = standings.map((entry, index) => {
      let gap;
      // Finished riders show their time with a FIN tag so the
      // column never mixes bare times and gaps confusingly.
      if (entry.finished) gap = `${formatRaceTime(entry.finishTime)} FIN`;
      else if (index === 0) gap = '—';
      else gap = `-${Math.max(0, (leader.progress - entry.progress) / 1000).toFixed(2)} km`;
      return `<li class="${entry.isPlayer ? 'is-player' : ''}"><span class="pos">${index + 1}</span><span class="name">${entry.name}</span><span class="gap">${gap}</span></li>`;
    }).join('');
    if (html !== raceHudCache) {
      raceHudCache = html;
      standingsList.innerHTML = html;
    }
    raceTimerValue.textContent = formatRaceTime(raceClock);
    raceBestValue.textContent = bestRaceTime ? `Best ${formatRaceTime(bestRaceTime)}` : 'Best —';
  }

  function updateCountdown(delta) {
    countdownClock += delta;
    const remaining = COUNTDOWN_SECONDS - countdownClock;
    if (remaining > 0) {
      startLights.setState('red');
      countdownValue.hidden = false;
      countdownValue.classList.remove('is-go', 'is-false-start');
      countdownValue.textContent = String(Math.ceil(remaining));
      // False-start guard: throttle held before green holds the bike on
      // the grid and warns once, instead of launching early.
      const throttleHeld = keys.has('w') || keys.has('arrowup') || touchMoveZ < -.35;
      if (throttleHeld) {
        countdownValue.classList.add('is-false-start');
        countdownValue.textContent = 'Wait for green!';
        if (!falseStartShown) {
          falseStartShown = true;
          showToast('False start — release the throttle until the lights go green.');
        }
      } else {
        falseStartShown = false;
      }
    } else if (racePhase === 'grid') {
      racePhase = 'racing';
      raceClock = 0;
      startLights.setState('green');
      countdownValue.hidden = false;
      countdownValue.classList.remove('is-false-start');
      countdownValue.classList.add('is-go');
      countdownValue.textContent = 'GO!';
      showToast('Lights out — race on! Reach the finish gantry in record time.');
      if (launchPrompt) {
        launchPrompt.textContent = window.matchMedia('(pointer: coarse)').matches
          ? 'Drag up to launch'
          : 'Hold W to launch';
        launchPrompt.hidden = false;
      }
    } else {
      countdownValue.hidden = true;
    }
  }

  function updateNpcRacers(delta, active) {
    npcRacers.forEach((racer) => {
      if (!active) {
        racer.speedKmh = 0;
        return;
      }
      const elapsed = raceClock - racer.reactionDelay;
      let targetSpeed = elapsed > 0 ? racer.cruiseSpeedKmh : 0;
      // Rubber-band gently so the pack stays competitive but beatable.
      const gapToPlayer = racer.s - playerS; // +ve = racer ahead
      if (gapToPlayer > 260) targetSpeed -= 22;
      else if (gapToPlayer < -260) targetSpeed += 16;
      // Avoid the rider directly ahead: ease off and pick a passing line.
      let avoidance = 0;
      npcRacers.forEach((other) => {
        if (other === racer) return;
        const ds = other.s - racer.s;
        const dx = racer.lateralOffset - other.lateralOffset;
        if (ds > 0 && ds < 14 && Math.abs(dx) < 2.2) {
          avoidance = other.lateralOffset >= racer.lateralOffset ? -1 : 1;
          targetSpeed = Math.min(targetSpeed, other.speedKmh * .97);
        }
      });
      const playerDs = playerS - racer.s;
      const playerDx = racer.lateralOffset - lateralOffset;
      if (playerDs > 0 && playerDs < 14 && Math.abs(playerDx) < 2.2) {
        avoidance = lateralOffset >= racer.lateralOffset ? -1 : 1;
        targetSpeed = Math.min(targetSpeed, Math.abs(vehicleSpeedKmh) * .97);
      }
      if (racer.speedKmh < targetSpeed) {
        racer.speedKmh = Math.min(targetSpeed, racer.speedKmh + racer.accelerationKmhPerSecond * delta);
      } else {
        racer.speedKmh = Math.max(targetSpeed, racer.speedKmh - 260 * delta);
      }
      racer.s += racer.speedKmh / 3.6 * delta;
      racer.weavePhase += delta * racer.weaveSpeed;
      const weave = Math.sin(racer.weavePhase) * racer.weaveAmplitude;
      racer.targetOffset = THREE.MathUtils.clamp(
        weave + avoidance * 3.4,
        -8.2,
        8.2
      );
      racer.lateralOffset = THREE.MathUtils.damp(racer.lateralOffset, racer.targetOffset, 1.6, delta);
      const point = trackPointAt(racer.s);
      racer.group.position.set(
        point.x + point.normalX * racer.lateralOffset,
        0,
        point.z + point.normalZ * racer.lateralOffset
      );
      racer.group.rotation.y = dampAngle(racer.group.rotation.y, point.heading, 5, delta);
      const speedFactor = THREE.MathUtils.clamp(racer.speedKmh / 60, 0, 1);
      const lean = THREE.MathUtils.clamp(
        THREE.MathUtils.clamp(trackCurvatureAt(racer.s) * 90, -.65, .65) * speedFactor,
        -.65,
        .65
      );
      racer.bike.rotation.z = THREE.MathUtils.damp(racer.bike.rotation.z, lean, 5, delta);
      racer.motorcycle.frontAssembly.rotation.y = THREE.MathUtils.clamp(
        (racer.targetOffset - racer.lateralOffset) * .12,
        -.4,
        .4
      );
      if (racer.speedKmh > .01) {
        const spin = racer.speedKmh * delta / (3.6 * .36);
        racer.wheels.forEach((wheel) => {
          wheel.rotation.x = (wheel.rotation.x + spin) % (Math.PI * 2);
        });
      }
      if (!racer.finished && racer.s >= RACE_LENGTH_M) {
        racer.finished = true;
        racer.finishTime = raceClock;
      }
    });
  }

  function finishPlayerRace() {
    if (playerFinished) return;
    playerFinished = true;
    playerFinishTime = raceClock;
    finishSlowmo = true;
    finishGantry?.setFinishLight(true);
    // Chequered confetti burst at the line as the bike crosses.
    const linePoint = trackPointAt(0);
    emitCrashParticles(
      new THREE.Vector3(linePoint.x, 2.2, linePoint.z), 90, 7, 2
    );
    resultsReadyAt = raceClock + RESULTS_DELAY_SECONDS;
    countdownValue.hidden = false;
    countdownValue.classList.remove('is-false-start', 'is-go');
    countdownValue.classList.add('is-finish');
    countdownValue.textContent = 'FINISH!';
    setTimeout(() => {
      if (playerFinished) countdownValue.hidden = true;
    }, 1800);
    const isRecord = !bestRaceTime || playerFinishTime < bestRaceTime;
    if (isRecord) {
      bestRaceTime = playerFinishTime;
    }
    // Lifetime finish stats + per-bike/overall bests. Position is
    // provisional here (rivals may still be running); wins/podiums
    // are settled in showRaceResults once everyone has finished.
    updateProfile((profile) => {
      profile.lifetime.racesFinished += 1;
      if (isRecord) profile.bestTime = playerFinishTime;
      const bike = profile.bikes[selectedMotorcycleStyle.id];
      if (bike && (!bike.bestTime || playerFinishTime < bike.bestTime)) {
        bike.bestTime = playerFinishTime;
      }
      const completedScore = Math.floor(raceScore);
      profile.lifetime.bestScore = Math.max(profile.lifetime.bestScore, completedScore);
      if (bike) bike.bestScore = Math.max(bike.bestScore, completedScore);
    });
    showToast(isRecord
      ? `New record — ${formatRaceTime(playerFinishTime)}!`
      : `Finished in ${formatRaceTime(playerFinishTime)}.`);
  }

  function showRaceResults() {
    if (raceResultsShown) return;
    raceResultsShown = true;
    showRandomResultsBike();
    const standings = getRaceStandings();
    const playerIndex = standings.findIndex((entry) => entry.isPlayer);
    raceResultsSummary.textContent = playerIndex === 0
      ? `Victory — you won in ${formatRaceTime(playerFinishTime)}!`
      : `You finished P${playerIndex + 1} in ${formatRaceTime(playerFinishTime)}.`;
    // Settled position: record win/podium in lifetime stats and
    // append this lap to the leaderboard history.
    updateProfile((profile) => {
      if (playerIndex === 0) profile.lifetime.wins += 1;
      if (playerIndex < 3) profile.lifetime.podiums += 1;
      profile.laps.unshift({
        time: playerFinishTime,
        bike: selectedMotorcycleStyle.id,
        position: playerIndex + 1,
        date: new Date().toISOString()
      });
      profile.laps = profile.laps.slice(0, 50);
    });
    if (isSignedIn()) {
      submitLap({
        bike: selectedMotorcycleStyle.id,
        timeMs: Math.round(playerFinishTime * 1000),
        position: playerIndex + 1
      }).then(() => refreshGlobalLeaderboard()).catch(() => {});
    }
    syncProfileToCloud();
    raceResultsList.innerHTML = standings.map((entry, index) => {
      const time = entry.finished ? formatRaceTime(entry.finishTime) : 'DNF';
      return `<li class="${entry.isPlayer ? 'is-player' : ''}"><span class="pos">${index + 1}</span><span class="name">${entry.name}</span><span class="time">${time}</span></li>`;
    }).join('');
    finalTimeValue.textContent = formatRaceTime(playerFinishTime);
    bestTimeValue.textContent = formatRaceTime(bestRaceTime);
    finalScore.textContent = scoreValue.textContent;
    raceResultsScreen.hidden = false;
    raceResultsScreen.classList.remove('is-entering');
    void raceResultsScreen.offsetWidth; // restart the entrance animation
    raceResultsScreen.classList.add('is-entering');
    resultsRestartButton.focus();
  }

  function restartRace() {
    gameOverScreen.hidden = true;
    raceResultsScreen.hidden = true;
    pauseScreen.hidden = true;
    pauseOverlayOpen = false;
    // Force the next ride-camera frame to snap: without this the
    // camera lerps across the world from the old race position
    // and the bike reads as a distant speck for a second.
    cockpitCameraSnapped = false;
    cameraSnapRequested = true;
    cameraDwell = 0;
    if (launchPrompt) launchPrompt.hidden = true;
    falseStartShown = false;
    raceResultsShown = false;
    // Every restartRace call is a genuine new race start (Start Race
    // button or a restart button) — count it in lifetime stats.
    updateProfile((profile) => {
      profile.lifetime.racesStarted += 1;
    });
    racePhase = 'grid';
    raceClock = 0;
    countdownClock = 0;
    playerFinished = false;
    playerFinishTime = null;
    resultsReadyAt = null;
    finishSlowmo = false;
    finishSlowmoBlend = 0;
    finishGantry?.setFinishLight(false);
    startLights.setState('red');
    countdownValue.hidden = true;
    countdownValue.classList.remove('is-go', 'is-finish');
    npcRacers.forEach((racer, index) => {
      racer.speedKmh = 0;
      racer.s = NPC_GRID_S[index];
      racer.lateralOffset = NPC_GRID_OFFSETS[index];
      racer.targetOffset = racer.lateralOffset;
      racer.finished = false;
      racer.finishTime = null;
      const gridPoint = trackPointAt(racer.s);
      racer.group.position.set(
        gridPoint.x + gridPoint.normalX * racer.lateralOffset,
        0,
        gridPoint.z + gridPoint.normalZ * racer.lateralOffset
      );
      racer.group.rotation.set(0, gridPoint.heading, 0);
      racer.bike.rotation.set(0, 0, 0);
      racer.wheels.forEach((wheel) => wheel.rotation.set(0, 0, 0));
    });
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
    lateralVelocity = 0;
    vehicleSpeedKmh = 0;
    raceScore = 0;
    difficultyLevel = 0;
    distanceKm = 0;
    wasOffRoad = false;
    nextBoardNumber = 0;
    playerS = 0;
    {
      const start = trackPointAt(0);
      avatar.group.position.set(start.x, 0, start.z);
      avatar.group.rotation.set(0, start.heading, 0);
    }
    avatar.bike.rotation.set(0, 0, 0);
    avatar.bike.position.y = 0;
    resetCrashEffects();
    avatar.body.visible = false;
    avatar.head.visible = false;
    avatar.bike.getObjectByName('firstPersonHands').visible = false;
    avatar.wheels.forEach((wheel) => wheel.rotation.set(0, 0, 0));
    // Reset the physics body to the grid pose so a crash can never leave
    // it stranded below the track (the "keeps falling after restart" bug).
    if (motorcyclePhysics) {
      const start = trackPointAt(0);
      const yawQuat = new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, start.heading);
      motorcyclePhysics.reset(
        { x: start.x, y: surfaceHeightAt(0, 0) + 0.12, z: start.z },
        { x: yawQuat.x, y: yawQuat.y, z: yawQuat.z, w: yawQuat.w }
      );
      const settled = motorcyclePhysics.update(1 / 60).state;
      avatar.bike.position.y = settled.position.y - avatar.group.position.y;
      avatar.motorcycle.setSuspension(
        settled.groundContacts.front.compression,
        settled.groundContacts.rear.compression
      );
    }
    const restartViewport = getViewportSize();
    camera.fov = getCameraFov(restartViewport.width, restartViewport.height);
    camera.updateProjectionMatrix();
    speedValue.textContent = '000';
    scoreValue.textContent = '000000';
    distanceValue.textContent = '0.00';
    boardCounter.textContent = '01';
    trackStatus.textContent = 'ON TRACK';
    trackStatus.classList.remove('is-offroad');
    setDashboardSpeed(avatar.motorcycle, 0, getSpeedLimitKmh());
    toast.classList.remove('is-visible');
    toast.textContent = '';
    clearTimeout(toastTimeout);
    updateAdvertisementBoards();
    updateRaceHud();
    paused = false;
    started = true;
    keys.clear();
    clearTouchInput();
    gameCanvas.focus();
  }

  function startRaceFromHome() {
    if (!physicsReady) return;
    closeGarage();
    closeScreen(welcome);
    startEngineSound();
    // Full grid reset (also used by restart buttons) so a second click
    // after a finished/aborted run starts a clean countdown.
    restartRace();
  }

  viewerStartRaceButton?.addEventListener('click', startRaceFromHome);
  openGarageButton?.addEventListener('click', openGarage);

  restartButton.addEventListener('click', restartRace);
  resultsRestartButton.addEventListener('click', restartRace);
  pauseRestartButton.addEventListener('click', restartRace);
  resumeButton.addEventListener('click', () => setPaused(false));
  skipReplayButton.addEventListener('click', finishCrashReplay);
  engineSoundToggle.addEventListener('click', toggleEngineSound);
  viewerPrevButton?.addEventListener('click', () => setViewerSpotlight(viewerSpotlightIndex - 1, true));
  viewerNextButton?.addEventListener('click', () => setViewerSpotlight(viewerSpotlightIndex + 1, true));
  shareInstagramButton.addEventListener('click', sharePersonalBestOnInstagram);
  shareFacebookButton.addEventListener('click', sharePersonalBestOnFacebook);
  resultsShareInstagramButton?.addEventListener('click', sharePersonalBestOnInstagram);
  resultsShareFacebookButton?.addEventListener('click', sharePersonalBestOnFacebook);

  function setPaused(value, reason = 'manual') {
    if (!started || crashing || replaying || gameOver || bikeViewerOpen || !helpScreen.hidden) return;
    // Never stack the pause card over the results screen.
    if (value && raceResultsShown) return;
    if (value && pauseOverlayOpen) return;
    pauseOverlayOpen = value;
    paused = value || !started;
    if (value) {
      keys.clear();
      clearTouchInput();
      if (pauseCopy) {
        pauseCopy.textContent = reason === 'hidden'
          ? 'The tab lost focus, so the race auto-paused. Jump back in when you\'re ready.'
          : 'The race clock is stopped. Jump back in when you\'re ready.';
      }
      pauseScreen.hidden = false;
      resumeButton.focus();
    } else {
      pauseScreen.hidden = true;
      gameCanvas.focus();
    }
  }

  document.querySelector('#pause-button')?.addEventListener('click', () => setPaused(true));

  helpButton.addEventListener('click', () => {
    if (crashing || replaying || gameOver) return;
    paused = true;
    keys.clear();
    clearTouchInput();
    refreshProfileUI();
    helpScreen.hidden = false;
    document.querySelector('#close-help-button').focus();
  });

  // --- Rider profile UI (help screen) -----------------------------------
  const profileNameInput = document.querySelector('#profile-name');
  const profileNumberInput = document.querySelector('#profile-number');
  const profileStatsEl = document.querySelector('#profile-stats');
  const profileStatusEl = document.querySelector('#profile-status');

  function setProfileStatus(message) {
    if (profileStatusEl) profileStatusEl.textContent = message;
  }

  function formatPlayTime(totalSeconds) {
    const seconds = Math.floor(totalSeconds);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
  }

  function refreshProfileUI() {
    if (profileNameInput) profileNameInput.value = riderProfile.rider.name;
    if (profileNumberInput) profileNumberInput.value = riderProfile.rider.number;
    if (!profileStatsEl) return;
    const life = riderProfile.lifetime;
    const bike = riderProfile.bikes[selectedMotorcycleStyle.id] || {};
    const facts = [
      ['Races', String(life.racesStarted)],
      ['Finished', String(life.racesFinished)],
      ['Wins', String(life.wins)],
      ['Podiums', String(life.podiums)],
      ['Crashes', String(life.crashes)],
      ['Distance', `${life.totalDistanceKm.toFixed(1)} km`],
      ['Play time', formatPlayTime(life.totalPlaySeconds)],
      ['Best score', String(life.bestScore).padStart(6, '0')],
      ['Best time', formatRaceTime(riderProfile.bestTime)],
      [`${selectedMotorcycleStyle.name} best`, formatRaceTime(bike.bestTime)]
    ];
    profileStatsEl.innerHTML = facts
      .map(([label, value]) => `<span class="fact">${label} <strong>${value}</strong></span>`)
      .join('');
  }

  // Redraw every number plate (ride bike + showroom) with the
  // current rider number / style defaults.
  function redrawAllPlates() {
    const drawPlate = (avatarModel, style) => {
      const { context, texture } = avatarModel.numberPlate;
      const plateNumber = plateNumberFor(style);
      context.fillStyle = '#171a1c';
      context.fillRect(0, 0, 256, 128);
      context.fillStyle = `#${style.primary.toString(16).padStart(6, '0')}`;
      context.fillRect(0, 0, 256, 12);
      context.fillStyle = '#ffffff';
      context.font = `900 ${plateNumber.length > 3 ? 62 : 76}px system-ui, sans-serif`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(plateNumber, 128, 74);
      texture.needsUpdate = true;
    };
    drawPlate(avatar, selectedMotorcycleStyle);
    viewerAvatars.forEach((entry) => drawPlate(entry.avatar, entry.style));
  }

  profileNameInput?.addEventListener('change', () => {
    const name = profileNameInput.value.trim().slice(0, 24);
    profileNameInput.value = name;
    updateProfile((profile) => {
      profile.rider.name = name;
    });
    syncIntroNameField();
    refreshHomeLeaderboard();
    syncProfileToCloud();
    setProfileStatus(name ? `Rider name set to “${name}”.` : 'Rider name cleared — you’ll race as “You”.');
  });

  // --- Home screen: rider name field + leaderboard ----------------------
  const introNameInput = document.querySelector('#intro-rider-name');
  const homeLeaderboardList = document.querySelector('#home-leaderboard-list');
  const homeLeaderboardEmpty = document.querySelector('#home-leaderboard-empty');
  const homeLeaderboardRider = document.querySelector('#home-leaderboard-rider');

  function syncIntroNameField() {
    if (introNameInput && document.activeElement !== introNameInput) {
      introNameInput.value = riderProfile.rider.name;
    }
  }

  function saveIntroName() {
    if (!introNameInput) return;
    const name = introNameInput.value.trim().slice(0, 24);
    introNameInput.value = name;
    updateProfile((profile) => {
      profile.rider.name = name;
    });
    if (profileNameInput) profileNameInput.value = name;
    refreshHomeLeaderboard();
  }

  introNameInput?.addEventListener('change', saveIntroName);
  introNameInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveIntroName();
      document.querySelector('#open-garage-button')?.click();
    }
    // Typing a name must not drive the bike behind the intro.
    event.stopPropagation();
  });

  // Home leaderboard: the global board (all riders on the server) when
  // reachable, otherwise your own top 5 laps from the local profile.
  // Empty state invites the first lap.
  const homeLeaderboardScope = document.querySelector('#home-leaderboard-scope');

  function refreshHomeLeaderboard() {
    if (homeLeaderboardScope) homeLeaderboardScope.textContent = 'Your fastest laps';
    if (homeLeaderboardRider) {
      homeLeaderboardRider.textContent = riderProfile.rider.name || 'You';
    }
    if (!homeLeaderboardList) return;
    const top = [...riderProfile.laps]
      .sort((a, b) => a.time - b.time)
      .slice(0, 5);
    homeLeaderboardList.innerHTML = top.map((lap, index) => {
      const style = MOTORCYCLE_STYLES.find((candidate) => candidate.id === lap.bike);
      const bikeLabel = style ? `${style.name} · ${style.model}` : lap.bike;
      return `<li><span class="pos">${index + 1}</span><span class="bike">${bikeLabel}</span><span class="finish-pos">P${lap.position}</span><span class="time">${formatRaceTime(lap.time)}</span></li>`;
    }).join('');
    if (homeLeaderboardEmpty) {
      homeLeaderboardEmpty.hidden = top.length > 0;
    }
  }

  async function refreshGlobalLeaderboard() {
    if (!homeLeaderboardList) return;
    try {
      const entries = await fetchLeaderboard();
      if (!entries.length) return;
      const myName = (getCloudUser() || riderProfile.rider.name || '').toLowerCase();
      homeLeaderboardList.innerHTML = entries.slice(0, 5).map((entry, index) => {
        const style = MOTORCYCLE_STYLES.find((candidate) => candidate.id === entry.bike);
        const bikeLabel = style ? `${style.name} · ${style.model}` : entry.bike;
        const isMe = myName && entry.username.toLowerCase() === myName;
        return `<li class="${isMe ? 'is-me' : ''}"><span class="pos">${index + 1}</span><span class="bike">${escapeHtml(entry.username)} · ${bikeLabel}</span><span class="finish-pos">P${entry.position}</span><span class="time">${formatRaceTime(entry.timeMs / 1000)}</span></li>`;
      }).join('');
      if (homeLeaderboardEmpty) homeLeaderboardEmpty.hidden = true;
      if (homeLeaderboardScope) homeLeaderboardScope.textContent = 'All riders';
      if (homeLeaderboardRider) {
        homeLeaderboardRider.textContent = getCloudUser() || riderProfile.rider.name || 'You';
      }
    } catch {
      // Server unreachable — keep the local board.
    }
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  syncIntroNameField();
  refreshHomeLeaderboard();
  refreshGlobalLeaderboard();

  // --- Phase 2 account UI (help screen profile section) ------------------
  const cloudUserInput = document.querySelector('#cloud-username');
  const cloudPasswordInput = document.querySelector('#cloud-password');
  const cloudLoginButton = document.querySelector('#cloud-login');
  const cloudRegisterButton = document.querySelector('#cloud-register');
  const cloudLogoutButton = document.querySelector('#cloud-logout');
  const cloudStatusEl = document.querySelector('#cloud-status');

  function setCloudStatus(message) {
    if (cloudStatusEl) cloudStatusEl.textContent = message;
  }

  function refreshCloudUI() {
    const signedIn = isSignedIn();
    const user = getCloudUser();
    if (cloudLoginButton) cloudLoginButton.hidden = signedIn;
    if (cloudRegisterButton) cloudRegisterButton.hidden = signedIn;
    if (cloudLogoutButton) cloudLogoutButton.hidden = !signedIn;
    if (cloudUserInput) cloudUserInput.hidden = signedIn;
    if (cloudPasswordInput) cloudPasswordInput.hidden = signedIn;
    setCloudStatus(signedIn
      ? `Signed in as ${user}. Your profile and laps sync to the server.`
      : 'Not signed in — progress stays on this device only.');
  }

  async function handleCloudAuth(mode) {
    const username = (cloudUserInput?.value || '').trim();
    const password = cloudPasswordInput?.value || '';
    if (!username || !password) {
      setCloudStatus('Enter a username and password first.');
      return;
    }
    setCloudStatus(mode === 'register' ? 'Creating account…' : 'Signing in…');
    try {
      const name = mode === 'register'
        ? await cloudRegister(username, password)
        : await cloudLogin(username, password);
      if (cloudPasswordInput) cloudPasswordInput.value = '';
      // Adopt the cloud profile if the account already has one;
      // otherwise push the local profile up as the starting point.
      const pulled = await pullProfileFromCloud();
      if (!pulled) syncProfileToCloud();
      refreshCloudUI();
      refreshGlobalLeaderboard();
      setCloudStatus(`Welcome, ${name}! Profile synced.`);
    } catch (error) {
      setCloudStatus(error.message || 'Could not reach the server.');
    }
  }

  cloudLoginButton?.addEventListener('click', () => handleCloudAuth('login'));
  cloudRegisterButton?.addEventListener('click', () => handleCloudAuth('register'));
  cloudLogoutButton?.addEventListener('click', async () => {
    await cloudLogout();
    refreshCloudUI();
    refreshHomeLeaderboard();
    setCloudStatus('Signed out. Progress stays on this device.');
  });
  refreshCloudUI();
  if (isSignedIn()) pullProfileFromCloud();

  profileNumberInput?.addEventListener('change', () => {
    const number = profileNumberInput.value.trim().slice(0, 4);
    profileNumberInput.value = number;
    updateProfile((profile) => {
      profile.rider.number = number;
    });
    redrawAllPlates();
    setProfileStatus(number ? `Plate number set to ${number}.` : 'Plate number cleared — using bike defaults.');
  });

  document.querySelector('#profile-export')?.addEventListener('click', () => {
    try {
      flushProfileStats();
      const blob = new Blob([JSON.stringify(riderProfile, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'bps-race-day-profile.json';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setProfileStatus('Profile exported as JSON.');
    } catch (error) {
      console.error('Unable to export the profile.', error);
      setProfileStatus('Export failed in this browser.');
    }
  });

  const profileImportInput = document.querySelector('#profile-import');
  document.querySelector('#profile-import-button')?.addEventListener('click', () => {
    profileImportInput?.click();
  });
  profileImportInput?.addEventListener('change', async () => {
    const file = profileImportInput.files?.[0];
    profileImportInput.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      replaceProfile(parsed);
      bestScore = riderProfile.lifetime.bestScore;
      bestRaceTime = riderProfile.bestTime;
      bestScoreValue.textContent = String(bestScore).padStart(6, '0');
      raceBestValue.textContent = bestRaceTime ? `Best ${formatRaceTime(bestRaceTime)}` : 'Best —';
      engineSoundEnabled = riderProfile.settings.sound;
      updateEngineSoundToggle();
      applyMotorcycleStyle(readMotorcycleStyle());
      redrawAllPlates();
      refreshProfileUI();
      setProfileStatus('Profile imported.');
    } catch (error) {
      console.error('Unable to import the profile.', error);
      setProfileStatus('That file is not a valid Race Day profile.');
    }
  });

  document.querySelector('#profile-reset')?.addEventListener('click', () => {
    if (!window.confirm('Reset your rider profile, stats and records? This cannot be undone.')) return;
    resetProfile();
    bestScore = 0;
    bestRaceTime = null;
    bestScoreValue.textContent = '000000';
    raceBestValue.textContent = 'Best —';
    engineSoundEnabled = true;
    updateEngineSoundToggle();
    applyMotorcycleStyle(readMotorcycleStyle());
    redrawAllPlates();
    refreshProfileUI();
    setProfileStatus('Profile reset. Fresh start — good luck out there.');
  });

  document.querySelector('#profile-copy-link')?.addEventListener('click', async () => {
    flushProfileStats();
    const payload = {
      n: riderProfile.rider.name || 'You',
      bt: riderProfile.bestTime ? Math.round(riderProfile.bestTime * 10) / 10 : null,
      w: riderProfile.lifetime.wins,
      r: riderProfile.lifetime.racesFinished,
      bs: riderProfile.lifetime.bestScore
    };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    const url = new URL(window.location.href);
    url.hash = `rider=${encoded}`;
    try {
      await navigator.clipboard.writeText(url.href);
      setProfileStatus('Profile link copied — share it anywhere.');
    } catch (error) {
      // Clipboard unavailable (permissions/insecure context): show the
      // link in the status line so it can be copied manually.
      setProfileStatus(url.href);
    }
  });

  // View-only shared profile: ?#rider=<base64> shows a toast summary.
  (function showSharedProfile() {
    const match = window.location.hash.match(/#rider=([A-Za-z0-9+/=]+)/);
    if (!match) return;
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob(match[1]))));
      const parts = [];
      if (data.bt) parts.push(`Best lap ${formatRaceTime(data.bt)}`);
      if (data.w) parts.push(`${data.w} win${data.w === 1 ? '' : 's'}`);
      if (data.r) parts.push(`${data.r} finishes`);
      if (data.bs) parts.push(`Best score ${String(data.bs).padStart(6, '0')}`);
      showToast(`🏁 ${data.n || 'A rider'} — ${parts.join(' · ') || 'new rider'}. Race Day Portfolio`);
    } catch (error) {
      // Malformed hash: ignore silently.
    }
  })();

  function openGarage() {
    if (crashing || replaying || gameOver || started) return;
    paused = true;
    keys.clear();
    clearTouchInput();
    bikeViewerOpen = true;
    bikeViewerScreen.hidden = false;
    // The welcome card would show through the translucent viewer and
    // hide the bikes — park it while the Garage is open.
    welcome.hidden = true;
    document.body.classList.add('bike-viewing');
    viewerStartRaceButton?.focus();
  }

  function closeGarage() {
    if (!bikeViewerOpen) return;
    bikeViewerOpen = false;
    bikeViewerScreen.hidden = true;
    bikeViewerScreen.classList.remove('is-dragging');
    document.body.classList.remove('bike-viewing');
    bikeViewerPointer = null;
    paused = !started;
    if (!started) welcome.hidden = false;
    startButton?.focus();
  }

  bikeViewerScreen.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    bikeViewerPointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY
    };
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

  // Click/tap a motorcycle in the showroom to spotlight it. The
  // ghosted bikes are transparent, so raycast against their meshes
  // directly (raycaster ignores material opacity).
  const viewerRaycaster = new THREE.Raycaster();
  const viewerPointerNdc = new THREE.Vector2();
  function pickViewerBike(clientX, clientY) {
    const rect = bikeViewerScreen.getBoundingClientRect();
    viewerPointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    viewerRaycaster.setFromCamera(viewerPointerNdc, bikeViewerCamera);
    const hits = viewerRaycaster.intersectObjects(
      viewerAvatars.map((entry) => entry.avatar.bike),
      true
    );
    if (!hits.length) return -1;
    let object = hits[0].object;
    while (object) {
      const index = viewerAvatars.findIndex((entry) => entry.avatar.bike === object);
      if (index >= 0) return index;
      object = object.parent;
    }
    return -1;
  }

  const stopBikeViewerDrag = (event) => {
    if (bikeViewerPointer && event?.clientX !== undefined) {
      const flickX = event.clientX - bikeViewerPointer.startX;
      const flickY = event.clientY - bikeViewerPointer.startY;
      const travelled = Math.hypot(flickX, flickY);
      if (travelled <= 8) {
        // A tap: select the clicked motorcycle, if any.
        const picked = pickViewerBike(event.clientX, event.clientY);
        if (picked >= 0 && picked !== viewerSpotlightIndex) {
          setViewerSpotlight(picked, true);
        }
      } else if (Math.abs(flickX) > 90 && Math.abs(flickY) < 60) {
        // A quick horizontal flick switches the spotlighted motorcycle.
        setViewerSpotlight(viewerSpotlightIndex + (flickX < 0 ? 1 : -1), true);
      }
    }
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
    if (bikeViewerOpen && !event.repeat && (key === 'arrowleft' || key === 'arrowright')) {
      event.preventDefault();
      setViewerSpotlight(viewerSpotlightIndex + (key === 'arrowright' ? 1 : -1), true);
    }
    if ((key === 'p' || key === 'escape') && !event.repeat && started && !bikeViewerOpen && helpScreen.hidden && !replaying && !gameOver && !crashing) {
      setPaused(!pauseOverlayOpen);
      return;
    }
    if (key === 'escape') {
      if (replaying) {
        finishCrashReplay();
      } else if (bikeViewerOpen) {
        closeGarage();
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
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushProfileStats();
      setPaused(true, 'hidden');
    }
  });
  window.addEventListener('beforeunload', flushProfileStats);
  gameCanvas.addEventListener('pointerdown', (event) => {
    if (
      event.button !== 0
      || !event.isPrimary
      // Touch/pen only: a mouse drag must never spawn the stick.
      || (event.pointerType !== 'touch' && event.pointerType !== 'pen')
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
  // Belt and braces: any of these must also drop the stick so it can
  // never linger on screen after the finger lifts.
  window.addEventListener('blur', () => clearTouchInput());
  document.addEventListener('pointerlockchange', () => clearTouchInput());
  gyroToggle.addEventListener('click', toggleGyroSteering);

  function handleViewportResize() {
    const { width, height } = getViewportSize();
    camera.aspect = width / height;
    camera.fov = replaying ? REPLAY_CAMERA_FOV : getCameraFov(width, height);
    camera.updateProjectionMatrix();
    bikeViewerCamera.aspect = width / height;
    bikeViewerCamera.updateProjectionMatrix();
    renderer.setPixelRatio(getPixelRatioCap());
    renderer.setSize(width, height);
  }
  window.addEventListener('resize', handleViewportResize, { passive: true });
  window.visualViewport?.addEventListener('resize', handleViewportResize, { passive: true });
  window.addEventListener('orientationchange', handleViewportResize, { passive: true });

  const cameraTarget = new THREE.Vector3();
  let cockpitCameraSnapped = false;
  const lookAtTarget = new THREE.Vector3();
  const smoothedLookTarget = new THREE.Vector3(0, 1, 0);
  const firstPersonOffset = new THREE.Vector3();
  // Automatic camera director: picks the shot from the race context
  // (launch, corners, straights, overtakes, off-track) instead of a
  // manual cycle. A dwell timer prevents rapid-fire cutting.
  // No behind-bike chase shot: it hides the player motorcycle
  // (worst around speed stage 2). POV cockpit stays — the bike's
  // bars/dash/tank are the frame. Indices: 0 cockpit, 1 side,
  // 2 front, 3 wheel, 4 drone, 5 topdown.
  const CAMERA_MODES = [
    { id: 'cockpit', label: 'Cockpit cam' },
    { id: 'side', label: 'Side tracking cam' },
    { id: 'front', label: 'Front chase cam' },
    { id: 'wheel', label: 'Low wheel cam' },
    { id: 'drone', label: 'Drone cam' },
    { id: 'topdown', label: 'Top-down drone cam' }
  ];
  let cameraModeIndex = 0;
  let cameraSnapRequested = true;
  let cameraDwell = 0;
  let cameraShotIndex = 0;
  let cameraInCorner = false;
  let cameraSmoothedCurvature = 0;

  function setCameraMode(index) {
    cameraModeIndex = ((index % CAMERA_MODES.length) + CAMERA_MODES.length) % CAMERA_MODES.length;
    cameraSnapRequested = true;
    cameraDwell = 0;
    const mode = CAMERA_MODES[cameraModeIndex];
    // External cams show the whole bike, so the rider comes back on.
    // Cockpit hides the rider (the bike is the viewpoint).
    const external = mode.id !== 'cockpit';
    avatar.body.visible = external && !replaying ? true : avatar.body.visible;
    avatar.head.visible = external && !replaying ? true : avatar.head.visible;
    if (mode.id === 'cockpit' && !replaying && !gameOver) {
      avatar.body.visible = false;
      avatar.head.visible = false;
    }
  }

  function pickAutoCameraShot() {
    const speed = Math.abs(vehicleSpeedKmh);
    const offRoad = Math.abs(lateralOffset) > 10.5;
    // A rival close ahead/behind makes for a dramatic overtake shot.
    const rivalNear = npcRacers.some((racer) => Math.abs(racer.s - playerS) < 22);
    let shot;
    // Finish-line hero shot: in the final stretch the director
    // always cuts to the FPV drone cam so the crossing is
    // captured from that angle, whatever came before.
    const metresToFinish = RACE_LENGTH_M - playerS;
    if (racePhase === 'racing' && metresToFinish < 120 && metresToFinish > -400) {
      shot = 4; // drone cam for the finish-line crossing + cool-down stop
    } else if (racePhase === 'grid') {
      shot = 2; // front chase on the grid
    } else if (offRoad) {
      shot = 0; // cockpit while off track (road ahead, no bike to lose)
    } else if (speed < 60) {
      shot = 2; // front chase at launch / slow corners
    } else if (cameraInCorner) {
      // Alternate side pan and top-down drone through a corner
      // sequence so long bends don't lock onto one angle.
      shot = cameraShotIndex % 2 === 0 ? 1 : 5;
    } else if (rivalNear && speed > 300) {
      shot = 3; // low wheel cam when battling
    } else if (speed > 380) {
      // Alternate POV cockpit and high drone chase at full chat.
      shot = cameraShotIndex % 2 === 0 ? 0 : 4;
    } else {
      shot = 0; // cockpit as the default cruise shot
    }
    // Hard guard: front chase is a grid/launch shot only. Above
    // 150 km/h it must never be returned, whatever branch fired
    // (e.g. a stale low-speed read during the launch transition).
    if (shot === 2 && racePhase !== 'grid' && speed > 150) {
      shot = cameraInCorner ? 1 : 0;
    }
    // Rotate through the contextual shots so long straights/cruises
    // still get variety instead of one locked angle. Front chase is
    // grid/launch-only, so rotation stays within the rolling shots.
    if (shot === cameraModeIndex && cameraDwell > 14) {
      const rotation = [0, 1, 3, 4, 5];
      cameraShotIndex = (cameraShotIndex + 1) % rotation.length;
      return rotation[cameraShotIndex];
    }
    return shot;
  }

  function updateAutoCamera(delta) {
    cameraDwell += delta;
    // Smooth the curvature signal and apply hysteresis: enter a
    // corner at 0.0075, leave at 0.0035, so S-bends don't strobe
    // the side cam on/off at every wiggle. Sample ahead of the
    // bike (speed-scaled, ~0.35s of travel) so the latch engages
    // BEFORE turn-in — sampling at the bike meant the cut to the
    // side/topdown shot landed mid-turn on the first corner,
    // which read as a camera glitch.
    const lookaheadM = Math.abs(vehicleSpeedKmh) / 3.6 * .35;
    const rawCurvature = Math.abs(trackCurvatureAt(playerS + lookaheadM));
    cameraSmoothedCurvature = THREE.MathUtils.damp(cameraSmoothedCurvature, rawCurvature, 1.2, delta);
    if (!cameraInCorner && cameraSmoothedCurvature > 0.0075) cameraInCorner = true;
    else if (cameraInCorner && cameraSmoothedCurvature < 0.0035) cameraInCorner = false;
    // Safety cuts bypass the dwell timer: never stay in the front
    // shot once rolling fast, and never stay in the side shot once
    // the corner is over. This stops a launch shot being held at
    // 400+ km/h just because it was picked at low speed.
    const speed = Math.abs(vehicleSpeedKmh);
    const currentId = CAMERA_MODES[cameraModeIndex].id;
    // Finish-line hero shot bypasses dwell/corner protection:
    // cut to the drone cam as soon as the final stretch begins
    // so the crossing is always framed from that angle.
    const metresToFinish = RACE_LENGTH_M - playerS;
    if (racePhase === 'racing' && metresToFinish < 120 && metresToFinish > -400 && currentId !== 'drone') {
      setCameraMode(4);
      return;
    }
    if (currentId === 'front' && racePhase !== 'grid' && speed > 150) {
      // Explicit non-front target: never re-pick through the
      // contextual picker here, it may hand front straight back.
      setCameraMode(cameraInCorner ? 1 : 0);
      return;
    }
    // (0 is cockpit now — the safe default when front must exit.)
    if (currentId === 'side' && !cameraInCorner && speed > 60) {
      setCameraMode(pickAutoCameraShot());
      return;
    }
    if (currentId === 'topdown' && !cameraInCorner && speed > 60) {
      setCameraMode(pickAutoCameraShot());
      return;
    }
    // Corner protection: while the latch is engaged, never cut
    // away from a corner shot (side/topdown) mid-bend — the
    // variety rotation and rivalNear branches must wait until
    // the corner releases. This was the first-turn flicker:
    // side cam entered, then rotation cut it away a beat later.
    if (cameraInCorner && (currentId === 'side' || currentId === 'topdown')) {
      return;
    }
    if (cameraDwell < 4) return;
    const shot = pickAutoCameraShot();
    if (shot !== cameraModeIndex) setCameraMode(shot);
  }

  function updateAvatar(delta, moveX, moveZ, active) {
    const speedLimit = getSpeedLimitKmh();
    if (playerFinished && !crashing) {
      // Cool-down stop: after crossing the line the bike brakes
      // to a halt inside the 5s slow-mo window (throttle ignored),
      // so the finish reads as a proper run-off in slow motion.
      const stopDeceleration = 340 * delta;
      vehicleSpeedKmh = Math.abs(vehicleSpeedKmh) <= stopDeceleration
        ? 0
        : vehicleSpeedKmh - Math.sign(vehicleSpeedKmh) * stopDeceleration;
    } else if (crashing && !replaying) {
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
    setDashboardSpeed(avatar.motorcycle, speed, speedLimit);
    if (active) {
      playerS += vehicleSpeedKmh / 3.6 * delta;
      // Lateral dynamics: steering accelerates lateral velocity, the
      // cornering force pushes the bike outward (proportional to
      // speed^2 x curvature, like a real centrifugal effect), and
      // damping bleeds it off. Hands-off in a bend the bike runs
      // wide and off the road — counter-steering is required.
      // Steering authority scales with speed so the bike cannot
      // slide sideways at a standstill.
      const speedMs = Math.abs(vehicleSpeedKmh) / 3.6;
      const speedFactor = THREE.MathUtils.clamp(speedMs / 16, 0, 1);
      const curvePressure = 1 + difficultyLevel * CURVE_PRESSURE_PER_LEVEL;
      const cornering = -trackCurvatureAt(playerS) * speedMs * speedMs * .16 * curvePressure;
      const steeringAccel = moveX * 26 * speedFactor;
      lateralVelocity += (cornering + steeringAccel) * delta;
      lateralVelocity *= Math.exp(-2.2 * delta);
      lateralVelocity = THREE.MathUtils.clamp(lateralVelocity, -22, 22);
      lateralOffset += lateralVelocity * delta;
    } else if (crashing && !replaying) {
      // Crash slide is owned by the crash animation in animate()
      // (crashSlideS/crashSlideLateral); keep playerS in sync so the
      // HUD/map/progress stay consistent without fighting it.
      playerS = crashSlideS;
      lateralOffset = crashSlideLateral;
    }
    const trackPoint = trackPointAt(playerS);
    avatar.group.position.set(
      trackPoint.x + trackPoint.normalX * lateralOffset,
      avatar.group.position.y,
      trackPoint.z + trackPoint.normalZ * lateralOffset
    );
    const offRoad = Math.abs(lateralOffset) > 10.5;
    updateRaceProgress(delta, speed, offRoad, active);
    // Once the player has crossed the finish line the run is over:
    // the cool-down stop must never crash, however wide it drifts.
    if (active && offRoad && !playerFinished) {
      offRoadDuration += delta;
      if (offRoadDuration >= 1.15) startCrash();
    } else if (active) {
      offRoadDuration = 0;
    }
    const heading = trackPoint.heading;
    // Yaw follows the bike's actual velocity direction: track heading
    // plus the slip angle from lateral velocity. Hands-off the nose
    // points where the bike is sliding, not magically along the road.
    const slipAngle = active
      ? Math.atan2(lateralVelocity, Math.max(Math.abs(vehicleSpeedKmh) / 3.6, 1))
      : 0;
    avatar.group.rotation.y = dampAngle(avatar.group.rotation.y, heading - slipAngle, 5, delta);
    avatar.motorcycle.frontAssembly.rotation.y = active
      ? moveX * avatar.motorcycle.specs.maxSteeringAngle
      : 0;
    if (Math.abs(vehicleSpeedKmh) > .01) {
      const spin = vehicleSpeedKmh * delta / (3.6 * .36);
      avatar.wheels.forEach((wheel) => {
        wheel.rotation.x = (wheel.rotation.x + spin) % (Math.PI * 2);
      });
    }
    if (!crashing) {
      // Lean only with speed: at a standstill the bike must stay upright,
      // otherwise the curve term tips it over and it slides left on its own.
      // Lean comes from the cornering demand plus the rider's steering
      // input, so counter-steering visibly leans the bike into the bend.
      const leanSpeedFactor = THREE.MathUtils.clamp(Math.abs(vehicleSpeedKmh) / 60, 0, 1);
      const curveLean = THREE.MathUtils.clamp(trackCurvatureAt(playerS) * 90, -.65, .65);
      const lean = THREE.MathUtils.clamp((curveLean - moveX * .38) * leanSpeedFactor, -.65, .65);
      avatar.bike.rotation.z = THREE.MathUtils.damp(avatar.bike.rotation.z, lean, 5, delta);
    }
  }

  function stepMotorcyclePhysics(delta) {
    // Pause while crashing: the fall animation owns the bike's height and
    // rotation then; physics would fight it and leave the bike floating
    // or sunk into the grass.
    if (!motorcyclePhysics || bikeViewerOpen || replaying || gameOver || crashing) return;

    // Physics only settles the suspension height. Feed Rapier an upright
    // yaw-only pose (never the visual lean) so the body cannot tip and
    // slide sideways on its own. X/Z and yaw stay owned by the arcade
    // movement; only the settled height comes back out.
    //
    // IMPORTANT: feed a FIXED ride-height pose (surface height), never the
    // bike's current world Y. bike.position.y is written from the physics
    // state below, so feeding it back creates a feedback loop: if the body
    // ever dips below raycast reach, its preserved downward velocity walks
    // the visual bike down forever (the "falling from the sky" bug).
    const rootPosition = avatar.bike.getWorldPosition(new THREE.Vector3());
    const yaw = avatar.group.rotation.y;
    const rootRotation = new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    const feedY = surfaceHeightAt(playerS, lateralOffset) + 0.12;
    motorcyclePhysics.setRootPose(
      { x: rootPosition.x, y: feedY, z: rootPosition.z },
      { x: rootRotation.x, y: rootRotation.y, z: rootRotation.z, w: rootRotation.w }
    );
    motorcyclePhysics.setControls({
      throttle: 0,
      steering: 0,
      frontBrake: false,
      rearBrake: false
    });
    const { state } = motorcyclePhysics.update(delta);
    // Apply only the settled height; keep arcade X/Z and visual lean.
    // state.position is world-space; bike.position is local to the avatar
    // group, so convert through the group's world Y. On the grass the
    // physics ground is the asphalt level, so blend the visual height
    // down to the grass surface to avoid sinking/floating at the verge.
    const surfaceY = surfaceHeightAt(playerS, lateralOffset);
    const asphaltY = -.065;
    const grassBlend = THREE.MathUtils.clamp((asphaltY - surfaceY) / (asphaltY + .15), 0, 1);
    avatar.bike.position.y = state.position.y - avatar.group.position.y - grassBlend * .085;
    avatar.motorcycle.setSuspension(
      state.groundContacts.front.compression,
      state.groundContacts.rear.compression
    );
    physicsDebugView?.update();
  }

  async function initializeMotorcyclePhysics() {
    physicsInitializationStarted = true;
    const buildId = ++physicsBuildId;
    physicsDebugView?.dispose();
    physicsDebugView = null;
    motorcyclePhysics?.dispose();
    motorcyclePhysics = null;
    try {
      const { MotorcycleDynamics } = await import('../src/physics/RapierAdapter.js?v=186');
      if (buildId !== physicsBuildId) return;
      const position = avatar.bike.getWorldPosition(new THREE.Vector3());
      const yawRotation = new THREE.Quaternion().setFromAxisAngle(
        THREE.Object3D.DEFAULT_UP,
        avatar.group.rotation.y
      );
      const dynamics = await MotorcycleDynamics.create({
        motorcycleSpecs: avatar.motorcycle.specs,
        initialPosition: { x: position.x, z: position.z },
        initialRotation: { x: yawRotation.x, y: yawRotation.y, z: yawRotation.z, w: yawRotation.w },
        groundHeight: -0.065,
        gravity: { x: 0, y: -9.81, z: 0 }
      });
      if (buildId !== physicsBuildId) {
        dynamics.dispose();
        return;
      }
      motorcyclePhysics = dynamics;
      physicsReady = true;
      if (startButton) {
        startButton.disabled = false;
        startButton.innerHTML = 'Let\'s go <span aria-hidden="true">↗</span>';
      }
      physicsDebugView = new PhysicsDebugView(scene, motorcyclePhysics, physicsDebugRequested);
      // Settle suspension height only — do not move the bike to the
      // physics body's world position (arcade movement owns X/Z/yaw).
      const settled = motorcyclePhysics.update(1 / 60).state;
      avatar.bike.position.y = settled.position.y - avatar.group.position.y;
      avatar.motorcycle.setSuspension(
        settled.groundContacts.front.compression,
        settled.groundContacts.rear.compression
      );
    } catch (error) {
      if (buildId === physicsBuildId) {
        console.error('Rapier motorcycle physics could not initialize; the existing ride remains available.', error);
        // Never trap the player behind a loading gate: if the physics
        // CDN fails, let them ride without it.
        physicsReady = true;
        if (startButton) {
          startButton.disabled = false;
          startButton.innerHTML = 'Let\'s go <span aria-hidden="true">↗</span>';
        }
      }
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.code !== 'F3' || !physicsDebugView) return;
    event.preventDefault();
    physicsDebugView.setEnabled(!physicsDebugView.enabled);
  });

  function animate() {
    requestAnimationFrame(animate);
    const rawDelta = Math.min(clock.getDelta(), .05);
    // Slow-motion finish: engage in the final 60m so the ease-in
    // is visible before the line, hold at 0.2x through the
    // crossing and stop. raceClock advances in real time so the
    // results delay stays 5s; everything else uses delta.
    const metresToFinishNow = RACE_LENGTH_M - playerS;
    const slowmoWanted = finishSlowmo
      || (racePhase === 'racing' && !playerFinished && metresToFinishNow < FINISH_SLOWMO_START_M && metresToFinishNow > 0);
    finishSlowmoBlend = THREE.MathUtils.damp(
      finishSlowmoBlend, slowmoWanted ? 1 : 0, 2.2, rawDelta
    );
    if (finishVignette) finishVignette.style.opacity = String(finishSlowmoBlend);
    const timeScale = 1 - finishSlowmoBlend * (1 - FINISH_SLOWMO_SCALE);
    const delta = rawDelta * timeScale;
    let moveX = 0;
    let moveZ = 0;
    const gameActive = !paused && started && helpScreen.hidden && !bikeViewerOpen && !crashing && !gameOver;
    const raceRunning = gameActive && racePhase === 'racing';
    if (gameActive && racePhase === 'grid') updateCountdown(delta);
    else if (racePhase === 'racing') countdownValue.hidden = true;
    if (raceRunning) raceClock += rawDelta;
    if (raceRunning && !playerFinished && playerS >= RACE_LENGTH_M) {
      finishPlayerRace();
    }
    updateNpcRacers(delta, raceRunning);
    if (started && !bikeViewerOpen) updateRaceHud(delta);
    if (playerFinished && !raceResultsShown && raceClock >= (resultsReadyAt ?? Infinity)
      && npcRacers.every((racer) => racer.finished)) {
      showRaceResults();
    }
    if (launchPrompt && !launchPrompt.hidden && Math.abs(vehicleSpeedKmh) > 25) {
      launchPrompt.hidden = true;
    }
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
      // Hold the grid until the lights go green: no throttle, no launch.
      if (racePhase === 'grid') moveZ = 0;
    }
    if (gameActive && !crashing) updateAutoCamera(delta);
    updateAvatar(delta, moveX, moveZ, gameActive);
    // Keep the shadow camera centred on the rider anywhere on the loop.
    sunLight.position.set(avatar.group.position.x - 24, 34, avatar.group.position.z + 15);
    sunLight.target.position.copy(avatar.group.position);
    updateInlineFourEngineSound(Math.abs(vehicleSpeedKmh), getSpeedLimitKmh(), moveZ < 0, gameActive);
    let fallAmount = 0;
    if (crashing) {
      crashProgress = Math.min(1, crashProgress + delta / 1.6);
      fallAmount = THREE.MathUtils.smoothstep(crashProgress, 0, 1);
      const speedAtCrash = Math.abs(vehicleSpeedKmh);
      // Slide: the bike keeps travelling along the track, decelerating,
      // and drifts outward as it goes down.
      crashSlideS += (speedAtCrash / 3.6) * delta * (1 - fallAmount * .55);
      crashSlideLateral += crashDirection * Math.min(4.5, speedAtCrash / 90) * delta * (1 - fallAmount);
      const slidePoint = trackPointAt(crashSlideS);
      avatar.group.position.x = slidePoint.x + slidePoint.normalX * crashSlideLateral;
      avatar.group.position.z = slidePoint.z + slidePoint.normalZ * crashSlideLateral;
      avatar.group.rotation.y = slidePoint.heading;
      // Tumble: roll onto the side with a bounce, plus a slow end-over
      // rotation while it slides. A highside launches the bike up and
      // flips it end-over-end before it comes down (reference photo 3).
      crashTumble += delta * (2.2 * (1 - fallAmount) + .4);
      crashBounce = Math.abs(Math.sin(crashProgress * Math.PI * 2.2)) * .16 * (1 - crashProgress);
      const surfaceY = surfaceHeightAt(crashSlideS, crashSlideLateral);
      let highsideLift = 0;
      let highsidePitch = 0;
      if (crashHighside) {
        const flip = THREE.MathUtils.clamp(crashProgress / .45, 0, 1);
        highsideLift = Math.sin(flip * Math.PI) * 1.5;
        highsidePitch = flip * Math.PI * 1.5;
      }
      avatar.group.position.y = surfaceY - .38 * fallAmount + crashBounce + highsideLift;
      avatar.bike.rotation.z = crashDirection * (1.42 * fallAmount + Math.sin(crashTumble) * .18 * (1 - fallAmount));
      avatar.bike.rotation.x = .16 * fallAmount + Math.sin(crashTumble * .7) * .1 * (1 - fallAmount) - highsidePitch;
      avatar.bike.rotation.y = -crashDirection * .12 * fallAmount + Math.sin(crashTumble * .5) * .08;
      // Rider separates: launched up/out, tumbling independently, ending
      // on his back sliding away from the bike (reference photos 1/2/4).
      const riderLaunch = Math.min(1, crashProgress * 2.4);
      const riderSlide = Math.max(0, crashProgress - .25) * 2.2;
      avatar.body.position.set(
        crashDirection * (riderLaunch * 1.1 + riderSlide * .5),
        Math.sin(riderLaunch * Math.PI) * .85 - fallAmount * .55,
        riderLaunch * 1.6 + riderSlide * 1.4
      );
      avatar.body.rotation.set(
        -riderLaunch * 2.4 - fallAmount * .9,
        crashDirection * riderLaunch * .8,
        crashDirection * riderLaunch * 1.9
      );
      avatar.head.position.set(
        crashDirection * riderLaunch * .25,
        1.27 + Math.sin(riderLaunch * Math.PI) * .3 - fallAmount * .75,
        -0.13 + riderLaunch * .5 + riderSlide * .8
      );
      avatar.head.rotation.set(-riderLaunch * 1.8 - fallAmount * .7, crashDirection * riderLaunch * .6, crashDirection * riderLaunch * 1.2);
      // Sparks while metal scrapes, dust when it digs into the verge,
      // and one big debris burst when the bike first hits the ground.
      if (crashProgress < .85) {
        const contact = new THREE.Vector3(
          avatar.group.position.x,
          Math.max(surfaceY + .05, .03),
          avatar.group.position.z
        );
        emitCrashParticles(contact, 3, 5, 0);
        if (Math.abs(crashSlideLateral) > 10.5) emitCrashParticles(contact, 2, 2.5, 1);
        if (!crashDebrisBurstDone && crashProgress > .18) {
          crashDebrisBurstDone = true;
          emitCrashParticles(contact, 46, 9, 0);
          emitCrashParticles(contact, 30, 5, 1);
          crashShake = Math.min(.6, crashShake + .35);
        }
        // Shatter fence segments the slide reaches (bike or rider).
        const riderWorldX = avatar.group.position.x + avatar.body.position.x;
        const riderWorldZ = avatar.group.position.z + avatar.body.position.z;
        barriers.segments.forEach((segment) => {
          if (segment.broken) return;
          const bikeDist = Math.hypot(segment.x - avatar.group.position.x, segment.z - avatar.group.position.z);
          const riderDist = Math.hypot(segment.x - riderWorldX, segment.z - riderWorldZ);
          if (bikeDist < 3.2 || riderDist < 2.6) {
            barriers.breakSegment(segment);
            spawnCrashDebris(new THREE.Vector3(segment.x, .7, segment.z), 6, 7);
            emitCrashParticles(new THREE.Vector3(segment.x, .5, segment.z), 14, 5, 1);
            crashShake = Math.min(.6, crashShake + .25);
          }
        });
      }
      crashShake = Math.max(0, crashShake - delta * 1.4) + (crashProgress < .3 ? delta * 2.2 : 0);
      crashShake = Math.min(crashShake, .5);
    }
    updateCrashParticles(delta);
    updateCrashDebris(delta);
    if (!replaying && !gameOver && (gameActive || crashing)) captureReplayFrame(delta);
    if (crashing && crashProgress >= 1 && !replaying && !gameOver) beginCrashReplay();
    if (replaying) updateCrashReplay(delta);
    stepMotorcyclePhysics(delta);
    updateAdvertisementBoards();
    drawTrackMap(delta);
    renderRaceoverHero(delta);
    renderResultsHero(delta);
    // Mirror the live circuit map into the race-over card thumbnail.
    if (!gameOverScreen.hidden) {
      const thumb = document.querySelector('#raceover-map-canvas');
      const thumbContext = thumb?.getContext('2d');
      if (thumb && thumbContext) {
        thumbContext.clearRect(0, 0, thumb.width, thumb.height);
        thumbContext.drawImage(trackMapCanvas, 0, 0, thumb.width, thumb.height);
      }
    }
    if (!raceResultsScreen.hidden) {
      const thumb = document.querySelector('#results-map-canvas');
      const thumbContext = thumb?.getContext('2d');
      if (thumb && thumbContext) {
        thumbContext.clearRect(0, 0, thumb.width, thumb.height);
        thumbContext.drawImage(trackMapCanvas, 0, 0, thumb.width, thumb.height);
      }
    }

    if (bikeViewerOpen) {
      updateViewerShowroom(delta);
      // Pan the camera target to the spotlighted bike in the row.
      bikeViewerTarget.x = THREE.MathUtils.damp(bikeViewerTarget.x, viewerSpotlightX, 6, delta);
      // Pull the viewer camera back on narrow screens so the whole bike
      // fits horizontally instead of being cropped by the aspect ratio.
      const viewerAspect = bikeViewerCamera.aspect || 1;
      const fitScale = viewerAspect < 1 ? THREE.MathUtils.clamp(1.15 / viewerAspect, 1, 1.9) : 1;
      const effectiveDistance = bikeViewerDistance * fitScale;
      const horizontalDistance = Math.cos(bikeViewerPitch) * effectiveDistance;
      bikeViewerCamera.position.set(
        bikeViewerTarget.x + Math.sin(bikeViewerYaw) * horizontalDistance,
        bikeViewerTarget.y + Math.sin(bikeViewerPitch) * effectiveDistance,
        bikeViewerTarget.z + Math.cos(bikeViewerYaw) * horizontalDistance
      );
      bikeViewerCamera.lookAt(bikeViewerTarget);
      renderer.render(bikeViewerScene, bikeViewerCamera);
    } else if (replaying || (gameOver && crashing)) {
      const heading = avatar.group.rotation.y;
      // Bike nose faces local -Z: forward = (-sin, 0, -cos). Put the
      // camera ahead-right of the bike looking back at the fall, high
      // enough to stay clear of the track barriers.
      replayCameraOffset.set(3.4, 2.8, -6.4).applyAxisAngle(THREE.Object3D.DEFAULT_UP, heading);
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
      if (crashShake > .01) {
        const shakeTime = performance.now() * .03;
        camera.position.x += Math.sin(shakeTime * 1.7) * crashShake * .12;
        camera.position.y += Math.cos(shakeTime * 2.3) * crashShake * .1;
      }
      camera.lookAt(replayLookTarget);
      renderer.render(scene, camera);
    } else {
      // Ride cameras. The bike root is a child of the avatar group, so its
      // world position is the group position plus the bike's local offset
      // (lean/suspension height). Forward = (-sin, 0, -cos) of group yaw.
      const heading = avatar.group.rotation.y;
      const mode = CAMERA_MODES[cameraModeIndex].id;
      const baseX = avatar.group.position.x + avatar.bike.position.x;
      const baseY = avatar.group.position.y + avatar.bike.position.y;
      const baseZ = avatar.group.position.z + avatar.bike.position.z;
      const forwardX = -Math.sin(heading);
      const forwardZ = -Math.cos(heading);
      const rightX = Math.cos(heading);
      const rightZ = -Math.sin(heading);
      // Defaults are the POV cockpit shot (mode 0 falls through).
      let offsetX = 0;
      let offsetY = 2.06 - .45 * fallAmount;
      let offsetZ = 1.7;
      let lookAhead = 24;
      let lookHeight = 2.08 - fallAmount * .35;
      let lerpRate = 18;
      // How strongly the look target is pulled onto the bike
      // itself (0 = pure ahead-of-bike, 1 = dead centre on bike).
      // External shots keep the player bike centred; cockpit
      // keeps centreBias 0 (road ahead, bike is the viewpoint).
      let centreBias = 0;
      if (mode === 'side') {
        // Trackside pan: look target sits on the bike itself
        // (zero lead) and the camera is closer, so the rider
        // cannot drift out of frame mid-bend.
        offsetX = 5.2; offsetY = 1.25; offsetZ = 1;
        lookAhead = 0; lookHeight = .9; lerpRate = 3.2; centreBias = 1;
      } else if (mode === 'front') {
        // Ahead of the bike and raised, looking back at the rider
        // coming at camera with the track visible behind them.
        // Closer than before so the bike reads large, not a speck.
        offsetX = 1; offsetY = 2.2; offsetZ = -6.5;
        lookAhead = -1; lookHeight = 1.1; lerpRate = 6; centreBias = .8;
      } else if (mode === 'wheel') {
        // Low ahead of the front wheel, looking back along the bike.
        // Pulled well back and centred so the whole bike stays in
        // frame instead of cropping at the edge.
        offsetX = 1.4; offsetY = .8; offsetZ = -5.5;
        lookAhead = -1.5; lookHeight = .85; lerpRate = 10; centreBias = .85;
      } else if (mode === 'drone') {
        // FPV drone chase: high rear-quarter with the track
        // sweeping past underneath (reference video). Close
        // enough that the bike reads large, still centred.
        // During the slow-mo finish, pull back and raise so the
        // gantry/line stays in frame behind the bike.
        if (finishSlowmoBlend > .05) {
          // Slow-mo finish framing: pulled back and raised so
          // bike + gantry + line stay together in frame through
          // the crossing and the stop. Fixed offsets (no settle
          // interpolation) keep the framing stable.
          offsetX = 3.5; offsetY = 5.6; offsetZ = 8.5;
          lookAhead = 2; lookHeight = .8; lerpRate = 3.5; centreBias = .6;
        } else {
          offsetX = 2.2; offsetY = 3.6; offsetZ = 4.8;
          lookAhead = 5; lookHeight = .6; lerpRate = 4.5; centreBias = .7;
        }
      } else if (mode === 'topdown') {
        // Near-vertical drone: almost overhead, looking down at
        // the bike with the circuit unrolling beneath it. Low
        // enough that the bike is clearly readable from above.
        offsetX = 0; offsetY = 7.5; offsetZ = 2.2;
        lookAhead = 2; lookHeight = 0; lerpRate = 5; centreBias = .9;
      }
      firstPersonOffset.set(offsetX, offsetY, offsetZ).applyAxisAngle(THREE.Object3D.DEFAULT_UP, heading);
      cameraTarget.set(baseX + firstPersonOffset.x, baseY + firstPersonOffset.y, baseZ + firstPersonOffset.z);
      if (cameraSnapRequested || !cockpitCameraSnapped || camera.position.distanceToSquared(cameraTarget) > 400) {
        camera.position.copy(cameraTarget);
        cockpitCameraSnapped = true;
        cameraSnapRequested = false;
      } else camera.position.lerp(cameraTarget, 1 - Math.exp(-delta * lerpRate));
      // Blend the ahead-of-bike look point toward the bike itself
      // so the player motorcycle stays near frame centre in every
      // external shot (cockpit keeps centreBias 0: road ahead).
      const aheadX = baseX + forwardX * lookAhead;
      const aheadZ = baseZ + forwardZ * lookAhead;
      lookAtTarget.set(
        aheadX + (baseX - aheadX) * centreBias,
        baseY + lookHeight,
        aheadZ + (baseZ - aheadZ) * centreBias
      );
      // Damp the look target so heading changes pan the view smoothly
      // instead of snapping with every yaw update. On a camera
      // switch (snap frame) copy it outright: lerping from the old
      // shot's target swung the view sideways for ~1s on the first
      // curve (the "shift right then correct" glitch).
      if (cameraSnapRequested || !cockpitCameraSnapped) {
        smoothedLookTarget.copy(lookAtTarget);
      } else {
        smoothedLookTarget.lerp(lookAtTarget, 1 - Math.exp(-delta * 10));
      }
      camera.lookAt(smoothedLookTarget);
      // Framing safety for external cams: if the bike has drifted
      // outside the central frame (projected NDC beyond the
      // per-mode limit), cut straight to cockpit instead of
      // holding an empty or edge-cropped shot. This overrides
      // corner protection — an empty frame is never acceptable,
      // even mid-bend. Cockpit is exempt (bike is the viewpoint).
      if (mode !== 'cockpit' && !cameraSnapRequested) {
        const limit = mode === 'side' ? .55 : .65;
        const bikeScreen = new THREE.Vector3(baseX, baseY + .9, baseZ).project(camera);
        if (Math.abs(bikeScreen.x) > limit || Math.abs(bikeScreen.y) > limit) {
          setCameraMode(0);
        }
      }
      if (crashing && mode === 'cockpit') camera.rotateZ(crashDirection * fallAmount * 1.15);
      renderer.render(scene, camera);
    }
  }

  if (startButton) {
    startButton.disabled = true;
    startButton.innerHTML = 'Loading physics…';
  }
  void initializeMotorcyclePhysics();
  animate();
}

createPortfolioGame();

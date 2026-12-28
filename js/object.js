/*
 * The chrome object: one closed band, swept along a looping curve, that swells,
 * thins and makes three half-turns before it meets itself again.
 * Its place on screen comes from the empty .stage box in each section.
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, MeshPhysicalMaterial, MeshBasicMaterial,
  BufferGeometry, Float32BufferAttribute, BoxGeometry, PlaneGeometry, BackSide, DoubleSide,
  Vector3, Curve, PMREMGenerator, ACESFilmicToneMapping, Group,
} from 'three';

const TAU = Math.PI * 2;
const SPIN = 0.5;                                              // radians per second: one turn in about 13 s

/* The tightest bend has a radius of about 0.55. Keep the band's half-width (below) under that,
   or it folds into itself and shows creases. */
class Loop extends Curve {
  getPoint(u, out = new Vector3()) {
    const a = u * TAU;
    const r = 1 + 0.26 * Math.cos(2 * a + 0.5);
    return out.set(
      r * Math.cos(a) + 0.05 * Math.sin(3 * a),
      r * Math.sin(a) * 0.95,
      0.42 * Math.sin(2 * a),
    ).multiplyScalar(1.12);
  }
}

function bandGeometry(along = 420, around = 64) {
  const curve = new Loop();
  const { normals, binormals } = curve.computeFrenetFrames(along, true);
  const pos = [];
  const index = [];
  const p = new Vector3();
  for (let i = 0; i < along; i++) {
    const u = i / along;
    curve.getPointAt(u, p);
    const turn = u * Math.PI * 3;                            // three half-turns
    const wide = 0.36 + 0.1 * Math.sin(u * TAU + 0.8);
    const thin = 0.18 + 0.045 * Math.cos(u * TAU * 2);
    const n = normals[i], b = binormals[i];
    for (let j = 0; j < around; j++) {
      const v = (j / around) * TAU;
      const x = Math.cos(v) * wide, y = Math.sin(v) * thin;
      const cx = x * Math.cos(turn) - y * Math.sin(turn);
      const cy = x * Math.sin(turn) + y * Math.cos(turn);
      pos.push(p.x + n.x * cx + b.x * cy, p.y + n.y * cx + b.y * cy, p.z + n.z * cx + b.z * cy);
    }
  }
  for (let i = 0; i < along; i++) {
    const last = i === along - 1;
    for (let j = 0; j < around; j++) {
      // An odd number of half-turns joins each point to the one opposite.
      const shift = last ? around / 2 : 0;
      const i2 = last ? 0 : i + 1;
      const a = i * around + j;
      const b = i * around + ((j + 1) % around);
      const c = i2 * around + ((j + shift) % around);
      const d = i2 * around + ((j + 1 + shift) % around);
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  g.center();
  g.computeBoundingSphere();
  return g;
}

/* A small photo studio, seen only as reflections: grey room, white softboxes, black flags. */
function studio(renderer) {
  const scene = new Scene();
  const basic = (v, side) => { const m = new MeshBasicMaterial({ side }); m.color.setScalar(v); return m; };
  // The room fades from a pale ceiling to a near-black floor, so no reflection is ever flat.
  const room = new BoxGeometry(20, 20, 20, 1, 24, 1);
  const shade = [];
  for (let i = 0; i < room.attributes.position.count; i++) {
    const h = room.attributes.position.getY(i) / 20 + 0.5;
    const v = 0.015 + 0.75 * h * h * h;
    shade.push(v, v, v);
  }
  room.setAttribute('color', new Float32BufferAttribute(shade, 3));
  scene.add(new Mesh(room, new MeshBasicMaterial({ side: BackSide, vertexColors: true })));
  const panel = (w, h, v, x, y, z) => {
    const m = new Mesh(new PlaneGeometry(w, h), basic(v, DoubleSide));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(9, 4, 7, 0, 8, 2);
  panel(2.2, 11, 5, -8, 1, 3);
  panel(4, 7, 1.6, 8, 2, 1);
  panel(12, 1.2, 2.4, 0, -6, 6);
  panel(5, 5, 0.6, 2, 1, 9);
  panel(6, 3, 1.2, -3, -3, -8);
  panel(1.4, 9, 0, -5, 1, 6);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.015).texture;
  pmrem.dispose();
  return env;
}

const sectionOf = (el) => el.closest('section');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

export function start({ reduced }) {
  const canvas = document.getElementById('object');
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.toneMapping = ACESFilmicToneMapping;

  const scene = new Scene();
  scene.environment = studio(renderer);
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.z = 14;

  const geometry = bandGeometry();
  const mesh = new Mesh(geometry, new MeshPhysicalMaterial({ color: 0xe4e3df, metalness: 1, roughness: 0.07 }));
  const holder = new Group();
  holder.add(mesh);
  scene.add(holder);
  const diameter = geometry.boundingSphere.radius * 2;

  const stages = [...document.querySelectorAll('.stage')];
  const heroNext = document.querySelector('.stage-next');
  const hero = sectionOf(stages[0]);
  const sections = stages.map(sectionOf);
  let W = 0, H = 0, worldH = 0;

  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    worldH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
  }

  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.width, r.height) * 1.12, bottom: r.bottom };
  };

  /* Stay on one section's stage, then travel to the next while its section slides in. */
  function target() {
    let i = 0, t = 0;
    for (let k = 1; k < sections.length; k++) {
      const wait = k === 1 ? 0.35 : 0;                          // leave the hero line readable first
      const p = clamp01((H * (1 - wait) - sections[k].getBoundingClientRect().top) / (H * (0.8 - wait)));
      if (p > 0) { i = k - 1; t = p; }
    }
    let a = box(stages[i]);
    if (i === 0) {                                             // inside the pinned hero: come forward
      const n = box(heroNext);
      const p = smooth(Number(hero.style.getPropertyValue('--p')) || 0);
      a = { x: mix(a.x, n.x, p), y: mix(a.y, n.y, p), size: mix(a.size, n.size, p), bottom: n.bottom };
    }
    const b = box(stages[Math.min(i + 1, stages.length - 1)]);
    // If the object had already scrolled out of view, let it ride in with the next
    // section instead of crossing the text in between.
    const travelled = H - sections[Math.min(i + 1, sections.length - 1)].getBoundingClientRect().top;
    if (t > 0 && a.bottom + travelled < H * 0.15) return b;
    // On phones the About text fills the screen, so do the same between hero and About.
    if (i === 0 && W <= 900) return a.bottom < 0 ? b : a;
    const e = smooth(t);
    const dip = W > 900 ? 0.35 : 0.7;                          // smaller on phones, where it passes text
    return { x: mix(a.x, b.x, e), y: mix(a.y, b.y, e), size: mix(a.size, b.size, e) * (1 - dip * Math.sin(Math.PI * e)) };
  }

  let turn = scrollY;
  let last = performance.now();
  let idle = 0;
  let age = 0;

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    idle += dt * SPIN * (reduced ? 0.6 : 1);                    // always turning, gentler with reduced motion
    age += dt;
    // Opening: after the photo lands, spin up from nothing with a slight overshoot.
    const g = reduced ? 1 : clamp01((age - 0.9) / 1.3) - 1;
    const grow = reduced ? 1 : 1 + 2.2 * g ** 3 + 1.2 * g ** 2;
    turn = reduced ? 0 : mix(turn, scrollY, 1 - Math.exp(-dt * 7));

    const s = target();
    const unit = worldH / H;
    holder.position.set((s.x - W / 2) * unit, (H / 2 - s.y) * unit, 0);
    holder.scale.setScalar(Math.max(0.0001, (s.size * grow * unit) / diameter));
    const spin = turn / Math.max(H, 1);
    mesh.rotation.set(0.35 + spin * 0.55, 0.5 + spin * 1.25 + idle - (reduced ? 0 : 3 * g * g), spin * 0.3);
    renderer.render(scene, camera);
  }

  const loop = (now) => { draw(now); requestAnimationFrame(loop); };

  resize();
  addEventListener('resize', resize);
  requestAnimationFrame(loop);
}

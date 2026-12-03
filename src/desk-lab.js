// A bench for one line drawing at a time: /desk-lab.html?d=mac (mac, tower, otherPhone; a throwaway copy of lab.js for machine-desk.js) &t=seconds freezes it at a moment, &ry= turns it.
import * as THREE from 'three';
import { pens } from './drawings.js';
import { mac, tower, otherPhone } from './machine-desk.js';
const DRAW = { mac, tower, otherPhone };
const q = new URLSearchParams(location.search), cv = document.getElementById('c'), renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }), d = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(1); const pen = pens(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 2000), m = DRAW[q.get('d') || 'mac'](pen), root = new THREE.Group(); root.add(m.group); scene.add(root);
const light = q.get('light'); if (light) { document.body.style.background = '#e5e5e5'; pen.look({ dark: false, v: { ink: '#0c0c0c' }, accent: '#f05a24' }); }
function frame(now) { requestAnimationFrame(frame); const w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width !== w || cv.height !== h) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const t = q.has('t') ? +q.get('t') : now / 1000, s = m.size * 2.9; cam.position.set(s * 0.62, s * 0.5, s * 0.82); cam.lookAt(0, m.lift || 0, 0); pen.size(w, h, d); root.rotation.y = q.has('ry') ? +q.get('ry') : t * 0.25; m.tick(t); renderer.render(scene, cam); }
requestAnimationFrame(frame);

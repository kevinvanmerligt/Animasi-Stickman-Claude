import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ================= CONFIG: edit di sini ================= */
const CONFIG = {
  duration: 28.1,
  logo: 'img/cgs logo putih.png', // logo CGS (PNG transparan)
  contact: { wa: 'WA  +62-821-2424-2386', ig: 'IG  @ciptagrahasoftware', web: 'WEB  cipragrahasoftware.com' },
  discount: '26%',
  // batas scene (detik). Disesuaikan dengan vo.mp3 (28.03s).
  bounds: [0, 5.8, 10.5, 18.7, 23.3, 28.1],
  // subtitle: [mulai, selesai, teks]. Huruf kecil, 1-3 kata.
  captions: [
    [0.0, 0.9, 'masih catat'], [0.9, 1.9, 'penjualan pakai buku?'], [2.2, 3.0, 'stok berantakan'],
    [3.05, 4.55, 'laporan selalu telat'], [4.65, 5.7, 'bikin pusing!'],
    [5.9, 6.7, 'tenang'], [6.7, 8.0, 'hari ini 12.12'], [8.0, 9.0, 'hari spesial dari'], [9.0, 10.35, 'cipta graha software'],
    [10.65, 11.7, 'kami buatkan'], [11.7, 12.6, 'aplikasi desktop'], [12.6, 13.85, 'sesuai alur usahamu'],
    [14.1, 14.85, 'kasir'], [14.9, 15.5, 'stok'], [15.5, 16.55, 'laporan penjualan'], [16.75, 18.6, 'rapi & otomatis'],
    [18.85, 20.1, 'khusus 12.12'], [20.1, 21.8, 'diskon 26%'], [21.95, 23.2, 'jangan ketinggalan!'],
    [23.4, 24.1, 'hubungi'], [24.1, 25.5, 'cipta graha software'], [25.5, 26.8, 'usahamu makin rapi'], [26.8, 28.05, 'makin untung!'],
  ],
  hits: [5.8, 20.1, 23.3], // momen benturan: flash + getar kamera
};

/* ================= util ================= */
const INK = '#221c22';
const FONT = 'Poppins, "Arial Black", Arial, sans-serif';
const W = 1080, H = 1920;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const E = {
  out: (p) => 1 - (1 - p) ** 3,
  io: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  back: (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2,
};
const pop = (t0, t, d = 0.45) => (t < t0 ? 0 : E.back(clamp((t - t0) / d)));
const D2R = Math.PI / 180;

/* ================= renderer, kamera ================= */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(1); // 1080x1920 persis, supaya rekaman tajam
renderer.setSize(W, H, false);
renderer.autoClear = false;
renderer.setClearColor(0xffffff);

const world = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, W / H, 1, 200);
const D0 = 8 / Math.tan(15 * D2R); // jarak supaya bidang z=0 persis 9 x 16 unit
cam.position.set(0, 0, D0);

const ui = new THREE.Scene(); // subtitle + flash, tidak ikut kamera
const uiCam = new THREE.OrthographicCamera(0, W, H, 0, -10, 10);

await document.fonts.load(`700 100px ${FONT}`).catch(() => {});

/* ================= tekstur (CanvasTexture bergaya doodle) ================= */
function tex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; // gambar warna = sRGB
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
let seed = 1;
// garis outline dobel agak goyang = kesan gambar tangan
function sk(g, path, { fill, lw = 10 } = {}) {
  for (let k = 0; k < 2; k++) {
    g.save();
    g.translate((rnd(seed++) - 0.5) * 4, (rnd(seed++) - 0.5) * 4);
    g.beginPath(); path(g);
    if (k === 0 && fill) { g.fillStyle = fill; g.fill(); }
    g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round'; g.stroke();
    g.restore();
  }
}
const rr = (x, y, w, h, r) => (g) => g.roundRect(x, y, w, h, r);
function txt(g, s, x, y, size, fill = INK, { stroke, lw = 0, align = 'center' } = {}) {
  g.font = `700 ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
  g.lineJoin = 'round';
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}

function bgTex(top, bottom, kind) {
  return tex(540, 960, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(34,28,34,.08)'; g.lineWidth = 2; g.fillStyle = 'rgba(255,255,255,.35)';
    if (kind === 'grid') for (let i = 0; i < w; i += 45) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); for (let j = 45; j < h; j += 45) { g.beginPath(); g.moveTo(0, j); g.lineTo(w, j); g.stroke(); } }
    if (kind === 'dots') for (let i = 0; i < w; i += 36) for (let j = 0; j < h; j += 36) { g.beginPath(); g.arc(i + ((j / 36) % 2) * 18, j, 4, 0, 7); g.fill(); }
  });
}
const raysTex = tex(1024, 1024, (g) => {
  g.translate(512, 512);
  for (let i = 0; i < 24; i += 2) {
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(0, 0);
    g.arc(0, 0, 760, (i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2); g.fill();
  }
});

function drawFace(kind) {
  return tex(256, 256, (g) => {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 14; g.stroke();
    g.fillStyle = INK; g.lineCap = 'round'; g.lineWidth = 11;
    const eye = (x, y, r = 11) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const arc = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
    if (kind === 'worried') {
      eye(90, 124); eye(166, 124);
      g.beginPath(); g.moveTo(62, 96); g.lineTo(108, 80); g.moveTo(194, 96); g.lineTo(148, 80); g.stroke();
      g.beginPath(); g.moveTo(92, 188); g.quadraticCurveTo(128, 158, 164, 188); g.stroke();
      g.fillStyle = '#5cc8ff'; g.beginPath(); g.ellipse(204, 72, 12, 18, 0.4, 0, 7); g.fill();
    } else if (kind === 'wow') {
      g.lineWidth = 9; arc(90, 112, 24, 0, 7); arc(166, 112, 24, 0, 7); eye(90, 112, 8); eye(166, 112, 8);
      g.beginPath(); g.ellipse(128, 182, 17, 25, 0, 0, 7); g.fill();
    } else if (kind === 'happy') {
      arc(90, 128, 20, Math.PI * 1.1, Math.PI * 1.9); arc(166, 128, 20, Math.PI * 1.1, Math.PI * 1.9);
      arc(128, 150, 42, 0.15 * Math.PI, 0.85 * Math.PI);
      g.fillStyle = 'rgba(255,90,120,.5)'; g.beginPath(); g.arc(62, 160, 15, 0, 7); g.arc(194, 160, 15, 0, 7); g.fill();
    } else { // cheer
      arc(90, 122, 20, Math.PI * 1.1, Math.PI * 1.9); arc(166, 122, 20, Math.PI * 1.1, Math.PI * 1.9);
      g.beginPath(); g.arc(128, 146, 46, 0, Math.PI); g.closePath(); g.fill();
      g.fillStyle = '#ff5a6a'; g.beginPath(); g.ellipse(128, 186, 24, 13, 0, 0, 7); g.fill();
    }
  });
}
const FACE = { worried: drawFace('worried'), wow: drawFace('wow'), happy: drawFace('happy'), cheer: drawFace('cheer') };

const pencilTex = tex(64, 64, (g) => {
  g.fillStyle = INK; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(110,98,112,${0.2 + rnd(i) * 0.3})`; g.fillRect(rnd(i + 9) * 64, rnd(i + 99) * 64, 2, 1 + rnd(i + 5) * 5); }
});
const shadowTex = tex(128, 64, (g) => {
  const r = g.createRadialGradient(64, 32, 2, 64, 32, 60);
  r.addColorStop(0, 'rgba(34,28,34,.35)'); r.addColorStop(1, 'rgba(34,28,34,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 64);
});

const T = {
  paper: tex(256, 340, (g) => {
    sk(g, rr(14, 14, 228, 312, 10), { fill: '#fff' });
    g.strokeStyle = '#8aa'; g.lineWidth = 4;
    for (let y = 70; y < 300; y += 34) { g.beginPath(); g.moveTo(34, y); g.lineTo(222, y); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 6;
    for (let y = 56; y < 300; y += 34) { g.beginPath(); g.moveTo(40, y); for (let x = 50; x < 200; x += 16) g.lineTo(x, y + (rnd(x + y) - 0.5) * 22); g.stroke(); }
    txt(g, 'X', 190, 270, 70, '#ef3e36');
  }),
  q: tex(200, 240, (g) => txt(g, '?', 100, 120, 220, '#ef3e36', { stroke: INK, lw: 22 })),
  book: tex(640, 440, (g) => {
    sk(g, rr(20, 30, 600, 380, 24), { fill: '#fff4d6', lw: 12 });
    g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(320, 36); g.lineTo(320, 404); g.stroke();
    g.lineWidth = 6;
    for (let p = 0; p < 2; p++) for (let y = 90; y < 380; y += 42) { g.beginPath(); g.moveTo(60 + p * 290, y); for (let x = 70; x < 250; x += 18) g.lineTo(60 + p * 290 + x - 60, y + (rnd(x + y + p) - 0.5) * 26); g.stroke(); }
    g.fillStyle = 'rgba(150,90,40,.45)'; g.beginPath(); g.arc(470, 280, 46, 0, 7); g.fill();
  }),
  calendar: tex(620, 660, (g) => {
    sk(g, rr(20, 40, 580, 600, 40), { fill: '#fff', lw: 14 });
    sk(g, rr(20, 40, 580, 170, 40), { fill: '#ef3e36', lw: 14 });
    g.fillStyle = '#ef3e36'; g.fillRect(40, 160, 540, 50);
    for (const x of [170, 450]) sk(g, rr(x - 18, 8, 36, 90, 18), { fill: '#fff', lw: 12 });
    txt(g, 'DESEMBER', 310, 140, 72, '#fff', { stroke: INK, lw: 14 });
    txt(g, '12.12', 310, 380, 230, '#ffd23f', { stroke: INK, lw: 34 });
    txt(g, '12.12', 310, 380, 230, '#ffd23f');
    txt(g, 'HARI SPESIAL', 310, 560, 62, INK);
  }),
  badge: tex(1024, 1024, (g) => {
    const pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = i % 2 ? 420 : 505; pts.push([512 + Math.cos(a) * r, 512 + Math.sin(a) * r]); }
    sk(g, (c) => { pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); }, { fill: '#ef3e36', lw: 18 });
    sk(g, (c) => c.arc(512, 512, 372, 0, 7), { fill: '#ffd23f', lw: 16 });
    txt(g, 'DISKON', 512, 300, 120, INK);
    txt(g, CONFIG.discount, 512, 520, 330, '#ef3e36', { stroke: INK, lw: 40 });
    txt(g, CONFIG.discount, 512, 520, 330, '#ef3e36');
    txt(g, 'KHUSUS 12.12', 512, 750, 82, INK);
  }),
  tag: tex(700, 200, (g) => {
    sk(g, rr(20, 20, 660, 160, 80), { fill: '#fff', lw: 14 });
    txt(g, '12.12 SALE', 350, 104, 100, '#2f7bff', { stroke: INK, lw: 12 });
    txt(g, '12.12 SALE', 350, 104, 100, '#2f7bff');
  }),
  monitor: tex(760, 540, (g) => {
    sk(g, rr(20, 16, 720, 430, 34), { fill: '#3a3340', lw: 12 });
    sk(g, rr(40, 36, 680, 390, 14), { fill: '#fff', lw: 8 });
    g.fillStyle = '#2f7bff'; g.fillRect(44, 40, 672, 50);
    for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff6b6b', '#ffd23f', '#6fe0b4'][i]; g.beginPath(); g.arc(70 + i * 34, 65, 10, 0, 7); g.fill(); }
    txt(g, 'CGS  APLIKASI KASIR', 400, 65, 30, '#fff');
    g.fillStyle = '#eef3ff'; g.fillRect(44, 90, 672, 332);
    sk(g, rr(330, 446, 100, 50, 6), { fill: '#3a3340', lw: 10 });
    sk(g, rr(250, 488, 260, 36, 18), { fill: '#3a3340', lw: 10 });
  }),
  contact: tex(1000, 360, (g) => {
    sk(g, rr(20, 20, 960, 320, 50), { fill: '#fff', lw: 14 });
    const rows = [[CONFIG.contact.wa, '#2ec866'], [CONFIG.contact.ig, '#e1306c'], [CONFIG.contact.web, '#2f7bff']];
    rows.forEach(([s, c], i) => {
      sk(g, (k) => k.arc(110, 90 + i * 100, 34, 0, 7), { fill: c, lw: 10 });
      txt(g, s, 170, 92 + i * 100, 58, INK, { align: 'left' });
    });
  }),
};
function panelTex(w, h, color, title) {
  return tex(w * 200, h * 200, (g, pw, ph) => {
    sk(g, rr(6, 6, pw - 12, ph - 12, 22), { fill: '#fff', lw: 8 });
    g.fillStyle = color; g.beginPath(); g.roundRect(10, 10, pw - 20, 62, [18, 18, 0, 0]); g.fill();
    txt(g, title, pw / 2, 42, 40, '#fff');
  });
}
T.kasir = tex(640, 580, (g, pw, ph) => {
  sk(g, rr(6, 6, pw - 12, ph - 12, 22), { fill: '#fff', lw: 8 });
  g.fillStyle = '#2f7bff'; g.beginPath(); g.roundRect(10, 10, pw - 20, 62, [18, 18, 0, 0]); g.fill();
  txt(g, 'KASIR', pw / 2, 42, 40, '#fff');
  ['Kopi susu', 'Roti bakar', 'Es teh'].forEach((s, i) => { txt(g, s, 40, 125 + i * 62, 36, INK, { align: 'left' }); txt(g, ['18.000', '15.000', '5.000'][i], pw - 40, 125 + i * 62, 36, INK, { align: 'right' }); });
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(34, 330); g.lineTo(pw - 34, 330); g.stroke();
  txt(g, 'TOTAL  38.000', pw / 2, 380, 48, '#ef3e36');
  sk(g, rr(150, 440, 340, 90, 45), { fill: '#2ec866', lw: 8 });
  txt(g, 'BAYAR', pw / 2, 486, 44, '#fff');
});
T.stok = panelTex(3.2, 1.4, '#2ec866', 'STOK');
T.laporan = panelTex(3.2, 1.4, '#ff7a2f', 'LAPORAN');
function logoCardTex(hasLogo) {
  return tex(1000, 300, (g) => {
    sk(g, rr(16, 16, 968, 268, 50), { fill: '#fff', lw: 14 });
    sk(g, rr(50, 50, 200, 200, 40), { fill: '#2f7bff', lw: 12 });
    if (!hasLogo) txt(g, 'CGS', 150, 152, 84, '#fff');
    txt(g, 'CIPTA GRAHA', 620, 118, 82, INK);
    txt(g, 'SOFTWARE', 620, 204, 82, '#2f7bff');
  });
}

// logo asli CGS (opsional)
let logoTex = null;
try {
  logoTex = await new THREE.TextureLoader().loadAsync(encodeURI(CONFIG.logo));
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
} catch { /* tidak ada file logo: pakai logo teks */ }
T.logoCard = logoCardTex(!!logoTex);

/* ================= helper objek ================= */
function plane(w, h, map, { x = 0, y = 0, z = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  m.position.set(x, y, z);
  return m;
}
function solid(w, h, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}
function background(top, bottom, kind) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 26), new THREE.MeshBasicMaterial({ map: bgTex(top, bottom, kind) }));
  m.position.z = -8;
  return m;
}
function rays(y = 2) {
  const m = plane(40, 40, raysTex, { y, z: -7 });
  return m;
}
function shadow(x, y, w = 3) { return plane(w, w / 2, shadowTex, { x, y, z: -0.5 }); }
function logoCard(w, h) {
  const g = new THREE.Group();
  g.add(plane(w, h, T.logoCard));
  if (logoTex) {
    const { width: iw, height: ih } = logoTex.image;
    const s = Math.min((w * 0.15) / iw, (h * 0.50) / ih);
    g.add(plane(iw * s, ih * s, logoTex, { x: -0.35 * w, z: 0.01 }));
  }
  return g;
}
function setPop(obj, v) { obj.scale.setScalar(Math.max(v, 0.0001)); obj.visible = v > 0.002; }

const heads = []; // untuk raycast (interaksi)

// stickman: rig sendi + tekstur pensil + kepala bergambar muka
const TORSO = 1.9, UA = 1.15, FA = 1.05, TH = 1.5, SH = 1.5, HR = 0.88;
const LIMB_MAT = new THREE.MeshBasicMaterial({ map: pencilTex });
function limb(L, r, dir = -1) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, L, 4, 10), LIMB_MAT);
  m.position.y = (dir * L) / 2;
  return m;
}
function makeStick({ cap = null, sc = 1 } = {}) {
  const root = new THREE.Group();
  const hip = new THREE.Group(); root.add(hip);
  const torso = new THREE.Group(); hip.add(torso);
  torso.add(limb(TORSO, 0.14, 1));
  const neck = new THREE.Group(); neck.position.y = TORSO; torso.add(neck);
  const head = new THREE.Mesh(new THREE.CircleGeometry(HR, 48), new THREE.MeshBasicMaterial({ map: FACE.worried }));
  head.position.set(0, HR + 0.1, 0.1); neck.add(head); heads.push(head);
  if (cap) {
    const back = new THREE.Mesh(new THREE.CircleGeometry(HR * 1.08, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: INK }));
    back.position.set(0, 0.0, 0.02);
    const c = new THREE.Mesh(new THREE.CircleGeometry(HR * 0.98, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: cap }));
    c.position.set(0, 0.08, 0.03);
    const brim = solid(1.5, 0.2, INK, 0.7, 0.02, 0.04);
    head.add(back, c, brim);
  }
  const arm = () => {
    const sh = new THREE.Group(); sh.position.set(0, TORSO - 0.2, 0.02); torso.add(sh);
    sh.add(limb(UA, 0.12));
    const el = new THREE.Group(); el.position.y = -UA; sh.add(el); el.add(limb(FA, 0.12));
    return { sh, el };
  };
  const leg = (x) => {
    const th = new THREE.Group(); th.position.x = x; hip.add(th); th.add(limb(TH, 0.13));
    const kn = new THREE.Group(); kn.position.y = -TH; th.add(kn); kn.add(limb(SH, 0.13));
    const foot = limb(0.45, 0.12, 1); foot.rotation.z = Math.PI / 2; foot.position.set(0.2, -SH, 0); kn.add(foot);
    return { th, kn };
  };
  const aL = arm(), aR = arm(), lL = leg(-0.2), lR = leg(0.2);
  root.scale.setScalar(sc);
  return {
    root,
    pose({ x = 0, floor = 0, dy = 0, lean = 0, al = 0, el = 0, ar = 0, er = 0, ll = 0, kl = 0, lr = 0, kr = 0, face = 'worried', tilt = 0, flip = 1 }) {
      root.position.set(x, floor + (TH + SH + 0.12) * sc + dy, 0);
      root.scale.set(sc * flip, sc, sc);
      torso.rotation.z = lean; neck.rotation.z = tilt;
      aL.sh.rotation.z = al; aL.el.rotation.z = el; aR.sh.rotation.z = ar; aR.el.rotation.z = er;
      lL.th.rotation.z = ll; lL.kn.rotation.z = kl; lR.th.rotation.z = lr; lR.kn.rotation.z = kr;
      if (head.userData.face !== face) { head.material.map = FACE[face]; head.userData.face = face; }
      const pk = head.userData.poke;
      if (pk) { const d = (performance.now() - pk) / 1000; head.scale.setScalar(d > 1.4 ? 1 : 1 + 0.35 * Math.exp(-d * 5) * Math.cos(d * 22)); }
    },
  };
}

// confetti deterministik (posisi = fungsi waktu, jadi aman untuk scrub/rekam)
const PAL = ['#ff3b3b', '#ffd23f', '#2f7bff', '#38d39f', '#ff7a2f', '#ffffff'];
function makeConfetti(n = 90) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 0.44), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n);
  mesh.frustumCulled = false; mesh.position.z = 3;
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) mesh.setColorAt(i, col.set(PAL[i % PAL.length]));
  const d = new THREE.Object3D();
  const put = (i, x, y, r, s) => { d.position.set(x, y, 0); d.rotation.set(r * 0.7, r * 0.5, r); d.scale.setScalar(s); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); };
  return {
    mesh,
    burst(tau, ox, oy) {
      for (let i = 0; i < n; i++) {
        const a = rnd(i * 3 + 1) * Math.PI * 2, sp = 3 + rnd(i * 3 + 2) * 8;
        const live = tau >= 0 && tau < 3.2;
        put(i, ox + Math.cos(a) * sp * tau, oy + Math.sin(a) * sp * tau - 4.5 * tau * tau, (rnd(i) * 8 + 4) * tau, live ? 1 : 0);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    rain(tau) {
      for (let i = 0; i < n; i++) {
        const y = 9 - ((tau * (2.2 + rnd(i) * 2.2) + rnd(i + 50) * 19) % 19);
        put(i, (rnd(i + 7) - 0.5) * 10 + Math.sin(tau * 2 + i) * 0.4, y, tau * (2 + rnd(i + 3) * 4) + i, tau >= 0 ? 1 : 0);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ================= scene ================= */
const FLOOR = -6.8;
const SCENES = [];
function addScene(start, end, build) {
  const group = new THREE.Group();
  world.add(group);
  SCENES.push({ start, end, group, update: build(group) });
}
const B = CONFIG.bounds;

// 1) bingung: catatan berantakan
addScene(B[0], B[1], (g) => {
  g.add(background('#fff4d6', '#ffd9a8', 'grid'));
  const FL = -6.2;
  g.add(solid(14, 0.14, INK, 0, FL - 0.1, -1), shadow(0, FL, 4.2));
  const book = plane(4.4, 3, T.book, { x: 2.7, y: FL + 0.7, z: 0.5 }); g.add(book);
  const owner = makeStick({ cap: '#ff7a2f' }); g.add(owner.root);
  const papers = Array.from({ length: 9 }, (_, i) => { const m = plane(1.5, 2, T.paper, { z: -0.4 - i * 0.01 }); g.add(m); return m; });
  const qs = [0, 1, 2].map(() => { const m = plane(1.1, 1.3, T.q, { z: 2 }); g.add(m); return m; });
  return (lt) => {
    const j = Math.sin(lt * 26) * 0.07;
    owner.pose({ x: -0.6, floor: FL, dy: Math.abs(Math.sin(lt * 9)) * 0.06, lean: Math.sin(lt * 4) * 0.08,
      al: -135 * D2R + j, el: -90 * D2R, ar: 135 * D2R - j, er: 90 * D2R,
      ll: -0.12, lr: 0.12, face: lt < 3.5 ? 'worried' : 'wow', tilt: Math.sin(lt * 6) * 0.1 });
    papers.forEach((p, i) => {
      const fall = (((lt * (2 + (i % 4) * 0.4) + i * 2.3) % 18) + 18) % 18;
      p.position.set(Math.sin(lt * 1.3 + i * 1.7) * 3.4 + ((i % 3) - 1) * 1.2, 9.5 - fall, -0.4 - i * 0.01);
      p.rotation.z = lt * (1 + 0.3 * i) * (i % 2 ? 1 : -1);
    });
    qs.forEach((q, i) => {
      const a = lt * 2.2 + i * 2.094;
      q.position.set(-0.6 + Math.cos(a) * 2.3, 2.9 + Math.sin(a * 2) * 0.35, 2);
      q.rotation.z = Math.sin(a) * 0.3;
      setPop(q, pop(0.3 + i * 0.25, lt));
    });
    book.rotation.z = Math.sin(lt * 3) * 0.02;
  };
});

// 2) 12.12 meledak
addScene(B[1], B[2], (g) => {
  g.add(background('#7cc8ff', '#d6f0ff', 'dots'));
  const ry = rays(3); g.add(ry);
  g.add(solid(14, 0.14, INK, 0, FLOOR - 0.1, -1));
  const cal = new THREE.Group(); cal.add(plane(5.2, 5.53, T.calendar)); cal.position.set(0, 4.5, 1); g.add(cal);
  const logo = logoCard(6.2, 1.87); logo.position.set(0, 0.7, -0.3); g.add(logo);
  const owner = makeStick({ cap: '#ff7a2f', sc: 0.85 }), kasir = makeStick({ sc: 0.85 });
  g.add(owner.root, kasir.root, shadow(-2.7, FLOOR, 3), shadow(2.7, FLOOR, 3));
  const cf = makeConfetti(90); g.add(cf.mesh);
  return (lt) => {
    setPop(cal, pop(0, lt, 0.5));
    cal.rotation.z = Math.sin(lt * 3) * 0.05;
    ry.rotation.z = lt * 0.25;
    const lp = pop(3.4, lt, 0.5); logo.position.x = (1 - E.out(clamp((lt - 3.4) / 0.5))) * 9; logo.scale.setScalar(0.9 + 0.1 * lp); logo.visible = lt > 3.35;
    const hop = (ph) => Math.abs(Math.sin((lt - ph) * 7)) * 0.55 * (lt > 0 ? 1 : 0);
    owner.pose({ x: -2.7, floor: FLOOR, dy: hop(0), al: -160 * D2R + Math.sin(lt * 14) * 0.12, el: -8 * D2R, ar: 160 * D2R - Math.sin(lt * 14) * 0.12, er: 8 * D2R,
      ll: -0.2, lr: 0.2, kl: 0.3, kr: -0.3, face: lt < 1.2 ? 'wow' : 'cheer', tilt: Math.sin(lt * 7) * 0.1 });
    kasir.pose({ x: 2.7, floor: FLOOR, dy: hop(0.25), al: -160 * D2R - Math.sin(lt * 14) * 0.12, el: -8 * D2R, ar: 160 * D2R + Math.sin(lt * 14) * 0.12, er: 8 * D2R,
      ll: -0.2, lr: 0.2, kl: 0.3, kr: -0.3, face: 'cheer', flip: -1, tilt: Math.sin(lt * 7 + 1) * 0.1 });
    cf.burst(lt, 0, 4.5);
  };
});

// 3) aplikasi desktop: kasir, stok, laporan
addScene(B[2], B[3], (g) => {
  g.add(background('#bff5df', '#eafff6', 'grid'));
  g.add(solid(14, 0.14, INK, 0, FLOOR - 0.1, -1));
  const mon = new THREE.Group(); mon.position.set(0, 3.4, 0.2); g.add(mon);
  mon.add(plane(7.6, 5.4, T.monitor));
  const kasirP = plane(3.2, 2.9, T.kasir, { x: -1.7, y: 0.25, z: 0.05 });
  const stokP = plane(3.2, 1.4, T.stok, { x: 1.7, y: 1.05, z: 0.05 });
  const lapP = plane(3.2, 1.4, T.laporan, { x: 1.7, y: -0.5, z: 0.05 });
  mon.add(kasirP, stokP, lapP);
  // kotak stok
  [0, 1, 2].forEach((i) => { const b = solid(0.5, 0.42, ['#ffd23f', '#ff7a2f', '#2f7bff'][i], 1.0 + i * 0.65, 0.88, 0.07); const o = solid(0.56, 0.48, INK, b.position.x, 0.88, 0.065); mon.add(o, b); stokP.userData.boxes = (stokP.userData.boxes || []).concat([b, o]); });
  // batang grafik
  const bars = [0.35, 0.55, 0.45, 0.75, 0.95].map((h, i) => {
    const holder = new THREE.Group(); holder.position.set(0.55 + i * 0.58, -0.98, 0.07);
    const m = solid(0.38, h, ['#ffd23f', '#ff7a2f', '#2f7bff', '#2ec866', '#ef3e36'][i], 0, h / 2, 0);
    holder.add(m); mon.add(holder); return { holder, h };
  });
  const owner = makeStick({ cap: '#ff7a2f', sc: 0.85 }), kasir = makeStick({ sc: 0.85 });
  g.add(owner.root, kasir.root, shadow(-3, FLOOR, 3), shadow(3, FLOOR, 3));
  return (lt) => {
    setPop(mon, pop(0.2, lt, 0.5));
    setPop(kasirP, pop(3.6, lt)); setPop(stokP, pop(4.4, lt));
    stokP.userData.boxes.forEach((b) => { b.visible = stokP.visible; });
    setPop(lapP, pop(5.1, lt));
    bars.forEach((b, i) => { const p = pop(5.4 + i * 0.12, lt, 0.5); b.holder.scale.y = Math.max(p, 0.0001); b.holder.visible = lapP.visible; });
    mon.position.y = 3.4 + Math.sin(lt * 1.5) * 0.06;
    owner.pose({ x: -3, floor: FLOOR, dy: Math.abs(Math.sin(lt * 3)) * 0.08, al: -40 * D2R, el: 80 * D2R, ar: 125 * D2R + Math.sin(lt * 3) * 0.1, er: 12 * D2R,
      ll: -0.1, lr: 0.1, face: 'happy', tilt: 0.08 * Math.sin(lt * 2) });
    kasir.pose({ x: 3, floor: FLOOR, dy: Math.abs(Math.sin(lt * 3 + 1)) * 0.08, al: -155 * D2R - Math.sin(lt * 8) * 0.35, el: -25 * D2R * Math.sin(lt * 8),
      ar: 40 * D2R, er: -80 * D2R, ll: -0.1, lr: 0.1, face: 'happy', flip: -1 });
  };
});

// 4) diskon 26%
addScene(B[3], B[4], (g) => {
  g.add(background('#ff9a4a', '#ffd23f', 'dots'));
  const ry = rays(1.8); g.add(ry);
  g.add(solid(14, 0.14, INK, 0, FLOOR - 0.1, -1));
  const tag = plane(5.2, 1.5, T.tag, { y: 6.6, z: 1 }); g.add(tag);
  const badge = plane(7.8, 7.8, T.badge, { y: 1.8, z: 1 }); g.add(badge);
  const owner = makeStick({ cap: '#ff7a2f', sc: 0.85 }), kasir = makeStick({ sc: 0.85 });
  g.add(owner.root, kasir.root, shadow(-2.9, FLOOR, 3), shadow(2.9, FLOOR, 3));
  const cf = makeConfetti(110); g.add(cf.mesh);
  return (lt) => {
    ry.rotation.z = -lt * 0.3;
    setPop(tag, pop(0.2, lt, 0.5)); tag.rotation.z = -0.05 + Math.sin(lt * 4) * 0.03;
    const bp = pop(1.4, lt, 0.6); setPop(badge, bp); badge.rotation.z = Math.sin(lt * 2.5) * 0.06 + (1 - bp) * -0.6;
    if (bp > 0.99) badge.scale.setScalar(1 + Math.sin(lt * 5) * 0.025);
    const hop = (ph) => (lt > 1.4 ? Math.abs(Math.sin((lt - ph) * 6)) * 0.9 : Math.abs(Math.sin(lt * 4)) * 0.2);
    owner.pose({ x: -2.9, floor: FLOOR, dy: hop(1.4), al: -165 * D2R, el: -6 * D2R, ar: 165 * D2R, er: 6 * D2R,
      ll: -0.25, lr: 0.25, kl: 0.4, kr: -0.4, face: 'cheer', tilt: Math.sin(lt * 6) * 0.12 });
    kasir.pose({ x: 2.9, floor: FLOOR, dy: hop(1.55), al: -165 * D2R, el: -6 * D2R, ar: 165 * D2R, er: 6 * D2R,
      ll: -0.25, lr: 0.25, kl: 0.4, kr: -0.4, face: 'cheer', flip: -1, tilt: Math.sin(lt * 6 + 1) * 0.12 });
    cf.rain(lt - 1.4);
  };
});

// 5) ajakan hubungi
addScene(B[4], B[5], (g) => {
  g.add(background('#7cc8ff', '#2f7bff', 'dots'));
  const ry = rays(2); g.add(ry);
  const FL = -2.4;
  const logo = logoCard(7.4, 2.2); logo.position.set(0, 5.9, 1); g.add(logo);
  const contact = plane(7.4, 2.66, T.contact, { y: -5.7, z: 1 }); g.add(contact);
  const sticker = plane(2.8, 2.8, T.badge, { x: 0, y: 1.2, z: 0.5 }); g.add(sticker);
  const owner = makeStick({ cap: '#ff7a2f', sc: 0.95 }), kasir = makeStick({ sc: 0.95 });
  g.add(owner.root, kasir.root);
  const cf = makeConfetti(50); g.add(cf.mesh);
  return (lt) => {
    ry.rotation.z = lt * 0.2;
    setPop(logo, pop(0.2, lt, 0.5));
    contact.position.y = -5.7 - (1 - E.back(clamp((lt - 1.0) / 0.6))) * 5; contact.visible = lt > 0.95;
    setPop(sticker, pop(2.4, lt, 0.5) * (1 + Math.sin(lt * 5) * 0.05)); sticker.rotation.z = 0.12 * Math.sin(lt * 2);
    owner.pose({ x: -2.7, floor: FL, dy: Math.abs(Math.sin(lt * 5)) * 0.3, al: -150 * D2R, el: -10 * D2R, ar: 128 * D2R + Math.sin(lt * 9) * 0.3, er: 30 * D2R * Math.sin(lt * 9),
      ll: -0.15, lr: 0.15, face: 'cheer', tilt: Math.sin(lt * 4) * 0.1 });
    kasir.pose({ x: 2.7, floor: FL, dy: Math.abs(Math.sin(lt * 5 + 1)) * 0.3, al: -128 * D2R - Math.sin(lt * 9 + 1) * 0.3, el: -30 * D2R * Math.sin(lt * 9 + 1), ar: 150 * D2R, er: 10 * D2R,
      ll: -0.15, lr: 0.15, face: 'cheer', flip: -1, tilt: Math.sin(lt * 4 + 1) * 0.1 });
    cf.burst(lt, 0, 3);
  };
});

/* ================= overlay: flash + subtitle ================= */
const flash = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
flash.position.set(W / 2, H / 2, 1); ui.add(flash);

const capCanvas = document.createElement('canvas'); capCanvas.width = W; capCanvas.height = 300;
const capTex = new THREE.CanvasTexture(capCanvas); capTex.colorSpace = THREE.SRGBColorSpace;
const capMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, 300), new THREE.MeshBasicMaterial({ map: capTex, transparent: true, depthWrite: false }));
capMesh.position.set(W / 2, H - 1340, 2); ui.add(capMesh);
let capShown = -2;
function drawCaption(i) {
  const g = capCanvas.getContext('2d'); g.clearRect(0, 0, W, 300);
  if (i >= 0) {
    const s = CONFIG.captions[i][2];
    g.font = `700 100px ${FONT}`;
    const size = Math.min(104, (100 * 960) / g.measureText(s).width);
    txt(g, s, W / 2, 150, size, '#fff', { stroke: INK, lw: size * 0.18 });
  }
  capTex.needsUpdate = true;
}

/* ================= render per waktu t ================= */
const controls = new OrbitControls(cam, canvas);
controls.enabled = false;
let orbit = false;

function frame(t) {
  SCENES.forEach((s, i) => {
    const inP = i ? clamp((t - (s.start - 0.3)) / 0.3) : 1;
    const outP = i < SCENES.length - 1 ? clamp((t - (s.end - 0.3)) / 0.3) : 0;
    const a = 1 - E.io(inP), b = E.io(outP);
    s.group.visible = t >= s.start - 0.3 && t <= s.end + 0.01;
    s.group.position.x = a * 11.5 - b * 11.5; // whip antar scene
    s.group.rotation.z = (a - b) * 0.03;
    if (s.group.visible) s.update(t - s.start);
  });
  if (!orbit) {
    const cur = SCENES.find((s) => t < s.end) || SCENES[SCENES.length - 1];
    let shake = 0;
    CONFIG.hits.forEach((h) => { shake += Math.max(0, 1 - (t - h) / 0.35) * (t >= h ? 1 : 0); });
    cam.position.set(Math.sin(t * 1.3) * 0.07 + Math.sin(t * 60) * shake * 0.09, Math.cos(t * 1.1) * 0.05 + Math.cos(t * 53) * shake * 0.09,
      D0 - 0.3 * Math.max(0, t - cur.start));
    cam.rotation.z = Math.sin(t * 0.7) * 0.004;
  }
  let f = 0; CONFIG.hits.forEach((h) => { if (t >= h) f = Math.max(f, 0.85 * (1 - clamp((t - h) / 0.2))); });
  flash.material.opacity = f;
  const ci = CONFIG.captions.findIndex(([a, b]) => t >= a && t < b);
  if (ci !== capShown) { drawCaption(ci); capShown = ci; }
  const c = ci >= 0 ? pop(CONFIG.captions[ci][0], t, 0.2) : 1;
  capMesh.scale.setScalar(0.85 + 0.15 * c);
  renderer.clear();
  renderer.render(world, cam);
  renderer.clearDepth();
  renderer.render(ui, uiCam);
}

/* ================= waktu, audio, UI ================= */
const vo = document.getElementById('vo');
const seekEl = document.getElementById('seek'), timeEl = document.getElementById('time'), msgEl = document.getElementById('msg');
seekEl.max = CONFIG.duration;
let hasAudio = false;
vo.addEventListener('canplaythrough', () => { hasAudio = true; });
vo.addEventListener('error', () => { hasAudio = false; msgEl.textContent = 'vo.mp3 belum ada: jalan tanpa suara'; });
let t = 0, playing = false;
const timer = new THREE.Timer(); timer.connect(document);

function seek(s) { t = clamp(s, 0, CONFIG.duration); if (hasAudio) vo.currentTime = t; }
function play() { if (t >= CONFIG.duration - 0.05) seek(0); playing = true; if (hasAudio) vo.play().catch(() => {}); }
function pause() { playing = false; if (hasAudio) vo.pause(); }

let rec = null, audioCtx = null, voDest = null;
async function record() {
  if (rec) return;
  pause(); seek(0);
  const stream = canvas.captureStream(30);
  if (hasAudio) { // suara ikut direkam
    audioCtx ??= new AudioContext();
    if (!voDest) {
      const src = audioCtx.createMediaElementSource(vo); // hanya boleh sekali per elemen
      voDest = audioCtx.createMediaStreamDestination();
      src.connect(voDest); src.connect(audioCtx.destination);
    }
    stream.addTrack(voDest.stream.getAudioTracks()[0]);
    await audioCtx.resume();
  }
  const mime = ['video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  const chunks = [];
  const recOpts = { videoBitsPerSecond: 16e6 };
  if (mime) recOpts.mimeType = mime;
  rec = new MediaRecorder(stream, recOpts);
  rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
  rec.onstop = () => {
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob(chunks, { type: mime || 'video/webm' }));
    a.href = url; a.download = 'cgs-1212.webm'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    rec = null; msgEl.textContent = 'Selesai: cgs-1212.webm';
  };
  rec.start(); msgEl.textContent = 'Merekam... jangan ganti tab'; play();
}

document.getElementById('play').onclick = () => (playing ? pause() : play());
document.getElementById('rec').onclick = record;
seekEl.oninput = () => seek(+seekEl.value);
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
  if (e.code === 'ArrowLeft') seek(t - 1);
  if (e.code === 'ArrowRight') seek(t + 1);
  if (e.code === 'KeyR') record();
  if (e.code === 'KeyO') { orbit = !orbit; controls.enabled = orbit; if (!orbit) cam.rotation.set(0, 0, 0); msgEl.textContent = orbit ? 'Orbit ON (kamera bebas)' : ''; }
});

// interaksi: hover + klik kepala stickman (raycast)
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function pick(e) {
  const r = canvas.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, cam);
  return ray.intersectObjects(heads, false).find((h) => shown(h.object))?.object;
}
canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = !orbit && pick(e) ? 'pointer' : 'default'; });
canvas.addEventListener('pointerdown', (e) => { if (orbit) return; const h = pick(e); if (h) h.userData.poke = performance.now(); });

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.1);
  if (playing) {
    t = hasAudio && !vo.ended ? vo.currentTime : t + dt;
    if (t >= CONFIG.duration) { t = CONFIG.duration; pause(); if (rec) rec.stop(); }
  }
  if (orbit) controls.update(dt);
  frame(t);
  if (document.activeElement !== seekEl) seekEl.value = t;
  timeEl.textContent = `${t.toFixed(2)} / ${CONFIG.duration.toFixed(2)}`;
});

window.cgs = { seek, play, pause, frame }; // untuk debug di console

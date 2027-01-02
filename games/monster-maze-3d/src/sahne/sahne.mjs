// Üç boyutlu sahne. Bütün geometri, malzeme ve ışıklar bir kez üretilir.
// Bölüm değişince yalnız konum, renk ve görünürlük güncellenir. Böylece yeniden
// başlatmak kaynak biriktirmez. Hareket kare sayısına değil, geçen süreye bağlıdır.
import * as THREE from 'three';
import { LEVELS, generateMaze } from '../kurallar/icerik.mjs';
import { lavDurumu } from '../kurallar/motor.mjs';
import { CELL, WALL_H, KAMERA, HAREKET, RENK, KADEME, KADEME_SIRASI, KALITE_OLCUMU, HAVUZ, GOSTERI } from './sabitler.mjs';
import { karakterKur, KARAKTER_KUTUSU } from './karakter.mjs';

function yuvarlakKutu(w, h, d, r, s) {
  const shape = new THREE.Shape();
  const hw = w / 2 - r, hh = h / 2 - r;
  shape.moveTo(-w / 2, -h / 2 + r);
  shape.lineTo(-w / 2, hh);
  shape.quadraticCurveTo(-w / 2, h / 2, -hw, h / 2);
  shape.lineTo(hw, h / 2);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2, hh);
  shape.lineTo(w / 2, -h / 2 + r);
  shape.quadraticCurveTo(w / 2, -h / 2, hw, -h / 2);
  shape.lineTo(-hw, -h / 2);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2, -h / 2 + r);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: 0, bevelSegments: s });
  geo.center();
  return geo;
}

// Zemine yatırılmış düz biçim. +X yönü korunur.
function yatikBicim(noktalar, delik) {
  const s = new THREE.Shape(noktalar.map(([x, y]) => new THREE.Vector2(x, y)));
  if (delik) s.holes.push(new THREE.Path(delik.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  return g;
}

const ucgen = (r) => [[0, r], [r * 0.87, -r * 0.5], [-r * 0.87, -r * 0.5]];

export function sahneKur({ kap, baglamKaybi }) {
  const sayac = { geometri: 0, malzeme: 0, cizim: 0 };
  const G = (g) => { sayac.geometri++; return g; };
  const M = (m) => { sayac.malzeme++; return m; };

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(RENK.MENU.sis, 0.04);
  scene.background = new THREE.Color(RENK.MENU.sis);
  const camera = new THREE.PerspectiveCamera(KAMERA.ACI, 1, 0.1, 200);

  // ---- Geometriler (bir kez) ----
  const duvarGeo = G(yuvarlakKutu(CELL * 0.92, WALL_H, CELL * 0.92, 0.15, 3));
  const kapakGeo = G(yuvarlakKutu(CELL * 0.96, 0.18, CELL * 0.96, 0.06, 2));
  const zeminGeo = G(new THREE.PlaneGeometry(1000, 1000));
  const tasGeo = G(new THREE.OctahedronGeometry(0.28, 1));
  const kapiGeo = G(new THREE.TorusGeometry(0.6, 0.15, 12, 28));
  const kapiHalkaGeo = G(new THREE.TorusGeometry(0.9, 0.06, 8, 28));
  const baslangicGeo = G(new THREE.CircleGeometry(0.6, 24));
  const karoGeo = G(new THREE.PlaneGeometry(CELL * 0.9, CELL * 0.9).rotateX(-Math.PI / 2));
  const lavDoluGeo = G(yatikBicim(ucgen(0.38)));
  const lavBosGeo = G(yatikBicim(ucgen(0.38), ucgen(0.2)));
  const buzIsaretGeo = G(yatikBicim([[0, 0.5], [0.36, 0], [0, -0.5], [-0.36, 0]]));
  // Rüzgâr: +X yönünü gösteren çift ok başı.
  const okBasi = (x) => [[x - 0.22, 0.34], [x + 0.12, 0], [x - 0.22, -0.34], [x - 0.36, -0.34], [x - 0.02, 0], [x - 0.36, 0.34]];
  const ruzgarGeo = G((() => {
    const s1 = new THREE.Shape(okBasi(0.45).map(([x, y]) => new THREE.Vector2(x, y)));
    const s2 = new THREE.Shape(okBasi(0.75).map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ShapeGeometry([s1, s2]);
    g.rotateX(-Math.PI / 2);
    return g;
  })());
  const parcacikGeo = G(new THREE.SphereGeometry(0.06, 4, 4));

  // ---- Malzemeler (bir kez) ----
  const zeminMat = M(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, emissiveIntensity: 0.04 }));
  const duvarMat = M(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, emissiveIntensity: 0.06 }));
  const kapakMat = M(new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, emissiveIntensity: 0.18 }));
  const baslangicMat = M(new THREE.MeshBasicMaterial({ color: RENK.BASLANGIC, transparent: true, opacity: 0.4 }));
  const kapiMat = M(new THREE.MeshStandardMaterial({ color: RENK.KAPI, emissive: RENK.KAPI_ISIK, emissiveIntensity: 0.5, roughness: 0.65, metalness: 0 }));
  const kapiHalkaMat = M(new THREE.MeshStandardMaterial({ color: RENK.KAPI_HALKA, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.7, metalness: 0, transparent: true, opacity: 0.6 }));
  const tasMat = M(new THREE.MeshStandardMaterial({ color: RENK.TAS, emissive: RENK.TAS_ISIK, emissiveIntensity: 0.3, roughness: 0.7, metalness: 0 }));
  const duz = (renk) => M(new THREE.MeshBasicMaterial({ color: renk, toneMapped: false }));
  const lavMat = duz(RENK.LAV_SICAK);
  const lavIsaretMat = duz(RENK.LAV_SICAK_ISARET);
  const buzMat = duz(RENK.BUZ);
  const buzIsaretMat = duz(RENK.BUZ_ISARET);
  const ruzgarMat = duz(RENK.RUZGAR_ISARET);
  const parcacikMat = {};
  for (const [ad, renk] of Object.entries(RENK.PARCACIK)) parcacikMat[ad] = M(new THREE.MeshBasicMaterial({ color: renk }));

  // ---- Nesneler (bir kez) ----
  const zemin = new THREE.Mesh(zeminGeo, zeminMat);
  zemin.rotation.x = -Math.PI / 2;
  zemin.position.y = -0.01;
  zemin.receiveShadow = true;
  scene.add(zemin);

  const ornekli = (geo, mat, adet, golge) => {
    const m = new THREE.InstancedMesh(geo, mat, adet);
    m.count = 0;
    m.frustumCulled = false;
    m.castShadow = !!golge; m.receiveShadow = !!golge;
    scene.add(m);
    return m;
  };
  const duvarlar = ornekli(duvarGeo, duvarMat, HAVUZ.DUVAR, true);
  const kapaklar = ornekli(kapakGeo, kapakMat, HAVUZ.DUVAR, false);
  const lavKarolar = ornekli(karoGeo, lavMat, HAVUZ.LAV);
  const lavDolu = ornekli(lavDoluGeo, lavIsaretMat, HAVUZ.LAV);
  const lavBos = ornekli(lavBosGeo, lavIsaretMat, HAVUZ.LAV);
  const buzKarolar = ornekli(karoGeo, buzMat, HAVUZ.BUZ);
  const buzIsaretler = ornekli(buzIsaretGeo, buzIsaretMat, HAVUZ.BUZ);
  const ruzgarOklar = ornekli(ruzgarGeo, ruzgarMat, HAVUZ.RUZGAR);

  const baslangic = new THREE.Mesh(baslangicGeo, baslangicMat);
  baslangic.rotation.x = -Math.PI / 2;
  scene.add(baslangic);
  const kapi = new THREE.Mesh(kapiGeo, kapiMat);
  kapi.rotation.x = Math.PI / 2;
  const kapiHalka = new THREE.Mesh(kapiHalkaGeo, kapiHalkaMat);
  kapiHalka.rotation.x = Math.PI / 2;
  scene.add(kapi, kapiHalka);

  const taslar = [];
  for (let i = 0; i < HAVUZ.TAS; i++) {
    const t = new THREE.Mesh(tasGeo, tasMat);
    t.castShadow = true;
    t.visible = false;
    scene.add(t);
    taslar.push(t);
  }

  const parcaciklar = [];
  for (let i = 0; i < HAVUZ.PARCACIK; i++) {
    const mesh = new THREE.Mesh(parcacikGeo, parcacikMat.hasar);
    mesh.visible = false;
    scene.add(mesh);
    parcaciklar.push({ mesh, vx: 0, vy: 0, vz: 0, omur: 0, azalma: 0, cekim: 0 });
  }

  const modeller = new Map();
  let karakter = karakterKur(THREE, G, M);
  modeller.set('Bora', karakter);
  function karakterSec(ad) {
    if (!modeller.has(ad)) modeller.set(ad, karakterKur(THREE, G, M, ad));
    const yeni = modeller.get(ad);
    if (yeni === karakter) return;
    yeni.visible = karakter.visible;
    yeni.position.copy(karakter.position);
    yeni.rotation.copy(karakter.rotation);
    yeni.userData.glow.intensity = karakter.userData.glow.intensity;
    yeni.userData.glow.distance = karakter.userData.glow.distance;
    scene.remove(karakter);
    karakter = yeni;
    scene.add(karakter);
  }
  karakter.visible = false;
  scene.add(karakter);

  // ---- Işıklar (bir kez). Bölümde yalnız şiddet ve konum değişir. ----
  const ortamIsik = new THREE.AmbientLight(0xfff5ee, 0.45);
  const yonIsik = new THREE.DirectionalLight(0xfff0dd, 0.7);
  yonIsik.shadow.camera.near = 0.5;
  yonIsik.shadow.camera.far = 60;
  const GOLGE_YARI = 16;
  Object.assign(yonIsik.shadow.camera, { left: -GOLGE_YARI, right: GOLGE_YARI, top: GOLGE_YARI, bottom: -GOLGE_YARI });
  yonIsik.shadow.camera.updateProjectionMatrix();
  yonIsik.shadow.radius = 4;
  const dolguIsik = new THREE.DirectionalLight(0xddeeff, 0.15);
  const oyuncuIsik = new THREE.PointLight(0xfff5ee, 1.0, 15); // gölge üretmez: nokta ışık gölgesi 6 geçiş ister
  const kapiIsik = new THREE.PointLight(RENK.KAPI_ISIK, 2, 8);
  const menuIsik = new THREE.PointLight(RENK.MENU.isik, 2, 20);
  menuIsik.position.set(5 * CELL, 4, 4 * CELL);
  scene.add(ortamIsik, yonIsik, yonIsik.target, dolguIsik, oyuncuIsik, kapiIsik, menuIsik);

  // ---- Durum ----
  const bos = new THREE.Object3D();
  const v3 = new THREE.Vector3();
  const isin = new THREE.Raycaster();
  let renderer = null, tuval = kap.querySelector('canvas');
  let kademeAdi = 'yuksek';
  let kayip = false;
  let bolum = -1;               // -1: menü gösterisi
  let karanlik = false;
  let saat = 0;                 // sahne saati (ms)
  let lavGorunen = null;
  let yonIsikOfset = new THREE.Vector3(8, 18, 4);
  const kar = { x: CELL, z: CELL, hareketli: false, sonIz: 0 };
  const kam = new THREE.Vector3();
  const kamAra = new THREE.Vector3();
  const kamHedef = new THREE.Vector3();
  const cerceve = { H: 10, D: 4, kaydirma: 0 };
  const efekt = { kutlama: [], kapida: false };
  const olcum = { ornek: [], bekleme: 0 };
  const tuvalOzellik = { id: tuval.id, rol: tuval.getAttribute('role'), etiket: tuval.getAttribute('aria-label') };

  // ---- Renderer ve kalite ----
  function kayipDinle(e) {
    e.preventDefault();
    kayip = true;
    baglamKaybi();
  }

  function rendererKur(ad) {
    const k = KADEME[ad];
    if (renderer) {
      tuval.removeEventListener('webglcontextlost', kayipDinle);
      renderer.dispose();
      try { renderer.forceContextLoss(); } catch { /* bağlam zaten yok */ }
      const yeni = document.createElement('canvas');
      yeni.id = tuvalOzellik.id;
      if (tuvalOzellik.rol) yeni.setAttribute('role', tuvalOzellik.rol);
      const etiket = tuval.getAttribute('aria-label') || tuvalOzellik.etiket;
      if (etiket) yeni.setAttribute('aria-label', etiket);
      tuval.replaceWith(yeni);
      tuval = yeni;
      renderer = null;
    }
    renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: k.kenarYumusatma, alpha: false, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = k.golge;
    renderer.shadowMap.type = k.yumusakGolge ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    yonIsik.castShadow = k.golge;
    if (yonIsik.shadow.map) { yonIsik.shadow.map.dispose(); yonIsik.shadow.map = null; }
    if (k.golge) yonIsik.shadow.mapSize.set(k.golgeBoyutu, k.golgeBoyutu);
    tuval.addEventListener('webglcontextlost', kayipDinle);
    kademeAdi = ad;
    kayip = false;
    olcum.ornek.length = 0;
    olcum.bekleme = KALITE_OLCUMU.BEKLEME;
    boyutla();
  }

  // Kare süresini alır. Ortanca eşiği aşarsa bir kademe düşürür. Kademe değiştiyse true döner.
  function kareSuresiBildir(ms) {
    if (!(ms > 0) || ms > KALITE_OLCUMU.AZAMI_MS) return false;
    if (olcum.bekleme > 0) { olcum.bekleme--; return false; }
    olcum.ornek.push(ms);
    if (olcum.ornek.length < KALITE_OLCUMU.PENCERE) return false;
    const sirali = olcum.ornek.slice().sort((a, b) => a - b);
    const ortanca = sirali[sirali.length >> 1];
    olcum.ornek.length = 0;
    const sira = KADEME_SIRASI.indexOf(kademeAdi);
    if (ortanca > KALITE_OLCUMU.ESIK_MS && sira < KADEME_SIRASI.length - 1) {
      rendererKur(KADEME_SIRASI[sira + 1]);
      return true;
    }
    return false;
  }

  function boyutla() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, KADEME[kademeAdi].pikselOrani));
      renderer.setSize(w, h, false);
    }
    const oran = w / h;
    camera.aspect = oran;
    // Dikey ekranda görüş açısı genişler. Kamera daha yakında kalır, sis ve derinlik hissi korunur.
    camera.fov = Math.min(KAMERA.ACI_DIKEY, Math.max(KAMERA.ACI, KAMERA.ACI + (1 - oran) * 40));
    const yariTan = Math.tan((camera.fov / 2) * Math.PI / 180);
    const cos = 1 / Math.sqrt(1 + KAMERA.EGIM * KAMERA.EGIM), sin = KAMERA.EGIM * cos;
    const yatay = KAMERA.YATAY_YARI / (yariTan * oran);
    const dikey = KAMERA.DIKEY_YARI / (yariTan * KAMERA.DIKEY_PAY) + 4.5 * sin;
    const taban = KAMERA.UZAKLIK * (karanlik ? KAMERA.KARANLIK_CARPAN : 1);
    const R = Math.max(taban, yatay, dikey);
    cerceve.H = R * cos;
    cerceve.D = R * sin;
    // Sis yoğunluğu kamera uzaklığına göre ölçeklenir: karakterin çevresi özgün oyundaki kadar görünür.
    if (bolum >= 0) scene.fog.density = LEVELS[bolum].fogDensity * (taban / R);
    cerceve.kaydirma = oran < 1 ? Math.round(h * KAMERA.DIKEY_KAYDIRMA) : 0;
    if (cerceve.kaydirma) camera.setViewOffset(w, h, 0, cerceve.kaydirma, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  // ---- Bölüm kurulumu ----
  function duvarlariDiz(grid) {
    let n = 0;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[0].length; c++) {
        if (grid[r][c] !== 1 || n >= HAVUZ.DUVAR) continue;
        bos.rotation.set(0, 0, 0);
        bos.position.set(c * CELL, WALL_H / 2, r * CELL);
        bos.updateMatrix();
        duvarlar.setMatrixAt(n, bos.matrix);
        bos.position.y = WALL_H + 0.075;
        bos.updateMatrix();
        kapaklar.setMatrixAt(n, bos.matrix);
        n++;
      }
    }
    duvarlar.count = n; kapaklar.count = n;
    duvarlar.instanceMatrix.needsUpdate = true;
    kapaklar.instanceMatrix.needsUpdate = true;
    duvarlar.computeBoundingSphere();
    kapaklar.computeBoundingSphere();
  }

  function renkVer(mat, renk) { mat.color.setHex(renk); mat.emissive.setHex(renk); }

  function parcaciklariTemizle() {
    for (const p of parcaciklar) { p.omur = 0; p.mesh.visible = false; }
    efekt.kutlama.length = 0;
  }

  function menuKur() {
    bolum = -1; karanlik = false;
    duvarlariDiz(generateMaze(GOSTERI.cols, GOSTERI.rows, GOSTERI.seed));
    renkVer(zeminMat, RENK.MENU.zemin); zeminMat.emissiveIntensity = 0;
    renkVer(duvarMat, RENK.MENU.duvar); duvarMat.emissiveIntensity = 0;
    renkVer(kapakMat, RENK.MENU.duvar); kapakMat.emissiveIntensity = 0;
    for (const m of [lavKarolar, lavDolu, lavBos, buzKarolar, buzIsaretler, ruzgarOklar]) m.count = 0;
    for (const t of taslar) t.visible = false;
    karakter.visible = false; baslangic.visible = false; kapi.visible = false; kapiHalka.visible = false;
    // Gösteri labirenti menünün arkasında seçilebilsin diye ışık eski sayfadan güçlüdür, sis daha seyrektir.
    scene.fog.color.setHex(RENK.MENU.sis); scene.fog.density = GOSTERI.sis;
    scene.background.setHex(RENK.MENU.sis);
    ortamIsik.color.setHex(0xffffff); ortamIsik.intensity = GOSTERI.ortamIsik;
    yonIsik.color.setHex(RENK.MENU.isik); yonIsik.intensity = GOSTERI.yonIsik;
    yonIsik.position.set(10, 10, 10); yonIsik.target.position.set(0, 0, 0);
    dolguIsik.intensity = 0; oyuncuIsik.intensity = 0; kapiIsik.intensity = 0;
    menuIsik.intensity = GOSTERI.noktaIsik;
    karakter.userData.glow.intensity = 0;
    parcaciklariTemizle();
    boyutla();
  }

  function orneklerYerlestir(mesh, liste, y, donus) {
    liste.forEach((h, i) => {
      bos.rotation.set(0, donus ? donus(h) : 0, 0);
      bos.position.set(h.c * CELL, y, h.r * CELL);
      bos.updateMatrix();
      mesh.setMatrixAt(i, bos.matrix);
    });
    mesh.count = liste.length;
    mesh.instanceMatrix.needsUpdate = true;
  }

  function bolumKur(idx, duzen) {
    const level = LEVELS[idx];
    const { cols, rows, color } = level;
    bolum = idx;
    karanlik = level.hazards.includes('darkness');
    duvarlariDiz(duzen.grid);
    renkVer(zeminMat, color.floor); zeminMat.emissiveIntensity = 0.04;
    renkVer(duvarMat, color.wall); duvarMat.emissiveIntensity = 0.06;
    renkVer(kapakMat, color.accent); kapakMat.emissiveIntensity = 0.18;

    baslangic.visible = true;
    baslangic.position.set(CELL, 0.02, CELL);
    const ex = (cols - 2) * CELL, ez = (rows - 2) * CELL;
    kapi.visible = true; kapiHalka.visible = true;
    kapi.position.set(ex, 1, ez); kapiHalka.position.set(ex, 1, ez);
    kapi.scale.setScalar(1);
    kapiIsik.position.set(ex, 1.5, ez); kapiIsik.intensity = 2;

    taslar.forEach((t, i) => {
      const g = duzen.gems[i];
      t.visible = !!g;
      if (g) { t.position.set(g[0] * CELL, 0.7, g[1] * CELL); t.userData.faz = g[0]; }
    });

    const lav = duzen.hazards.filter((h) => h.type === 'lava').slice(0, HAVUZ.LAV);
    const buz = duzen.hazards.filter((h) => h.type === 'ice').slice(0, HAVUZ.BUZ);
    const ruzgar = duzen.hazards.filter((h) => h.type === 'wind').slice(0, HAVUZ.RUZGAR);
    orneklerYerlestir(lavKarolar, lav, 0.03);
    orneklerYerlestir(lavDolu, lav, 0.06);
    orneklerYerlestir(lavBos, lav, 0.06);
    orneklerYerlestir(buzKarolar, buz, 0.03);
    orneklerYerlestir(buzIsaretler, buz, 0.06);
    orneklerYerlestir(ruzgarOklar, ruzgar, 0.09, (h) => Math.atan2(-h.dy, h.dx));
    lavGorunen = null;

    scene.fog.color.setHex(color.fog);
    scene.background.setHex(color.sky);

    ortamIsik.color.setHex(0xfff5ee); ortamIsik.intensity = karanlik ? 0.08 : 0.45;
    yonIsik.color.setHex(0xfff0dd); yonIsik.intensity = karanlik ? 0.15 : 0.7;
    yonIsikOfset.set(cols * 0.3, 18, rows * 0.15);
    dolguIsik.intensity = karanlik ? 0.02 : 0.15;
    dolguIsik.position.set(-cols * 0.5, 10, -rows * 0.3);
    oyuncuIsik.color.setHex(karanlik ? 0xffaa44 : 0xfff5ee);
    oyuncuIsik.intensity = karanlik ? 3 : 1.0;
    oyuncuIsik.distance = karanlik ? 6 : 15;
    menuIsik.intensity = 0;
    karakter.userData.glow.intensity = karanlik ? 3 : 1.5;
    karakter.userData.glow.distance = karanlik ? 5 : 6;

    karakter.visible = true;
    kar.x = CELL; kar.z = CELL; kar.hareketli = false;
    karakter.position.set(kar.x, 0, kar.z);
    karakter.rotation.y = 0;
    karakter.userData.bodyMat.emissive.setHex(0x000000);
    karakter.userData.bodyMat.emissiveIntensity = 0;
    efekt.kapida = false;
    parcaciklariTemizle();
    boyutla();
    kameraOtur();
  }

  // ---- Parçacık havuzu ----
  function sac(x, y, z, renkAdi, adet, { hiz = 1, azalma = 0.0011, cekim = 0.0000108 } = {}) {
    let kalan = adet;
    for (const p of parcaciklar) {
      if (kalan <= 0) break;
      if (p.omur > 0) continue;
      p.mesh.material = parcacikMat[renkAdi];
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
      p.vx = (Math.random() - 0.5) * 0.009 * hiz;
      p.vy = (Math.random() * 0.0072 + 0.003) * hiz;
      p.vz = (Math.random() - 0.5) * 0.009 * hiz;
      p.omur = 1;
      p.azalma = azalma * (0.8 + Math.random() * 0.5);
      p.cekim = cekim;
      kalan--;
    }
  }

  function parcaciklariGuncelle(dt) {
    for (const p of parcaciklar) {
      if (p.omur <= 0) continue;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= p.cekim * dt;
      p.omur -= p.azalma * dt;
      if (p.omur <= 0) { p.mesh.visible = false; continue; }
      p.mesh.scale.setScalar(Math.max(0.05, p.omur));
    }
  }

  // ---- Oyun olayları ----
  function olay(o, d, azHareket) {
    if (o.tur === 'tas') {
      if (taslar[o.sira]) taslar[o.sira].visible = false;
      if (!azHareket) sac(o.c * CELL, 0.7, o.r * CELL, 'tas', 10);
    } else if (o.tur === 'hasar') {
      if (!azHareket) {
        sac(d.px * CELL, 0.5, d.py * CELL, o.neden === 'lav' ? 'lav' : 'hasar', o.neden === 'lav' ? 20 : 15);
      }
    } else if (o.tur === 'kapida') {
      efekt.kapida = true;
    } else if (o.tur === 'kapidan-cikti') {
      efekt.kapida = false;
    } else if (o.tur === 'kazandi') {
      efekt.kapida = false;
      if (!azHareket) for (let i = 0; i < 5; i++) efekt.kutlama.push({ zaman: saat + i * 200, x: d.px * CELL, z: d.py * CELL });
    }
  }

  function lavGorunumu(durum) {
    if (durum === lavGorunen) return;
    lavGorunen = durum;
    const ad = durum === 'sicak' ? 'SICAK' : durum === 'uyari' ? 'UYARI' : 'SONUK';
    lavMat.color.setHex(RENK['LAV_' + ad]);
    lavIsaretMat.color.setHex(RENK['LAV_' + ad + '_ISARET']);
    // Biçim de değişir: sıcak ve uyarıda dolu üçgen, sönükken içi boş üçgen.
    lavDolu.visible = durum !== 'sonuk';
    lavBos.visible = durum === 'sonuk';
  }

  function kameraUygula() {
    // Bakış ve kamera birlikte ötelenir. Karakter yön değiştirince zemin dönmez.
    camera.position.set(kam.x, cerceve.H, kam.z + cerceve.D);
    camera.lookAt(kam);
    camera.updateMatrixWorld(true);
  }

  function kameraOtur() {
    if (bolum < 0) return;
    kam.set(kar.x, 0, kar.z);
    kamAra.copy(kam);
    kamHedef.copy(kam);
    kameraUygula();
  }

  const yaklas = (dt, k) => 1 - Math.exp(-(dt / 1000) * k);

  // dt: milisaniye. d: oyun durumu ya da null (menü).
  function guncelle(dt, d, { azHareket }) {
    saat += dt;
    if (bolum < 0 || !d) {
      if (bolum < 0) {
        const aci = azHareket ? 0.6 : saat * KAMERA.MENU_DONUS;
        camera.position.set(Math.sin(aci) * 20 + 10, 15, Math.cos(aci) * 20 + 8);
        camera.lookAt(10, 0, 8);
        camera.updateMatrixWorld(true);
      }
      return;
    }

    // Karakter: hücreye süreye bağlı yaklaşır.
    const hx = d.px * CELL, hz = d.py * CELL;
    const a = yaklas(dt, HAREKET.KARAKTER_YUMUSAMA);
    kar.x += (hx - kar.x) * a;
    kar.z += (hz - kar.z) * a;
    kar.hareketli = Math.abs(hx - kar.x) > 0.05 || Math.abs(hz - kar.z) > 0.05;
    if (!kar.hareketli) { kar.x = hx; kar.z = hz; }
    karakter.position.x = kar.x;
    karakter.position.z = kar.z;
    const hedefAci = Math.atan2(d.yuz[0], d.yuz[1]);
    let fark = hedefAci - karakter.rotation.y;
    fark = Math.atan2(Math.sin(fark), Math.cos(fark));
    karakter.rotation.y += fark * yaklas(dt, HAREKET.DONUS_YUMUSAMA);

    const u = karakter.userData;
    u.canlandir(saat, kar.hareketli, azHareket);

    // Koruma süresince yalnız karakterde sabit bir hasar rengi göster.
    const korumada = !d.kazandi && d.saat < d.korumaBitis;
    u.bodyMat.emissive.setHex(korumada ? RENK.HASAR_PARLAMA : 0x000000);
    u.bodyMat.emissiveIntensity = korumada ? HAREKET.KORUMA_PARLAKLIK : 0;

    oyuncuIsik.position.set(kar.x, 3, kar.z);
    yonIsik.position.set(kar.x + yonIsikOfset.x, yonIsikOfset.y, kar.z + yonIsikOfset.z);
    yonIsik.target.position.set(kar.x, 0, kar.z);

    if (d.lavVar) lavGorunumu(lavDurumu(d));

    // Kapı, taşlar: süs hareketi. Hareket azaltmada durur.
    if (!azHareket) {
      const hiz = efekt.kapida ? 4 : 1;
      kapi.rotation.z += dt * 0.002 * hiz;
      kapiHalka.rotation.z -= dt * 0.001 * hiz;
      kapiMat.emissiveIntensity = Math.sin(saat * 0.003) * 0.3 + 0.8;
      kapiIsik.intensity = 1.5 + Math.sin(saat * 0.004) * 0.5;
      for (const t of taslar) {
        if (!t.visible) continue;
        t.rotation.y = saat * 0.002; t.rotation.x = saat * 0.001;
        t.position.y = 0.7 + Math.sin(saat * 0.003 + t.userData.faz) * 0.1;
      }
      if (kar.hareketli && saat - kar.sonIz > 80) {
        kar.sonIz = saat;
        sac(kar.x, 0.15, kar.z, 'iz', 1, { hiz: 0.15, azalma: 0.0018, cekim: 0 });
      }
      while (efekt.kutlama.length && efekt.kutlama[0].zaman <= saat) {
        const k = efekt.kutlama.shift();
        sac(k.x + (Math.random() - 0.5) * 2, 1 + Math.random(), k.z + (Math.random() - 0.5) * 2, 'altin', 15);
      }
    } else {
      kapiMat.emissiveIntensity = 0.8;
      kapiIsik.intensity = 1.5;
    }
    // Kapıda bekleme geri bildirimi: halka daralır. Hareket azaltmada da görünür, çünkü bilgi taşır.
    kapiHalka.scale.setScalar(efekt.kapida && d.kapida !== null ? Math.max(0.68, 1 - (d.saat - d.kapida) / 1750) : 1);
    parcaciklariGuncelle(dt);

    // Yalnız sınırı aşan mesafeyi izle. Geri adımda otomatik merkezleme yok.
    const pay = KAMERA.SABIT_ALAN;
    kamHedef.x = THREE.MathUtils.clamp(kamHedef.x, kar.x - pay, kar.x + pay);
    kamHedef.z = THREE.MathUtils.clamp(kamHedef.z, kar.z - pay, kar.z + pay);
    const takip = yaklas(dt, KAMERA.YUMUSAMA);
    kamAra.lerp(kamHedef, takip);
    v3.subVectors(kamAra, kam).multiplyScalar(takip).clampLength(0, KAMERA.HIZ_SINIRI * dt / 1000);
    kam.add(v3);
    kameraUygula();
  }

  function ciz() {
    if (!renderer || kayip) return false;
    renderer.render(scene, camera);
    sayac.cizim++;
    return true;
  }

  // ---- Ölçüm ve test için okuma ----
  function ekranNoktasi(x, y, z) {
    v3.set(x, y, z).project(camera);
    return { x: (v3.x + 1) / 2 * window.innerWidth, y: (1 - v3.y) / 2 * window.innerHeight };
  }

  // Karakterin uç noktaları. Kameradan bu noktalara giden ışınlar duvara çarpmamalı.
  const ORNEK = [
    [0, 0.06, 0.25], [0.2, 0.06, 0.12], [-0.2, 0.06, 0.12], [0, 0.45, 0.3],
    [0.38, 0.5, 0], [-0.38, 0.5, 0], [0, 0.35, -0.36], [0, 1.0, 0.3], [0, KARAKTER_KUTUSU.boy, 0],
  ];
  function karakterKapaliMi() {
    let kapali = 0;
    for (const [dx, dy, dz] of ORNEK) {
      v3.set(kar.x + dx, dy, kar.z + dz);
      const uzaklik = v3.distanceTo(camera.position);
      isin.set(camera.position, v3.sub(camera.position).normalize());
      isin.far = uzaklik - 0.02;
      if (isin.intersectObjects([duvarlar, kapaklar], false).length) kapali++;
    }
    return kapali;
  }

  function karakterKutusu() {
    const k = { x: Infinity, y: Infinity, x2: -Infinity, y2: -Infinity };
    for (const dx of [-KARAKTER_KUTUSU.yari, KARAKTER_KUTUSU.yari]) {
      for (const dy of [0, KARAKTER_KUTUSU.boy]) {
        for (const dz of [-KARAKTER_KUTUSU.yari, KARAKTER_KUTUSU.yari]) {
          const n = ekranNoktasi(kar.x + dx, dy, kar.z + dz);
          k.x = Math.min(k.x, n.x); k.y = Math.min(k.y, n.y); k.x2 = Math.max(k.x2, n.x); k.y2 = Math.max(k.y2, n.y);
        }
      }
    }
    return k;
  }

  function bilgi() {
    let isik = 0, nesne = 0;
    scene.traverse((o) => { nesne++; if (o.isLight) isik++; });
    const k = KADEME[kademeAdi];
    return {
      isik, nesne,
      geometri: renderer ? renderer.info.memory.geometries : 0,
      doku: renderer ? renderer.info.memory.textures : 0,
      cizim: sayac.cizim,
      uretilenGeometri: sayac.geometri,
      uretilenMalzeme: sayac.malzeme,
      kalite: kademeAdi,
      golge: k.golge,
      kenarYumusatma: k.kenarYumusatma,
      pikselOraniSiniri: k.pikselOrani,
      pikselOrani: renderer ? renderer.getPixelRatio() : 0,
      aktifParcacik: parcaciklar.filter((p) => p.omur > 0).length,
    };
  }

  rendererKur(kademeAdi);
  menuKur();

  return {
    karakterSec, menuKur, bolumKur, olay, guncelle, ciz, boyutla, kameraOtur,
    kareSuresiBildir, kaliteAyarla: (ad) => { if (KADEME[ad]) rendererKur(ad); },
    yenidenKur: () => rendererKur(kademeAdi),
    baglamKaybet: () => { try { renderer.forceContextLoss(); } catch { /* uzantı yoksa test atlanır */ } },
    kayipMi: () => kayip,
    bilgi, ekranNoktasi, karakterKapaliMi, karakterKutusu,
    kamera: () => ({
      x: camera.position.x, y: camera.position.y, z: camera.position.z,
      hasarParlakligi: karakter.userData.bodyMat.emissiveIntensity, hizSiniri: KAMERA.HIZ_SINIRI,
    }),
    hucreNoktasi: (c, r) => ekranNoktasi(c * CELL, 0, r * CELL),
  };
}

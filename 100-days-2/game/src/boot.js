// Boot: renderer and scene, the title screen and intro, starting a game, the game loop.

import './game/time.js';   // load order: runs after this
import * as THREE from 'three';
import { clamp } from './core/math.js';
import { $ } from './ui/dom.js';
import { HOUR_SECONDS, TICK, SAVE_KEY } from './core/constants.js';
import { GU } from './gfx/core.js';
import { newGameState, G, R, setG } from './state.js';
import { audioInit, sfx, audioAmbient } from './audio/audio.js';
import { START, biomeAt, heightAt } from './world/terrain.js';
import { nightAmount, puff } from './world/sky.js';
import { GFXQ } from './gfx/quality.js';
import { GFX } from './gfx/textures.js';
import { buildTerrain, updateGround, gfxBakeTerrain } from './gfx/terrain.js';
import { buildSky, updateSky } from './gfx/sky.js';
import { buildPrecip, updatePrecip } from './gfx/weather.js';
import { buildFx, updateFx } from './gfx/fx.js';
import { gfxBuildGrass } from './gfx/grass.js';
import { buildLife } from './gfx/life.js';
import { PP, ppInit, ppResize, gfxRender } from './gfx/post.js';
import { gfxLightPool, gfxUpdate } from './gfx/update.js';
import { INTRO } from './data/text.js';
import { placeNodes } from './world/nodes.js';
import { ambientTemp, survivalStep, updateSeason } from './player/climate.js';
import { groundAt, _fwd, updatePlayer } from './player/movement.js';
import { refreshViewModel, updateViewModel } from './player/viewmodel.js';
import { findTarget } from './player/targeting.js';
import { updateFishing, drawFishing } from './player/fishing.js';
import { setupInput, lockPointer } from './input/keyboard.js';
import { updateBuildGhost } from './build/placement.js';
import { structuresStep, updateStructures } from './build/update.js';
import { tipOnce, lesson } from './ui/tips.js';
import { updateArms, poseArms } from './player/arms.js';
import { initPack } from './player/pack.js';
import { uiDirty, esc, toast, banner, updateNums, buildHUD, updateHUD } from './ui/hud.js';
import { revealFog, prerenderMap } from './ui/map.js';
import { openPanel } from './ui/panels.js';
import { helpHTML, settingsHTML, bindSettingsInputs } from './ui/settings.js';
import { loadSettings, saveGame, readSave, mergeSave, applyWorldState } from './save.js';
import { advanceTime } from './world/days.js';
import { initTouch, goFullscreen, updateTouch } from './input/touch.js';
import { loadStep, warmUp } from './ui/loading.js';   // start-up with a progress bar
import { listBackups, clearBackups, markBroken, isBroken, restoreBackup, nudgeDue } from './backups.js';   // backup saves
import { DIFFICULTY, levelOf, diffOf } from './data/difficulty.js';   // difficulty
import { initCull, updateCull } from './gfx/cull.js';   // draw only what can be seen
import { buildJetty } from './world/jetty.js';
import { buildTown, updateTown } from './world/town.js';
import { buildCreek } from './gfx/creek.js';
import { buildWild, updateWild, showLids } from './world/wild.js';
import { buildBoat, placeBoat, updateBoat } from './player/boat.js';
import { updateTroll } from './player/troll.js';
import { waterY } from './player/swim.js';
import { rangerTick, oldSave, tow } from './player/purse.js';
import './player/crafts.js';
import { updateCamp } from './ui/camp.js';
import { buildWashup, updateWashup } from './world/washup.js';
import './ui/shop.js';
import { updateTide } from './ui/tide.js';
import { updateTackle } from './ui/fishing.js';
import { buildMayor, mayorArrives, updateMayor } from './world/mayor.js';
import './world/folk.js';
import './world/folk-things.js';
import { updateScout } from './world/scout.js';
import { buildHens, updateHens } from './world/hens.js';
import { buildWallabies, updateWallabies } from './world/wallabies.js';
import { buildGoanna, updateGoanna } from './world/goanna.js';
import { updateCrabs } from './world/crabs.js';
import { updateRay } from './world/ray.js';
import { buildEagles, updateEagles } from './world/eagles.js';
import { updateGulls } from './world/gulls.js';
import { updatePoolfolk } from './world/poolfolk.js';
import { updateTurtle } from './world/turtle.js';
import { updateDolphins } from './world/dolphins.js';
import { updateWhale } from './world/whale.js';
import { updateSharks } from './world/sharks.js';
import { updateShapes } from './world/shapes.js';
import { buildCassowary, updateCassowary } from './world/cassowary.js';
import { buildStory, updateStory, arrive } from './world/story.js';
import { buildMuseum, updateMuseum } from './world/museum.js';
import './world/legend.js';
import './world/tale.js';
import './world/oldboat.js';
import './world/wreck.js';
import './world/ranger.js';
import './world/comps.js';
import './world/friends.js';
import './world/cyclone.js';
import './world/finale.js';
import './world/charter.js';
import './world/gift.js';
import './ui/camera.js';
import { updatePots } from './player/pots.js';
import { buildReef, updateReef, updateUnder } from './world/reef.js';
import { buildStingers, updateStingers } from './world/stingers.js';
import { updateDive } from './player/dive.js';
import { buildCrocs, crocsArrive, updateCrocs } from './world/crocs.js';
import { updateBodies } from './world/bodies.js';
import { cleanName, askBox } from './ui/panels.js';


/* ---------- renderer + scene ---------- */
function setQuality(q) {
  q = clamp((q | 0) || 3, 1, 4); R.quality = q; R.Q = GFXQ[q]; if (!R.renderer) return;
  const Q = R.Q, r = R.renderer, gl2 = r.capabilities.isWebGL2;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr));
  R.sun.castShadow = Q.shadow > 0;
  if (Q.shadow && R.sun.shadow.mapSize.x !== Q.shadow) { R.sun.shadow.mapSize.set(Q.shadow, Q.shadow); if (R.sun.shadow.map) { R.sun.shadow.map.dispose(); R.sun.shadow.map = null; } }
  R.shExt = Q.shExt; const sc = R.sun.shadow.camera; sc.left = -Q.shExt; sc.right = Q.shExt; sc.top = Q.shExt; sc.bottom = -Q.shExt; sc.updateProjectionMatrix();
  R.tuftsOn = Q.tufts || !gl2;   // (was R.grass.visible) src/gfx/cull.js draws them
  gfxBuildGrass(gl2 ? Q.grass : 0, Q.gR);
  gfxLightPool(Q.lights, Q.fireShadow);
  GU.uAO.value = gl2 ? Q.ao : 0;
  PP.on = Q.post && PP.ok;
  onResize();
}
function onResize() { if (R.touch && R.started && !R.panel && innerHeight > innerWidth) openPanel('pause'); if (!R.renderer) return; R.camera.aspect = innerWidth / innerHeight; R.camera.updateProjectionMatrix(); R.renderer.setSize(innerWidth, innerHeight);
  const db = R.renderer.getDrawingBufferSize(new THREE.Vector2()); if (GFX.uPx) GFX.uPx.value = db.y / (2 * Math.tan(R.camera.fov * Math.PI / 360)); if (PP.on) ppResize(); }
async function initWorld() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(innerWidth, innerHeight); document.body.insertBefore(renderer.domElement, document.body.firstChild);
  R.renderer = renderer;
  R.scene = new THREE.Scene();
  R.camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 1300); R.camera.rotation.order = 'YXZ'; R.scene.add(R.camera);
  await loadStep(0.02, 'Shaping the coast'); buildTerrain(R.scene);
  buildCreek(R.scene); buildWild(R.scene); buildWashup(); buildJetty(R.scene); buildBoat(R.scene); buildTown(R.scene); R.start = { x: START.x, z: START.z };
  await loadStep(0.08, 'Painting the sky'); buildSky(R.scene); buildPrecip(R.scene); buildFx(R.scene);
  await loadStep(0.11, 'Growing the trees'); placeNodes(R.scene); initCull(R.scene); initPack(); buildMayor(R.scene); buildHens(R.scene); buildWallabies(); buildGoanna(); buildCassowary(R.scene); buildEagles(); buildStory(R.scene); buildMuseum(R.scene); buildCrocs(R.scene); buildReef(R.scene); buildStingers(R.scene);
  await loadStep(0.17, 'Planting grass and flowers'); gfxBakeTerrain(); buildLife(R.scene); ppInit();
  R.torchLight = new THREE.PointLight(0xffa850, 0, 18, 1.6); R.torchLight.position.set(0.3, 0.1, -0.5); R.torchLight.userData.on = false; R.camera.add(R.torchLight);
  await loadStep(0.23, 'Drawing the map'); prerenderMap(); buildHUD();
  setupInput(renderer.domElement);
  addEventListener('resize', onResize);
  await loadStep(0.27, 'Setting up the graphics'); setQuality(R.quality);
  await loadStep(0.29, 'Waking the crocs'); await Promise.race([Promise.all([crocsArrive(), mayorArrives()]), new Promise(res => setTimeout(res, 15000))]);
}

/* ---------- title screen + intro ---------- */
/** the main save's text as stored (or this session's copy) */
function mainSaveText() { let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { } return raw || R.memSave || null; }
/** the difficulty picked for the next New Adventure (remembered in this browser) */
function diffPick() { let d = null; try { d = localStorage.getItem(SAVE_KEY + '_diff'); } catch (e) { } return DIFFICULTY[d] ? d : 'normal'; }
function diffRow() {
  const d = diffPick();
  return '<div class="diffpick">Difficulty for a new adventure: ' + Object.keys(DIFFICULTY).map(k => '<button data-d="' + k + '"' + (k === d ? ' class="on"' : '') + '>' + DIFFICULTY[k].n + '</button>').join('') + '<div class="dnote">' + DIFFICULTY[d].d + '</div></div>';
}
function showTitle() {
  const raw = mainSaveText(), s = isBroken(raw) ? null : readSave(), t = $('title');
  // the save is missing, unreadable or failed to load: offer the newest backup that reads
  const bak = s ? null : listBackups()[0];
  t.innerHTML = '<div class="logo"><div class="l1"><span>100 DAYS</span> <span>OF FISHING</span></div><div class="l2">A BOAT AND A TIDE</div></div>' +
    '<div class="menu">' + (s ? '<button class="big" id="tContinue">▶ Continue <small>— Day ' + s.day + ', Level ' + s.p.level + (levelOf(s) !== 'normal' ? ' · ' + diffOf(s).n : '') + '</small></button>' : '') +
    (bak ? '<button class="big" id="tBackup">⏪ Load your backup <small>— Day ' + bak.day + ', Level ' + bak.level + '</small></button>' : '') +
    '<button class="' + (s ? '' : 'big') + '" id="tNew">🏖️ New Adventure</button><button id="tHelp">❓ How to play</button><button id="tLoad">📂 Load a save file</button></div>' + diffRow() +
    '<div id="tExtra"></div><div class="print"><div class="country">This town and its islands are made up. The real coast that inspired them is the home of many Aboriginal and Torres Strait Islander peoples, who have cared for it for tens of thousands of years.</div><div class="credit">Made for Caspar · Built with three.js · ' + (R.touch ? 'Touch controls on · play with your phone sideways' : 'Best with a mouse and keyboard') + '</div></div>';
  t.style.display = '';
  if (s) $('tContinue').onclick = () => {
    audioInit(); goFullscreen();
    try { setG(mergeSave(s)); applyWorldState(); startGame(false); }
    catch (e) {   // a save that reads but won't load: start again from the title, which offers the backup
      console.warn('This save could not be loaded.', e); markBroken(raw); setG(newGameState());   // (nothing draws the half-loaded save meanwhile)
      alert('Sorry, this saved game could not be loaded.' + (listBackups().length ? ' You can load your backup from the day before instead.' : '')); location.reload();
    }
  };
  if (bak) $('tBackup').onclick = () => {
    audioInit();
    if (!confirm((raw ? 'Your saved game could not be loaded. ' : '') + 'Load your backup from Day ' + bak.day + '?')) return;
    restoreBackup(bak, raw); R.memSave = bak.raw; showTitle();
  };
  $('tNew').onclick = () => {
    audioInit(); goFullscreen();
    if ((s || bak) && !confirm('Start a brand new adventure? Your saved game will be replaced.')) return;
    if (s || bak) { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } clearBackups(); location.reload(); return; }
    playIntro(0);
  };
  t.querySelectorAll('.diffpick button').forEach(b => b.onclick = () => {
    try { localStorage.setItem(SAVE_KEY + '_diff', b.dataset.d); } catch (e) { }
    t.querySelectorAll('.diffpick button').forEach(q => q.classList.toggle('on', q === b));
    t.querySelector('.dnote').textContent = DIFFICULTY[b.dataset.d].d; sfx('click');
  });
  // it opens under the buttons, so go down until this button is at the top: the same button shuts it again
  $('tHelp').onclick = () => { audioInit(); if ($('tExtra').innerHTML) { $('tExtra').innerHTML = ''; t.scrollTop = 0; return; } $('tExtra').innerHTML = '<div class="tbox">' + helpHTML() + settingsHTML() + '</div>'; bindSettingsInputs($('tExtra')); $('tHelp').scrollIntoView(); };
}
const INTRO_ART = ['🏖️'];
function playIntro(i) {
  const [h, body] = INTRO[i], t = $('title');
  t.innerHTML = '<div class="intro"><div class="art">' + INTRO_ART[i] + '</div><h2>' + h + '</h2><p>' + body + '</p>' + (i === INTRO.length - 1 ? '<p class="nameit">Your name: <input id="iName" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Sam"></p>' : '') + '<div class="menu"><button class="big" id="iNext">' + (i < INTRO.length - 1 ? 'Next ▶' : '🏖️ Start') + '</button><button id="iSkip">Skip the introduction</button></div></div>';
  sfx('page');
  const begin = guided => { const n = $('iName'); startGame(true, guided, cleanName(n && n.value) || 'Sam'); };   // (skipping leaves out the first week; the stories are there either way)
  $('iNext').onclick = () => i < INTRO.length - 1 ? playIntro(i + 1) : begin(true); $('iSkip').onclick = () => begin(false); if ($('iName')) askBox($('iName'), () => begin(true));
}
function startGame(isNew, guided, name) {
  $('title').style.display = 'none'; $('hud').style.display = '';
  if (isNew) {
    setG(newGameState()); G.p.x = R.start.x; G.p.z = R.start.z; G.p.yaw = START.yaw;
    const d = diffPick(); if (d !== 'normal') G.diff = d;   // (Normal games save exactly as before)
    R.newGift(); if (name) G.story.name = name; if (guided) arrive();   // off the boat: src/world/story.js
  }
  G.p.y = 99; G.p.y = groundAt(G.p.x, G.p.z); R.ground = G.p.y; G.p.vy = 0; oldSave(); showLids(); placeBoat(); updateSeason();
  R.started = true; R.paused = false; R.acc = 0;
  R.vmId = null; refreshViewModel(); uiDirty();
  if (isNew && guided) saveGame();
  else if (isNew) { setTimeout(() => { banner('DAY 1', 'Friday. The co-op is open.'); }, 500); setTimeout(() => {
    lesson('walk', '🚶', 'Getting around', '<b>W A S D</b> to walk.', 'Move the <b>mouse</b> to look.', 'Press <b>E</b> to talk and pick things up.');
    lesson('rod', '🎣', 'Your first fish', 'Press <b>5</b> for your rod.', 'Catch a fish. Press <b>E</b> to keep it.', 'Sell it to <b>Jo</b> at the co-op.'); }, 5500); saveGame(); }
  else banner('DAY ' + G.day, 'Welcome back.');
  lockPointer();
}

/* ---------- per-second checks ---------- */
function slowTick() {
  const p = G.p, b = biomeAt(p.x, p.z);
  R.biome = b;
  R.stepKind = p.y < waterY() - 0.2 ? 'water' : groundAt(p.x, p.z) > heightAt(p.x, p.z) + 0.08 ? 'wood' : b === 'beach' ? 'sand' : 'grass';
  revealFog(); rangerTick(); updateWashup();
  if (G.day === 1 && G.hour > 17.5 && G.hour < 19) tipOnce('dusk', 'The sun is setting. A <b>Campfire</b> gives light and cooks your fish. Build a <b>Lean-to Shelter</b> to sleep in (press <b>B</b>).');
  if (G.p.food < 20) tipOnce('hungry', 'You are getting hungry! Press <b>F</b> to eat. Cooked food is best.');
  if (G.p.water < 20) tipOnce('thirsty', 'You are thirsty! Shake down a coconut, or look at water and press <b>E</b> to drink.');
  if (R.t - R.lastSave > 60 && !R.panel && !R.cinematic && !R.crocNear()) saveGame();
  if (nudgeDue(G) && !R.panel && !R.sleeping && !R.cinematic) { G.flags.exportNudge = G.day; toast('📤 Day ' + G.day + '! A good moment to keep a copy of your game: pause menu → <b>Export save</b>.', 'tip', 10000); }
}

/* ---------- loop ---------- */
let _last = performance.now(), _secT = 0, _fpsN = 0, _fpsT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - _last) / 1000); _last = now;
  _fpsN++; _fpsT += dt; if (_fpsT > 1) { R.fps = _fpsN / _fpsT; _fpsN = 0; _fpsT = 0; }
  R.t += dt;
  if (!R.started) { titleCamera(dt); renderFrame(dt); return; }
  const live = !R.panel && !R.sleeping && !R.lesson;
  if (live && !R.cinematic && !R.waits) {   // (R.waits: the clock waits for you, src/world/cyclone.js)
    R.acc += dt;
    while (R.acc >= TICK) {
      R.acc -= TICK; const gh = TICK / HOUR_SECONDS;
      ambientTemp(); survivalStep(gh, { sprint: R.sprinting }); structuresStep(gh); advanceTime(gh, false);
    }
  } else R.acc = 0;
  if (live) {
    updatePlayer(dt); updateBoat(dt); updateTroll(dt); updateFishing(dt); updateBuildGhost(); updateTown(dt); updateWild(dt); updateStory(dt, true); updateMuseum(dt); updateMayor(dt); updateScout(dt); updateHens(dt); updateWallabies(dt); updateGoanna(dt); updateCassowary(dt); updateCrabs(dt); updateRay(dt); updateEagles(dt); updateGulls(dt); updatePoolfolk(dt); updateTurtle(dt); updateDolphins(dt); updateWhale(dt); updateSharks(dt); updateShapes(dt); updateCrocs(dt, true); updateBodies(dt); updatePots(dt); updateReef(dt); updateStingers(dt); updateDive(dt);
    _secT -= dt; if (_secT <= 0) { _secT = 1; slowTick(); }
    R.target = R.build ? null : findTarget();
    // falling trees and pop-in effects
    for (let i = R.fx.length - 1; i >= 0; i--) {
      const f = R.fx[i]; f.t += dt;
      if (f.kind === 'fall') { f.m.rotation.x = Math.min(Math.PI / 2, f.t * f.t * 2.4); if (f.t > 2.2) { f.m.position.y -= dt * 2; } if (f.t > 3) { R.scene.remove(f.m); R.fx.splice(i, 1); } else if (f.t > 1.1 && !f.dust) { f.dust = true; const a = f.m.rotation.y; puff(f.m.position.x + Math.sin(a) * 4, f.m.position.y + 0.3, f.m.position.z + Math.cos(a) * 4, 0x9a8a6a, 14, { size: 0.5 }); R.shake = Math.max(R.shake, 0.15); } }
      if (f.kind === 'pop') { const k = Math.min(1, f.t / 0.25); f.m.scale.setScalar(0.6 + 0.4 * k + Math.sin(k * Math.PI) * 0.12); if (k >= 1) { f.m.scale.setScalar(1); R.fx.splice(i, 1); } }
    }
  } else { updatePlayerCamOnly(); updateBoat(dt); updateTown(dt); updateStory(dt, false); updateMuseum(dt); updateMayor(dt); updateScout(dt); updateHens(dt); updateWallabies(dt); updateGoanna(dt); updateCassowary(dt); updateCrabs(dt); updateRay(dt); updateEagles(dt); updateGulls(dt); updatePoolfolk(dt); updateTurtle(dt); updateDolphins(dt); updateWhale(dt); updateSharks(dt); updateShapes(dt); updateCrocs(dt, false); }
  updateArms(dt); updateViewModel(dt); poseArms(dt); drawFishing(dt); updateStructures(dt);
  { const off = !!R.handsOff || R.camUp(); if (off || R.handsWere) { for (const c of R.camera.children) if (!c.isLight) c.visible = !off; R.handsWere = off; } }   // somebody else has the rod
  const lamp = R.fitted('light') && nightAmount() > 0.15 && !R.torchLight.userData.on; if (lamp !== R.lampOn) { R.lampOn = lamp; R.torchLight.color.setHex(lamp ? 0xfff2d8 : 0xffa850); R.torchLight.distance = lamp ? 60 : 18; R.torchLight.position.set(0.3, lamp ? 0.9 : 0.1, lamp ? -12 : -0.5); }
  GU.uLamp.value.set(-Math.sin(G.p.yaw), lamp ? nightAmount() : 0, -Math.cos(G.p.yaw));
  R.torchLight.intensity = lamp ? 4 : R.torchLight.userData.on ? (0.5 + nightAmount() * 1.0) * (1 + Math.sin(R.t * 17) * 0.06) : 0;
  R.camStep(dt); updateHUD(dt); updateTide(); updateCamp(dt); updateTackle(); updateNums(dt); updateTouch(dt);
  renderFrame(dt); R.camShot();
}
function updatePlayerCamOnly() { const p = G.p; R.camera.position.set(p.x, p.y + (R.eye || 1.62), p.z); R.camera.rotation.set(p.pitch, p.yaw, 0); R.camera.getWorldDirection(_fwd); }
function renderFrame(dt) {
  if (!R.renderer) return;
  updateSky(dt); updatePrecip(dt); updateFx(dt); audioAmbient(dt);
  R.camera.rotation.order = 'YXZ';
  gfxUpdate(dt);
  updateGround(); updateCull(); updateUnder(dt);
  gfxRender();
}
function titleCamera(dt) {
  const a = R.t * 0.05, c = R.camera;   // slowly along the beach, in the morning light
  G.hour = 8.2;
  c.rotation.order = 'YXZ';
  c.position.set(-60 + Math.sin(a) * 40, 16, 330 + Math.cos(a) * 30);
  c.lookAt(-240, 6, 150);
  R.biome = 'beach';
}

/* ---------- boot ---------- */
async function boot() {
  loadSettings(); initTouch();
  if (!window.WebGLRenderingContext) { $('loading').innerHTML = 'Sorry — this browser can\'t show 3D graphics (WebGL).'; return; }
  try { await initWorld(); await warmUp(() => { titleCamera(0); renderFrame(0); }); }
  catch (e) { $('loading').innerHTML = 'Something went wrong while building the beach:<br><small>' + esc(e.message) + '</small>'; console.error(e); return; }
  $('loading').style.display = 'none';
  showTitle();
  requestAnimationFrame(frame);
}
window.addEventListener('load', () => setTimeout(boot, 30));

R.tow = tow; R.startGame = startGame;
export { setQuality, onResize, initWorld, showTitle, INTRO_ART, playIntro, startGame, slowTick, _last, _secT, _fpsN, _fpsT, frame, updatePlayerCamOnly, renderFrame, titleCamera, boot };

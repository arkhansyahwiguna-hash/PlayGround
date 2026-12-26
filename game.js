
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const root = document.querySelector('#game-root');
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x101d32); scene.fog = new THREE.FogExp2(0x101d32, .009);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 360); camera.position.set(0, 5.2, 10.5);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  console.warn('WebGL unavailable:', error);
  const fallback = document.createElement('div');
  fallback.style.cssText='position:absolute;inset:0;background:radial-gradient(circle at 50% 70%,#15344a,#07111d 70%)';
  root.appendChild(fallback);
}
if (renderer) renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
if (renderer) { renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2; root.appendChild(renderer.domElement); }
scene.add(new THREE.HemisphereLight(0x9bc8ff, 0x18202c, 1.45));
const moon = new THREE.DirectionalLight(0xc6dcff, 2.5); moon.position.set(-15, 28, 7); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); scene.add(moon);
const glowA = new THREE.PointLight(0x31dff4, 17, 70); glowA.position.set(-12, 8, -27); scene.add(glowA);
const glowB = new THREE.PointLight(0xff377e, 14, 65); glowB.position.set(14, 6, -47); scene.add(glowB);
const mat = (color, roughness=.55, metalness=.12, extra={}) => new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
const mats = { asphalt:mat(0x222b37,.92), cyan:mat(0x51f4ee,.25,.4,{emissive:0x139aa4,emissiveIntensity:1.2}), pink:mat(0xff3b72,.3,.3,{emissive:0xb21242,emissiveIntensity:1.1}), dark:mat(0x101a27,.65,.24), lamp:mat(0xafffff,.18,.1,{emissive:0x5cfaff,emissiveIntensity:3}), glass:mat(0x152f42,.18,.6,{emissive:0x0d2335,emissiveIntensity:.4}), tire:mat(0x090d13,.85), metal:mat(0x8896a3,.25,.8), gold:mat(0xffc455,.3,.3,{emissive:0xc37212,emissiveIntensity:.8}) };
function curveAt(d){return Math.sin(d*.0042)*5.4+Math.sin(d*.00165+1)*8.2+Math.sin(d*.009)*.75;}
const roadGeo=new THREE.BufferGeometry(), roadRows=90, roadCols=10, roadWidth=15;
const roadPositions=new Float32Array((roadRows+1)*(roadCols+1)*3), roadIndices=[];
for(let r=0;r<roadRows;r++)for(let c=0;c<roadCols;c++){const a=r*(roadCols+1)+c,b=a+roadCols+1;roadIndices.push(a,a+1,b,b,a+1,b+1);}
roadGeo.setIndex(roadIndices);roadGeo.setAttribute('position',new THREE.BufferAttribute(roadPositions,3));
const road=new THREE.Mesh(roadGeo,mats.asphalt);road.receiveShadow=true;scene.add(road);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),mat(0x101a25,.95));ground.rotation.x=-Math.PI/2;ground.position.y=-.23;ground.position.z=-120;scene.add(ground);
const edgeStripes=[];for(const side of [-1,1])edgeStripes.push({mesh:{userData:{}},side});
const laneDashes=[];for(let lane=-1;lane<=1;lane+=2)for(let i=0;i<38;i++){const mesh=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,1.45),mat(0xc8e0e8,.38,.2));scene.add(mesh);laneDashes.push({mesh,lane,index:i});}
function makeCar(color,accent,playerCar=false){
 const g=new THREE.Group(), bodyMat=mat(color,.25,.52), accentMat=mat(accent,.28,.35,{emissive:accent,emissiveIntensity:.45});
 const box=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;};
 box(1.72,.52,3.15,bodyMat,0,.72,0);box(1.48,.23,.88,bodyMat,0,.54,-1.3);box(1.2,.54,1.35,mats.glass,0,1.17,-.2);box(1.08,.07,.78,bodyMat,0,1.46,-.12);box(1.92,.12,.25,mats.dark,0,.38,-1.62);box(1.95,.12,.26,accentMat,0,1.12,1.47);
 for(const x of [-.75,.75]){box(.09,.3,.1,mats.dark,x,1,1.43);for(const z of [-.95,1]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.25,14),mats.tire);w.rotation.z=Math.PI/2;w.position.set(x,.45,z);w.castShadow=true;g.add(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.27,12),mats.metal);hub.rotation.z=Math.PI/2;hub.position.set(x,.45,z);g.add(hub);}box(.44,.09,.08,mats.lamp,x*.65,.66,-1.69);box(.47,.12,.08,mats.pink,x*.65,.72,1.62);}
 const under=new THREE.PointLight(accent,playerCar?2.2:1.15,5);under.position.set(0,.25,.1);g.add(under);
 if(playerCar){g.userData.flames=[];for(const x of [-.44,.44]){const f=new THREE.Mesh(new THREE.ConeGeometry(.16,.8,9),new THREE.MeshBasicMaterial({color:0x62faff}));f.rotation.x=Math.PI/2;f.position.set(x,.59,2.03);g.add(f);g.userData.flames.push(f);}}
 return g;
}
const player=makeCar(0x13dfe0,0x53fcf2,true);scene.add(player);
const opponents=[],opponentColors=[[0xff3976,0xff87ad],[0xffa832,0xffd26b],[0x8d6aff,0xb5a2ff],[0x55aaff,0x8edbff]];
function makeLamp(){const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.13,6,7),mats.dark);pole.position.y=3;g.add(pole);const arm=new THREE.Mesh(new THREE.BoxGeometry(1.8,.09,.1),mats.dark);arm.position.set(-.72,5.85,0);g.add(arm);const bulb=new THREE.Mesh(new THREE.BoxGeometry(.45,.13,.3),mats.lamp);bulb.position.set(-1.35,5.75,0);g.add(bulb);const light=new THREE.PointLight(0x5cfaff,7,14);light.position.set(-1.3,5.4,0);g.add(light);return g;}
const streetObjects=[];for(let i=0;i<22;i++)for(const side of [-1,1]){const o=makeLamp();o.userData.distance=i*22+(side===1?11:0);o.userData.side=side;scene.add(o);streetObjects.push(o);}
function makePickup(){const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(.82,.045,8,28),mats.cyan);ring.rotation.x=Math.PI/2;g.add(ring);const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.48),new THREE.MeshStandardMaterial({color:0x83ffff,emissive:0x22cddd,emissiveIntensity:2.2,metalness:.2,roughness:.2}));crystal.position.y=.25;g.add(crystal);const light=new THREE.PointLight(0x43f4ff,4.5,8);light.position.y=.4;g.add(light);g.userData.crystal=crystal;return g;}
const pickups=[];for(let i=0;i<13;i++){const p=makePickup();p.userData.distance=115+i*205;p.userData.lateral=[-4.2,0,4.2][i%3];scene.add(p);pickups.push(p);}
function makeEnemy(d,x,pair,i){const o=makeCar(...pair);o.userData.distance=d;o.userData.lateral=x;o.userData.index=i;o.userData.phase=Math.random()*10;o.userData.hit=false;scene.add(o);opponents.push(o);}
for(let i=0;i<4;i++)makeEnemy(72+i*64,[-4.2,0,4.2,1.5][i],opponentColors[i],i);
const projectiles=[];
function makeProjectile(target,rocket){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.SphereGeometry(rocket?.16:.11,10,8),rocket?mats.pink:mats.cyan));const glow=new THREE.PointLight(rocket?0xff2874:0x47faff,4,9);g.add(glow);const trail=new THREE.Mesh(new THREE.ConeGeometry(.12,.7,8),rocket?mats.pink:mats.cyan);trail.rotation.x=-Math.PI/2;trail.position.z=.38;g.add(trail);g.position.set(player.position.x,1.05,-1.8);scene.add(g);projectiles.push({mesh:g,target,rocket,life:0});}
let gameState='menu',distance=0,lateral=0,steer=0,speed=0,armor=100,boost=100,rockets=0,kos=0,elapsed=0,fireCooldown=0,lastTime=0,hitFlash=0,toastTimer=0,soundOn=true;
const keys=new Set(),$=id=>document.getElementById(id),hud=$('hud'),overlay=$('overlay'),loading=$('loading');
function showMessage(text){const n=$('center-message');n.textContent=text;n.classList.remove('show');void n.offsetWidth;n.classList.add('show');}
function showPickup(){const n=$('pickup-toast');n.classList.add('show');toastTimer=1.7;}
function updateHUD(){
 $('speed').textContent=String(Math.round(speed)).padStart(3,'0');$('speed-fill').style.width=`${Math.min(100,speed/3.3)}%`;
 $('distance').textContent=Math.floor(distance).toLocaleString('id-ID');$('distance-fill').style.width=`${(distance%1000)/10}%`;
 $('armor-text').textContent=`${Math.max(0,Math.ceil(armor))}%`;$('armor-fill').style.width=`${Math.max(0,armor)}%`;$('boost-fill').style.width=`${boost}%`;
 $('ammo').textContent=rockets?`×${rockets}`:'∞';$('weapon-name').textContent=rockets?'HOMING ROCKET':'PULSE BLAST';$('weapon-icon').textContent=rockets?'➤':'◇';$('weapon-hint').textContent=rockets?'SPACE / TAP UNTUK MENEMBAK':'PULSE AUTO • SPACE / TAP';
 const ahead=opponents.filter(o=>o.visible&&!o.userData.hit&&o.userData.distance>distance-1).length;$('position').innerHTML=`${Math.min(4,1+Math.max(0,ahead-1))}<span>/ 04</span>`;
}
function startRace(){distance=0;lateral=0;speed=0;armor=100;boost=100;rockets=0;kos=0;elapsed=0;fireCooldown=0;window.midRaceMessage=false;gameState='racing';overlay.classList.add('hidden');$('result-overlay').classList.add('hidden');hud.style.opacity='1';opponents.forEach((o,i)=>{o.visible=true;o.userData.hit=false;o.userData.distance=72+i*64;o.userData.lateral=[-4.2,0,4.2,1.5][i];});pickups.forEach((p,i)=>{p.visible=true;p.userData.distance=115+i*205;p.userData.lateral=[-4.2,0,4.2][i%3];});player.position.set(0,0,0);showMessage('3');let n=3;const timer=setInterval(()=>{if(gameState!=='racing'){clearInterval(timer);return;}n--;if(n>0)showMessage(String(n));else{showMessage('GO!');clearInterval(timer);}},800);}
function endRace(won){if(gameState!=='racing')return;gameState='result';speed=0;$('result-title').textContent=won?'YOU RULE.':'RUN OVER.';$('result-copy').textContent=won?'Jalanan malam ini milikmu.':'Armor habis. Tapi balapan belum selesai.';$('result-distance').textContent=`${Math.floor(distance).toLocaleString('id-ID')} M`;$('result-kos').textContent=kos;$('result-overlay').classList.remove('hidden');}
function fire(){if(gameState!=='racing'||fireCooldown>0)return;const target=opponents.filter(o=>o.visible&&!o.userData.hit&&o.userData.distance>distance+7).sort((a,b)=>Math.abs(a.userData.distance-distance)-Math.abs(b.userData.distance-distance))[0];if(!target){fireCooldown=.22;return;}if(rockets>0){rockets--;makeProjectile(target,true);fireCooldown=.62;}else{makeProjectile(target,false);fireCooldown=.46;}const c=$('crosshair');c.classList.remove('fire');void c.offsetWidth;c.classList.add('fire');}
function setAction(action,down){if(action==='left')steer=down?-1:(steer<0?0:steer);if(action==='right')steer=down?1:(steer>0?0:steer);if(action==='fire'&&down)fire();if(action==='boost'&&down&&boost>8&&gameState==='racing')boost=Math.max(0,boost-28);}
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Space','Shift'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='ArrowLeft'||e.code==='KeyA')steer=-1;if(e.code==='ArrowRight'||e.code==='KeyD')steer=1;if(e.code==='Space'&&!e.repeat)fire();});
window.addEventListener('keyup',e=>{keys.delete(e.code);if((e.code==='ArrowLeft'||e.code==='KeyA')&&steer<0)steer=0;if((e.code==='ArrowRight'||e.code==='KeyD')&&steer>0)steer=0;});
document.querySelectorAll('.mobile-controls button').forEach(b=>{const a=b.dataset.action;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setAction(a,true);});b.addEventListener('pointerup',()=>setAction(a,false));b.addEventListener('pointercancel',()=>setAction(a,false));});
$('start-btn').addEventListener('click',startRace);$('retry-btn').addEventListener('click',startRace);$('sound-btn').addEventListener('click',()=>{soundOn=!soundOn;$('sound-btn').querySelector('.sound-word').textContent=soundOn?'SOUND ON':'SOUND OFF';});
const particles = [];
function explode(car, color = 0xff527b) {
  const origin = car.position.clone();
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
  for (let i = 0; i < 18; i++) {
    const piece = new THREE.Mesh(new THREE.IcosahedronGeometry(.08 + Math.random() * .14, 0), material.clone());
    piece.position.copy(origin).add(new THREE.Vector3((Math.random() - .5) * 1.7, .4 + Math.random() * 1.5, (Math.random() - .5) * 1.8));
    scene.add(piece);
    particles.push({ mesh: piece, velocity: new THREE.Vector3((Math.random() - .5) * 8, 2 + Math.random() * 7, (Math.random() - .5) * 8), life: .75 + Math.random() * .6 });
  }
}
function updateRoad() {
  for (let row = 0; row <= roadRows; row++) {
    const z = 20 - row * 2.8;
    const d = distance - z;
    const center = curveAt(d) - curveAt(distance);
    for (let col = 0; col <= roadCols; col++) {
      const idx = (row * (roadCols + 1) + col) * 3;
      roadPositions[idx] = center - roadWidth / 2 + roadWidth * col / roadCols;
      roadPositions[idx + 1] = -.105;
      roadPositions[idx + 2] = z;
    }
  }
  roadGeo.attributes.position.needsUpdate = true;
  roadGeo.computeVertexNormals();
  for (const { mesh, side } of edgeStripes) {
    for (let i = 0; i < 45; i++) {
      // Each edge uses a short sequence of emissive blocks.
      let item = mesh.userData.blocks?.[i];
      if (!item) {
        item = new THREE.Mesh(new THREE.BoxGeometry(.22, .045, 2.15), side < 0 ? mats.cyan : mats.pink);
        scene.add(item); (mesh.userData.blocks ??= []).push(item);
      }
      const z = 18 - i * 5.2, d = distance - z;
      item.position.set(curveAt(d) - curveAt(distance) + side * (roadWidth / 2 + .05), -.07, z);
    }
  }
  for (const { mesh, lane, index } of laneDashes) {
    const z = 18 - index * 6.3, d = distance - z;
    mesh.position.set(curveAt(d) - curveAt(distance) + lane * 2.5, -.075, z);
  }
}
function updateSceneObjects(dt) {
  for (const obj of streetObjects) {
    let d = obj.userData.distance;
    while (d < distance - 24) d += 484;
    while (d > distance + 475) d -= 484;
    obj.position.set(curveAt(d) - curveAt(distance) + obj.userData.side * 10.5, -.12, distance - d);
    obj.rotation.y = obj.userData.side > 0 ? Math.PI : 0;
  }
  for (const enemy of opponents) {
    if (enemy.userData.hit) continue;
    if (enemy.userData.distance < distance - 13) {
      enemy.userData.distance = distance + 95 + Math.random() * 200;
      enemy.userData.lateral = [-4.3, 0, 4.3][Math.floor(Math.random() * 3)];
    }
    if (!enemy.visible) continue;
    const d = enemy.userData.distance;
    const z = distance - d;
    const weave = Math.sin(elapsed * .75 + enemy.userData.phase) * .32;
    enemy.position.set(curveAt(d) - curveAt(distance) + enemy.userData.lateral + weave, 0, z);
    enemy.rotation.y = Math.sin(elapsed * .7 + enemy.userData.phase) * .025;
    if (gameState === 'racing' && Math.abs(z) < 2.65 && Math.abs(lateral - enemy.userData.lateral - weave) < 1.75) {
      armor = Math.max(0, armor - 27); speed *= .55; enemy.userData.distance += 90;
      hitFlash = .38; explode(player, 0xff7c57); showMessage('IMPACT!');
      if (armor <= 0) endRace(false);
    }
  }
  for (const pickup of pickups) {
    if (!pickup.visible) continue;
    const z = distance - pickup.userData.distance;
    const d = pickup.userData.distance;
    pickup.position.set(curveAt(d) - curveAt(distance) + pickup.userData.lateral, .95 + Math.sin(elapsed * 3 + d) * .13, z);
    pickup.rotation.y += dt * 1.8;
    pickup.userData.crystal.rotation.y = elapsed * 1.4;
    if (gameState === 'racing' && Math.abs(z) < 2.6 && Math.abs(lateral - pickup.userData.lateral) < 2) {
      pickup.visible = false; rockets = Math.min(6, rockets + 3); boost = Math.min(100, boost + 24); showPickup();
    }
  }
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const shot = projectiles[i], target = shot.target;
    if (!target.visible || target.userData.hit) { scene.remove(shot.mesh); projectiles.splice(i, 1); continue; }
    shot.life += dt;
    const targetZ = distance - target.userData.distance;
    const targetX = curveAt(target.userData.distance) - curveAt(distance) + target.userData.lateral;
    shot.mesh.position.z -= dt * (shot.rocket ? 65 : 52);
    shot.mesh.position.x += (targetX - shot.mesh.position.x) * Math.min(1, dt * 4);
    shot.mesh.position.y = 1.05 + Math.sin(elapsed * 20 + i) * .06;
    if (shot.mesh.position.z <= targetZ + 1 || shot.life > 2.8) {
      scene.remove(shot.mesh); projectiles.splice(i, 1);
      if (shot.mesh.position.z <= targetZ + 3) {
        target.userData.hit = true; target.visible = false; kos++;
        explode(target, shot.rocket ? 0xff3980 : 0x54f7ed);
        showMessage(shot.rocket ? 'TARGET DOWN' : 'NICE SHOT');
        if (distance > 1800 && kos >= 5) endRace(true);
      }
    }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt; p.mesh.position.addScaledVector(p.velocity, dt); p.velocity.y -= 10 * dt;
    p.mesh.material.opacity = Math.max(0, p.life); p.mesh.rotation.x += dt * 5; p.mesh.rotation.y += dt * 7;
    if (p.life <= 0) { scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); particles.splice(i, 1); }
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.04, lastTime ? (now - lastTime) / 1000 : .016); lastTime = now; elapsed += dt;
  if (gameState === 'racing') {
    const boosting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const targetSpeed = boosting && boost > 0 ? 345 : 275;
    speed = Math.min(targetSpeed, speed + dt * (speed < 75 ? 76 : 25));
    if (boosting && boost > 0) boost = Math.max(0, boost - dt * 31); else boost = Math.min(100, boost + dt * 10);
    distance += speed / 3.6 * dt * 1.38;
    lateral += steer * dt * (6.2 + speed * .012);
    lateral = THREE.MathUtils.clamp(lateral, -7.5, 7.5);
    if (Math.abs(lateral) > 6.15) {
      speed = Math.max(90, speed - dt * 88);
      armor = Math.max(0, armor - dt * 7);
      hitFlash = Math.max(hitFlash, .05);
    }
    if (fireCooldown > 0) fireCooldown -= dt;
    if (toastTimer > 0 && (toastTimer -= dt) <= 0) $('pickup-toast').classList.remove('show');
    if (distance > 2600) endRace(true);
    if (distance > 1300 && distance < 1330 && !window.midRaceMessage) { window.midRaceMessage = true; showMessage('FINAL LAP'); }
    if (armor <= 0) endRace(false);
    updateHUD();
  } else {
    // Slow, cinematic motion keeps the title screen alive before the race begins.
    distance = gameState === 'menu' ? (distance + dt * 10) % 400 : distance;
    speed = gameState === 'menu' ? 70 : 0;
  }
  if (gameState === 'menu') {
    player.position.x = Math.sin(elapsed * .35) * .25;
    player.rotation.z = Math.sin(elapsed * .5) * .012;
    camera.position.x += (player.position.x * .45 - camera.position.x) * dt * 1.2;
  } else {
    player.position.x = lateral;
    player.rotation.z += ((-steer * .075) - player.rotation.z) * Math.min(1, dt * 4);
    camera.position.x += (lateral * .4 - camera.position.x) * dt * 2.5;
  }
  player.position.y = gameState === 'racing' ? Math.sin(elapsed * 26) * .018 : 0;
  const boostFlame = gameState === 'racing' && ((keys.has('ShiftLeft') || keys.has('ShiftRight')) && boost > 0);
  player.userData.flames?.forEach(flame => { flame.scale.set(1, 1, boostFlame ? 1.4 + Math.random() * .7 : .45 + Math.random() * .25); flame.visible = gameState !== 'menu' || true; });
  const lookX = gameState === 'menu' ? 0 : lateral * .22;
  camera.position.y += ((gameState === 'racing' ? 5.15 : 5.4) - camera.position.y) * dt * 1.5;
  camera.position.z = 10.6;
  camera.lookAt(lookX, .9, -14);
  if (renderer && hitFlash > 0) { hitFlash -= dt; renderer.toneMappingExposure = 1.2 + Math.sin(elapsed * 60) * .2; } else if (renderer) renderer.toneMappingExposure += (1.2 - renderer.toneMappingExposure) * dt * 4;
  updateRoad(); updateSceneObjects(dt);
  if (renderer) renderer.render(scene, camera);
}
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < 600 ? 67 : 62; camera.updateProjectionMatrix();
  if (renderer) { renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); }
});
hud.style.opacity = '0';
$('crosshair').style.opacity = '1';
$('crosshair').style.top = '48%';
requestAnimationFrame(() => loading.classList.add('done'));
setTimeout(() => loading.remove(), 650);
requestAnimationFrame(frame);

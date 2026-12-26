(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const ui = {
    start: $('startScreen'), result: $('resultScreen'), startBtn: $('startBtn'), restart: $('restartBtn'),
    pos: $('position'), lap: $('lap'), lapPercent: $('lapPercent'), lapRing: $('lapRing'), progress: $('progressFill'),
    distance: $('distance'), speed: $('speed'), speedBar: $('speedBar'), gear: $('gear'), clock: $('raceClock'),
    toast: $('powerupToast'), damage: $('damageFlash'), callout: $('centerCallout'),
    weaponCard: $('weaponCard'), weaponSymbol: $('weaponSymbol'), weaponName: $('weaponName'), weaponDesc: $('weaponDesc'), weaponCount: $('weaponCount'),
    resultKicker: $('resultKicker'), resultTitle: $('resultTitle'), resultMessage: $('resultMessage'), resultPosition: $('resultPosition'), resultTime: $('resultTime'), resultKOs: $('resultKOs')
  };
  const WEP = [
    {name:'PULSE BLAST',desc:'GELOMBANG EMP / LUMPUHKAN RIVAL',icon:'ϟ',color:'#45f2ff'},
    {name:'SEEKER MISSILE',desc:'PELURU KUNCI TARGET / HOMING',icon:'➤',color:'#ff5976'},
    {name:'NITRO BURST',desc:'BOOST KECEPATAN / 2.5 DETIK',icon:'✦',color:'#ffcf55'}
  ];
  const rivals = [
    {name:'KIRA',car:'FALCON X',color:'#ff4264',progress:22,lane:-1,speed:278,stun:0,flash:0},
    {name:'ZERO',car:'SPECTRE',color:'#b66aff',progress:-18,lane:0,speed:266,stun:0,flash:0},
    {name:'ROOK',car:'BULLDOG',color:'#ffc04e',progress:-63,lane:1,speed:255,stun:0,flash:0}
  ];
  const keys = new Set();
  const state = {running:false,started:false,ended:false,playerProgress:0,speed:0,steer:0,lane:0,lapLength:900,totalLaps:3,time:0,last:0,inventory:[],pickups:[],particles:[],projectiles:[],nextPickup:260,kos:0,nitro:0,hitTimer:0,toastTimer:0,shake:0,trackDistance:0,calloutTimer:0,countdown:0,sound:true,previousPosition:4};
  let width=800,height=500,dpr=1,frame=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const rand=(a,b)=>a+Math.random()*(b-a);

  function resize(){
    const r=canvas.getBoundingClientRect(); dpr=Math.min(window.devicePixelRatio||1,1.6);
    width=Math.max(1,r.width); height=Math.max(1,r.height);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize',resize);

  function trackCurve(progress){return Math.sin(progress/410)*.10+Math.sin(progress/930+1.4)*.055+Math.sin(progress/1650)*.05;}
  function roadPoint(z,progress=state.playerProgress){
    const horizon=height*.38;
    const t=clamp(1-z,0,1); const y=horizon+Math.pow(t,1.62)*(height-horizon);
    const roadW=mix(width*.09,width*.77,Math.pow(t,1.05));
    const center=width*.5+trackCurve(progress+(1-z)*560)*roadW*.50;
    return {x:center,y,w:roadW,t};
  }
  function renderBackground(){
    const sky=ctx.createLinearGradient(0,0,0,height*.7);sky.addColorStop(0,'#10192a');sky.addColorStop(.56,'#33435a');sky.addColorStop(1,'#b64f64');
    ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
    const horizon=height*.38;
    const glow=ctx.createRadialGradient(width*.52,horizon,4,width*.52,horizon,width*.53);
    glow.addColorStop(0,'#ffbb8b76');glow.addColorStop(.45,'#f2756d29');glow.addColorStop(1,'#f2756d00');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height*.7);
    // distant moon, stars, and layered neon skyline
    ctx.fillStyle='#ffd6bb';ctx.globalAlpha=.65;ctx.beginPath();ctx.arc(width*.79,height*.18,Math.max(10,width*.019),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    for(let i=0;i<34;i++){
      const x=((i*137.7+frame*.025)%width);const y=(i*53.9)%Math.max(10,horizon*.68);
      ctx.fillStyle=`rgba(214,231,255,${.22+((i%4)*.1)})`;ctx.fillRect(x,y,1.2,1.2);
    }
    for(let layer=0;layer<2;layer++){
      const base=horizon+(layer?5:0),speed=layer?.1:.04;
      ctx.fillStyle=layer?'#141c2b':'#202b3b';ctx.beginPath();ctx.moveTo(0,base);
      const segment=width/16;
      for(let i=0;i<=17;i++){const x=i*segment-(state.trackDistance*speed%segment);const h=(.12+((i*37)%11)/45)*height;ctx.lineTo(x,base-h);ctx.lineTo(x+segment*.8,base-h);ctx.lineTo(x+segment*.8,base);}
      ctx.lineTo(width,base+60);ctx.lineTo(0,base+60);ctx.closePath();ctx.fill();
      if(layer===0){ctx.fillStyle='#ff637135';for(let i=0;i<17;i++){const x=i*segment-(state.trackDistance*speed%segment);ctx.fillRect(x+segment*.25,base-.16*height,2,10);}}
    }
    // glowing horizon edge
    ctx.fillStyle='#ff6c7a';ctx.globalAlpha=.36;ctx.fillRect(0,horizon,width,1);ctx.globalAlpha=1;
  }
  function renderRoad(){
    const horizon=height*.38;
    const far=roadPoint(1),near=roadPoint(0);
    // shoulders / terrain
    ctx.fillStyle='#101a20';ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(width,horizon);ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
    ctx.fillStyle='#192b2b';ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(far.x-far.w*.5,horizon);ctx.lineTo(near.x-near.w*.5,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(width,horizon);ctx.lineTo(far.x+far.w*.5,horizon);ctx.lineTo(near.x+near.w*.5,height);ctx.lineTo(width,height);ctx.closePath();ctx.fill();
    // roadside scrolling lamps, stripes and verge marks
    for(let side of [-1,1]){
      for(let i=0;i<7;i++){
        const z=((i/7+((state.trackDistance/185)%1))%1);
        const p=roadPoint(z);const y=p.y;const x=p.x+side*(p.w*.5+mix(2,38,p.t));const s=mix(.35,1.25,p.t);
        ctx.fillStyle='#18262b';ctx.fillRect(x-4*s,y-24*s,8*s,24*s);
        ctx.fillStyle=i%2?'#36f4ee':'#ff5979';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=9*s;ctx.fillRect(x-4*s,y-25*s,8*s,3*s);ctx.shadowBlur=0;
      }
    }
    // road surface
    const road=ctx.createLinearGradient(0,horizon,0,height);road.addColorStop(0,'#30394a');road.addColorStop(.45,'#252d3b');road.addColorStop(1,'#171d27');
    ctx.fillStyle=road;ctx.beginPath();ctx.moveTo(far.x-far.w*.5,horizon);ctx.lineTo(far.x+far.w*.5,horizon);ctx.lineTo(near.x+near.w*.5,height);ctx.lineTo(near.x-near.w*.5,height);ctx.closePath();ctx.fill();
    // asphalt side edge strips
    for(const side of [-1,1]){
      ctx.beginPath();ctx.moveTo(far.x+side*far.w*.49,horizon);ctx.lineTo(far.x+side*far.w*.5,horizon);ctx.lineTo(near.x+side*near.w*.5,height);ctx.lineTo(near.x+side*near.w*.49,height);ctx.closePath();ctx.fillStyle=side===-1?'#43dfe2':'#f8496c';ctx.globalAlpha=.8;ctx.fill();ctx.globalAlpha=1;
    }
    // track dashes
    for(let i=0;i<20;i++){
      const z=((i/20+((state.trackDistance/250)%1))%1);const p=roadPoint(z);const dashH=1+Math.pow(p.t,1.6)*20;
      for(const lane of [-1,1]){const x=p.x+lane*p.w/6;ctx.fillStyle=`rgba(191,211,223,${.1+p.t*.42})`;ctx.fillRect(x-dashH*.07,p.y-dashH*.5,dashH*.14,dashH);}
    }
    // road reflections near the racing line
    const reflect=ctx.createLinearGradient(0,height*.48,0,height);reflect.addColorStop(0,'#3df2f300');reflect.addColorStop(.82,'#39e5ee0d');reflect.addColorStop(1,'#3ce8ee23');ctx.fillStyle=reflect;ctx.fillRect(0,height*.48,width,height*.52);
    // finish stripes at lap crossings represented in the distance
    const lapDist=state.playerProgress%state.lapLength;
    if(state.running&&lapDist<100){const z=1-lapDist/550;if(z>0&&z<1){const p=roadPoint(z);const s=Math.max(.02,p.t);ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.fillStyle='#dce8ef';for(let i=-6;i<6;i++)if(i%2===0)ctx.fillRect(i*10,-1,10,4);ctx.restore();}}
  }
  function roundedPath(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
  function drawCar(x,y,w,color,player=false,tilt=0){
    const h=w*(player?1.63:1.52);ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
    // shadow
    ctx.fillStyle='#02050b99';ctx.beginPath();ctx.ellipse(0,h*.1,w*.63,h*.18,0,0,Math.PI*2);ctx.fill();
    // tires
    ctx.fillStyle='#080a10';roundedPath(-w*.53,-h*.3,w*.16,h*.52,w*.04);ctx.fill();roundedPath(w*.37,-h*.3,w*.16,h*.52,w*.04);ctx.fill();
    // chassis silhouette
    ctx.beginPath();ctx.moveTo(-w*.44,h*.38);ctx.lineTo(-w*.5,-h*.12);ctx.lineTo(-w*.34,-h*.66);ctx.quadraticCurveTo(0,-h*.81,w*.34,-h*.66);ctx.lineTo(w*.5,-h*.12);ctx.lineTo(w*.44,h*.38);ctx.quadraticCurveTo(0,h*.48,-w*.44,h*.38);ctx.closePath();
    const body=ctx.createLinearGradient(-w*.5,0,w*.5,0);body.addColorStop(0,'#131923');body.addColorStop(.22,color);body.addColorStop(.5,player?'#d9faff':'#f1eaf0');body.addColorStop(.75,color);body.addColorStop(1,'#10151e');ctx.fillStyle=body;ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,w*.018);ctx.shadowColor=color;ctx.shadowBlur=player?14:7;ctx.stroke();ctx.shadowBlur=0;
    // hood and center stripe
    ctx.beginPath();ctx.moveTo(-w*.31,-h*.1);ctx.lineTo(-w*.23,-h*.49);ctx.quadraticCurveTo(0,-h*.62,w*.23,-h*.49);ctx.lineTo(w*.31,-h*.1);ctx.lineTo(w*.36,h*.29);ctx.quadraticCurveTo(0,h*.43,-w*.36,h*.29);ctx.closePath();ctx.fillStyle=player?'#263642':'#262a35';ctx.fill();
    ctx.fillStyle=player?'#b9fbff':'#a6b7c6';ctx.beginPath();ctx.moveTo(-w*.24,-h*.42);ctx.lineTo(-w*.17,-h*.58);ctx.quadraticCurveTo(0,-h*.69,w*.17,-h*.58);ctx.lineTo(w*.24,-h*.42);ctx.lineTo(w*.28,-h*.16);ctx.lineTo(-w*.28,-h*.16);ctx.closePath();ctx.fill();
    ctx.fillStyle='#172332';ctx.beginPath();ctx.moveTo(-w*.20,-h*.39);ctx.lineTo(-w*.14,-h*.55);ctx.quadraticCurveTo(0,-h*.63,w*.14,-h*.55);ctx.lineTo(w*.20,-h*.39);ctx.closePath();ctx.fill();
    ctx.strokeStyle=player?'#5ef9ff':color;ctx.lineWidth=Math.max(1,w*.025);ctx.beginPath();ctx.moveTo(-w*.28,-h*.12);ctx.lineTo(w*.28,-h*.12);ctx.stroke();
    // spoilers
    ctx.fillStyle='#0b1018';ctx.fillRect(-w*.38,-h*.68,w*.76,h*.05);ctx.fillRect(-w*.31,-h*.76,w*.07,h*.13);ctx.fillRect(w*.24,-h*.76,w*.07,h*.13);
    // light bar, exhaust glow
    ctx.shadowColor=player?'#55faff':'#ff435f';ctx.shadowBlur=player?16:9;ctx.fillStyle=player?'#a9ffff':'#ff425f';roundedPath(-w*.35,h*.23,w*.7,h*.07,w*.025);ctx.fill();ctx.shadowBlur=0;
    if(player){ctx.fillStyle='#6ffbff';ctx.globalAlpha=.55;ctx.beginPath();ctx.moveTo(-w*.2,h*.44);ctx.lineTo(0,h*.98);ctx.lineTo(w*.2,h*.44);ctx.closePath();ctx.fill();ctx.globalAlpha=1;}
    ctx.restore();
  }
  function renderObject(obj){
    const gap=obj.progress-state.playerProgress;const z=1-gap/720;if(z<=0||z>=1.03)return;const p=roadPoint(clamp(z,0,1));const x=p.x+obj.lane*p.w*.31;const s=.20+p.t*1.0;
    if(obj.type==='pickup'){
      const bob=Math.sin(frame*.09+obj.id)*3*s;ctx.save();ctx.translate(x,p.y-20*s+bob);ctx.scale(s,s);ctx.rotate(frame*.025);
      ctx.shadowColor=obj.color;ctx.shadowBlur=18;ctx.fillStyle='#12212c';ctx.strokeStyle=obj.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(15,-9);ctx.lineTo(15,9);ctx.lineTo(0,18);ctx.lineTo(-15,9);ctx.lineTo(-15,-9);ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;
      ctx.fillStyle=obj.color;ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✦',0,1);ctx.restore();
      ctx.fillStyle='#d2eef1';ctx.font=`700 ${Math.max(6,8*s*2)}px Rajdhani,sans-serif`;ctx.textAlign='center';ctx.fillText('POWER',x,p.y-48*s);
    }
  }
  function renderRivals(){
    rivals.forEach((r,i)=>{if(r.progress<0)return;const gap=r.progress-state.playerProgress;const z=1-gap/720;if(z<=.015||z>=1.04)return;const p=roadPoint(clamp(z,0,1));const x=p.x+r.lane*p.w*.31;const scale=.22+p.t*.80;
      if(r.stun>0){ctx.save();ctx.strokeStyle='#68f5ff';ctx.lineWidth=2;ctx.shadowColor='#68f5ff';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(x,p.y-30*scale,15*scale,0,Math.PI*2);ctx.stroke();ctx.restore();}
      drawCar(x,p.y,32*scale,r.color,false,Math.sin(frame*.06+i)*.035);
      if(scale>.37){ctx.fillStyle='#dbe5ef';ctx.font=`700 ${Math.max(7,8*scale*2)}px Rajdhani,sans-serif`;ctx.textAlign='center';ctx.fillText(r.name,x,p.y-45*scale);}
    });
  }
  function renderPickups(){state.pickups.forEach(renderObject);}
  function renderEffects(){
    state.projectiles.forEach(p=>{const q=roadPoint(1-p.dist/720);const x=q.x+p.lane*q.w*.31;ctx.save();ctx.shadowColor=p.color;ctx.shadowBlur=16;ctx.fillStyle=p.color;ctx.beginPath();ctx.ellipse(x,q.y-16*q.t,4+8*q.t,10+14*q.t,-.3,0,Math.PI*2);ctx.fill();ctx.restore();});
    state.particles.forEach(p=>{ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;ctx.shadowBlur=0;
  }
  function render(){
    if(!width||!height)return;frame++;
    ctx.clearRect(0,0,width,height);
    ctx.save();if(state.shake>0){ctx.translate(rand(-state.shake,state.shake),rand(-state.shake,state.shake));}
    renderBackground();renderRoad();renderPickups();renderRivals();renderEffects();
    // foreground road glow streaks
    for(let i=0;i<5;i++){const x=width*(.19+i*.15)+Math.sin(frame*.04+i)*5;const grad=ctx.createLinearGradient(x,height*.75,x+8,height);grad.addColorStop(0,'#53edff00');grad.addColorStop(1,'#53edff16');ctx.fillStyle=grad;ctx.fillRect(x,height*.75,2,height*.25);}
    const playerX=roadPoint(.10).x+state.lane*roadPoint(.10).w*.31;drawCar(playerX,height*.91,Math.min(width*.09,66),state.nitro>0?'#64f9ff':'#29edf4',true,-state.steer*.12);
    ctx.restore();
    requestAnimationFrame(render);
  }

  function playTone(freq=440,duration=.07,type='sine',volume=.035){if(!state.sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!playTone.ac)playTone.ac=new AC();const ac=playTone.ac;if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+duration);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+duration);}catch(e){}}
  function setCallout(text,sub='',duration=1400){ui.callout.innerHTML=`${text}${sub?`<small>${sub}</small>`:''}`;state.calloutTimer=duration;}
  function updatePosition(){const all=[{progress:state.playerProgress,player:true},...rivals];all.sort((a,b)=>b.progress-a.progress);const pos=all.findIndex(x=>x.player)+1;ui.pos.textContent=String(pos).padStart(2,'0');if(pos!==state.previousPosition){$('positionChange').textContent=pos<state.previousPosition?'POSITION UP':'POSITION LOST';$('positionChange').style.color=pos<state.previousPosition?'#28e7f2':'#ff7186';state.previousPosition=pos;setTimeout(()=>$('positionChange').textContent='FIELD OF 4',1300);}}
  function setWeaponUI(){const n=state.inventory.length;ui.weaponCount.textContent=`${n} / 3`;ui.weaponCard.classList.toggle('loaded',n>0);document.querySelectorAll('.weapon-slot').forEach((s,i)=>{s.classList.toggle('active',i<n);s.textContent=i<n?'✦':`0${i+1}`;});if(n){const w=WEP[state.inventory[0]];ui.weaponSymbol.textContent=w.icon;ui.weaponSymbol.style.color=w.color;ui.weaponName.textContent=w.name;ui.weaponDesc.textContent=w.desc;}else{ui.weaponSymbol.textContent='✦';ui.weaponSymbol.style.color='';ui.weaponName.textContent='NO WEAPON';ui.weaponDesc.textContent='AMBIL KAPSUL DI LINTASAN';}}
  function collectPickup(obj){if(state.inventory.length>=3)return;obj.collected=true;state.inventory.push(obj.kind);setWeaponUI();ui.toast.classList.add('show');state.toastTimer=1800;playTone(720,.13,'triangle',.045);state.particles.push(...makeParticles(width*.5,height*.72,WEP[obj.kind].color,14));}
  function makeParticles(x,y,color,n){return Array.from({length:n},()=>({x,y,vx:rand(-3,3),vy:rand(-4,1),life:1,size:rand(1.5,4),color}));}
  function useWeapon(){if(!state.running||!state.inventory.length)return;const type=state.inventory.shift();setWeaponUI();const weapon=WEP[type];playTone(type===0?180:type===1?330:620,.23,type===0?'sawtooth':'triangle',.05);
    if(type===2){state.nitro=2.5;setCallout('NITRO!','BOOST AKTIF',850);state.particles.push(...makeParticles(width*.5,height*.87,'#ffe274',23));return;}
    state.projectiles.push({dist:0,lane:Math.round(state.lane),type,color:weapon.color});setCallout(type===0?'EMP BLAST':'MISSILE AWAY',type===0?'DISRUPSI SEMUA RIVAL':'TARGET TERKUNCI',850);
  }
  function fireHit(p){let targets=rivals.filter(r=>r.progress>state.playerProgress-20 && Math.abs(r.lane-p.lane)<1.3 && r.progress-state.playerProgress<460).sort((a,b)=>a.progress-b.progress);if(p.type===0)targets=rivals.filter(r=>r.progress>state.playerProgress-30&&r.progress-state.playerProgress<550);const target=targets[0];if(target){target.stun=target.stun>0?target.stun:3.8;target.speed=Math.max(145,target.speed-45);target.flash=.7;state.kos++;$('rivalList').querySelector(`[data-rival="${rivals.indexOf(target)}"]`).classList.add('taken');setCallout('TAKEDOWN!','RIVAL DISABLED',900);state.particles.push(...makeParticles(width*.5,height*.48,target.color,24));playTone(95,.24,'sawtooth',.05);}else{setCallout('MISSED!','TARGET DI LUAR JANGKAUAN',700);}}

  function reset(){state.running=false;state.ended=false;state.started=false;state.playerProgress=0;state.speed=0;state.steer=0;state.lane=0;state.time=0;state.inventory=[];state.pickups=[];state.particles=[];state.projectiles=[];state.nextPickup=250;state.kos=0;state.nitro=0;state.hitTimer=0;state.previousPosition=4;state.trackDistance=0;rivals.forEach((r,i)=>Object.assign(r,{progress:[22,-18,-63][i],lane:[-1,0,1][i],speed:[278,266,255][i],stun:0,flash:0}));document.querySelectorAll('.rival-row').forEach(x=>x.classList.remove('taken'));setWeaponUI();ui.result.classList.add('hidden');ui.start.classList.remove('hidden');ui.clock.textContent='00:00.00';ui.callout.textContent='';updateHud();}
  function startRace(){if(state.running)return;state.startScreen=ui.start;ui.start.classList.add('hidden');ui.result.classList.add('hidden');state.started=true;state.running=true;state.ended=false;state.countdown=3;state.last=performance.now();setCallout('3','GET READY',700);playTone(400,.08);}
  function finish(){state.running=false;state.ended=true;const pos=Number(ui.pos.textContent);ui.resultKicker.textContent=pos===1?'RACE WINNER':'RACE COMPLETE';ui.resultTitle.innerHTML=pos===1?'PODIUM<br><em>FINISH.</em>':'RACE<br><em>OVER.</em>';ui.resultMessage.textContent=pos===1?'Sirkuit malam ini milikmu. Legenda baru dimulai.':'Garis finish sudah lewat. Saatnya balas dendam.';ui.resultPosition.innerHTML=`${String(pos).padStart(2,'0')}<span> / 04</span>`;ui.resultTime.textContent=formatTime(state.time);ui.resultKOs.textContent=String(state.kos).padStart(2,'0');ui.result.classList.remove('hidden');playTone(pos===1?780:240,.35,'triangle',.05);}
  function formatTime(t){const m=Math.floor(t/60),s=Math.floor(t%60),cs=Math.floor((t%1)*100);return`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;}
  function updateHud(){const lap=Math.min(3,Math.floor(state.playerProgress/state.lapLength)+1);const lapDist=state.playerProgress%state.lapLength;const pct=lapDist/state.lapLength;ui.lap.textContent=String(lap).padStart(2,'0');ui.lapPercent.textContent=`${Math.floor(pct*100)}%`;ui.lapRing.style.strokeDashoffset=String(107-107*pct);ui.progress.style.width=`${state.playerProgress/(state.lapLength*3)*100}%`;ui.distance.textContent=`${(state.playerProgress/1000).toFixed(1)} KM`;ui.speed.textContent=String(Math.round(state.speed)).padStart(3,'0');ui.speedBar.style.width=`${state.speed/320*100}%`;ui.gear.textContent=state.speed<5?'N':String(Math.min(6,Math.max(1,Math.ceil(state.speed/55))));updatePosition();}
  function update(dt){if(!state.running)return;dt=Math.min(dt,.05);if(state.countdown>0){state.countdown-=dt;if(state.countdown<=0){setCallout('GO!','GOOD LUCK, RACER',900);playTone(790,.17,'triangle',.05);}return;}
    state.time+=dt;state.trackDistance+=state.speed*dt*.25;
    const left=keys.has('ArrowLeft')||keys.has('a')||keys.has('A')||keys.has('touchLeft');const right=keys.has('ArrowRight')||keys.has('d')||keys.has('D')||keys.has('touchRight');const accel=keys.has('ArrowUp')||keys.has('w')||keys.has('W');const brake=keys.has('ArrowDown')||keys.has('s')||keys.has('S');
    const targetSteer=(right?1:0)-(left?1:0);state.steer=mix(state.steer,targetSteer,Math.min(1,dt*7));state.lane=clamp(state.lane+state.steer*dt*(.95+state.speed/260),-1.24,1.24);
    const targetSpeed=accel?320:brake?115:267;state.speed=mix(state.speed,targetSpeed,Math.min(1,dt*(accel?1.1:brake?2.2:.34)));if(state.nitro>0){state.nitro-=dt;state.speed=clamp(state.speed+dt*45,0,360);}
    state.playerProgress+=state.speed/3.6*dt*2.15;
    rivals.forEach((r,i)=>{if(r.stun>0){r.stun=Math.max(0,r.stun-dt);r.speed=mix(r.speed,[278,266,255][i],dt*.38);}else{const wobble=Math.sin(state.time*.7+i*2)*5;r.speed=mix(r.speed,[274,268,260][i]+wobble,dt*.15);r.progress+=r.speed/3.6*dt*2.08;}r.flash=Math.max(0,r.flash-dt);if(Math.random()<dt*.13)r.lane=clamp(r.lane+(Math.random()<.5?-1:1),-1,1);});
    if(state.playerProgress>=state.lapLength*state.totalLaps){state.playerProgress=state.lapLength*state.totalLaps;updateHud();finish();return;}
    if(state.playerProgress>state.nextPickup){const lane=[-1,0,1][Math.floor(Math.random()*3)];state.pickups.push({id:frame,progress:state.playerProgress+rand(210,340),lane,type:'pickup',kind:Math.floor(Math.random()*3),color:['#55f1ff','#ff5371','#ffce53'][Math.floor(Math.random()*3)]});state.nextPickup=state.playerProgress+rand(420,540);}
    state.pickups.forEach(o=>{if(!o.collected&&Math.abs(o.progress-state.playerProgress)<15&&Math.abs(state.lane-o.lane)<.48)collectPickup(o);});state.pickups=state.pickups.filter(o=>!o.collected&&o.progress>state.playerProgress-50);
    state.projectiles.forEach(p=>{p.dist+=dt*600;if(p.dist>650){fireHit(p);p.done=true;}});state.projectiles=state.projectiles.filter(p=>!p.done);
    // lane contact with a rival has a readable speed penalty
    rivals.forEach(r=>{if(r.stun<=0&&Math.abs(r.progress-state.playerProgress)<12&&Math.abs(r.lane-state.lane)<.42){state.speed=Math.max(80,state.speed-35);r.progress+=16;state.hitTimer=.22;state.shake=4;playTone(115,.08,'square',.03);}});
    state.hitTimer=Math.max(0,state.hitTimer-dt);if(state.hitTimer>0)ui.damage.classList.add('hit');else ui.damage.classList.remove('hit');state.shake=Math.max(0,state.shake-dt*20);
    state.toastTimer-=dt*1000;if(state.toastTimer<=0)ui.toast.classList.remove('show');state.calloutTimer-=dt*1000;if(state.calloutTimer<=0)ui.callout.textContent='';
    state.particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.08;p.life-=dt*1.3;});state.particles=state.particles.filter(p=>p.life>0);
    updateHud();ui.clock.textContent=formatTime(state.time);
  }
  let lastFrame=performance.now();function loop(now){update((now-lastFrame)/1000);lastFrame=now;requestAnimationFrame(loop);}
  requestAnimationFrame(render);requestAnimationFrame(loop);
  ui.startBtn.addEventListener('click',startRace);ui.restart.addEventListener('click',reset);
  document.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();keys.add(e.key);if(e.key===' '&&!e.repeat)useWeapon();if((e.key==='Enter')&&!state.started)startRace();});
  document.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>keys.clear());
  [['touchLeft','touchLeft'],['touchRight','touchRight']].forEach(([id,key])=>{const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(key);try{if(el.isConnected&&e.isTrusted)el.setPointerCapture(e.pointerId);}catch(e){}});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,()=>keys.delete(key)));});$('touchFire').addEventListener('pointerdown',e=>{e.preventDefault();useWeapon();});
  $('soundBtn').addEventListener('click',()=>{state.sound=!state.sound;$('soundLabel').textContent=state.sound?'AUDIO ON':'AUDIO OFF';$('soundBtn').querySelector('.sound-icon').textContent=state.sound?'♫':'♪';if(state.sound)playTone(550,.1);});
  reset();resize();
})();

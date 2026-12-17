import * as T from 'three';
import { THEMES } from './themes.mjs';
import { animateActor, makeActor, mesh, oval } from './models.mjs';

const angle = .36;
const up = new T.Vector3(0, Math.cos(angle), -Math.sin(angle));
const axis = new T.Vector3(0, Math.sin(angle), Math.cos(angle));
const shadowMaterials = new Map();
const step = .91;
const locomotion = { bird:'fly', frog:'hop', crab:'scuttle' };
const departureDuration = { bird:790, frog:1080, crab:950 };

function shadow(color) {
  if (shadowMaterials.has(color)) return shadowMaterials.get(color);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const shade = ctx.createRadialGradient(32,32,5,32,32,32);
  shade.addColorStop(0,color);
  shade.addColorStop(1,'transparent');
  ctx.fillStyle = shade;
  ctx.fillRect(0,0,64,64);
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false
  });
  shadowMaterials.set(color,material);
  return material;
}

const shadowShape = new T.PlaneGeometry(1,1);
function addShadow(group, w, h, y, color) {
  const ground = new T.Mesh(shadowShape, shadow(color));
  ground.rotation.x = -Math.PI/2;
  ground.position.set(0,y,0);
  ground.scale.set(w,h,1);
  group.add(ground);
  return ground;
}

function twig(length, r1, r2) {
  return new T.CylinderGeometry(r1,r2,length,12);
}
const branchMain = twig(3.75,.132,.235);
const branchTip = twig(.61,.043,.117);
const barkKnot = new T.TorusGeometry(.124,.018,6,20);
const lilyShape = new T.Shape();
lilyShape.moveTo(.25,-.15);
for(let i=0; i<=52; i++) {
  const theta = .40 + i * (2*Math.PI-.70)/52;
  lilyShape.lineTo(Math.cos(theta)*2.04,Math.sin(theta)*.66);
}
lilyShape.closePath();
const lily = new T.ExtrudeGeometry(lilyShape,{ depth:.045, bevelEnabled:true, bevelSize:.035, bevelThickness:.034, bevelSegments:2, steps:1 });
lily.rotateX(-Math.PI/2);
const stone = new T.IcosahedronGeometry(1,1);
const veins = new T.CylinderGeometry(.012,.009,1,5);

function platform(theme, index) {
  const result = new T.Group();
  addShadow(result,4.75,2.3,-.245,'#132e2385');
  if (theme === 'bird') {
    const log = mesh(result, branchMain, '#8d5637',0,-.19,0);
    log.rotation.z = -Math.PI/2;
    const cut = oval(result,'#c99057',1.884,-.19,0,.025,.128,.128);
    cut.rotation.y = .01;
    const twig = mesh(result,branchTip,'#805333',-1.33,-.135,-.12);
    twig.rotation.z = .88;
    twig.rotation.x = -.46;
    const knot = mesh(result,barkKnot,'#bb7b4e',-.98,-.15,.188);
    knot.scale.set(1.31,.56,.56);
    const leaves = index % 2 ? 1 : -1;
    oval(result,'#688b3e',leaves*1.65,-.04,-.20,.28,.075,.14,leaves*.41);
    oval(result,'#8da64b',leaves*1.94,.07,-.29,.27,.064,.134,leaves*.65);
  } else if (theme === 'frog') {
    mesh(result,lily,index%2 ? '#609b44' : '#70a945',0,-.17,.02);
    for (const x of [-1.54,-.99,-.50,.49,1.0,1.54]) {
      const line = mesh(result,veins,'#91bc57',x*.53,-.080,x>0 ? -.175 : .145);
      const direction = new T.Vector3(x,-.015,x>0 ? -.40 : .36);
      line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize());
      line.scale.y = direction.length();
    }
    if (index === 1 || index === 4) {
      for (let i=0;i<5;i++) {
        const theta = i * Math.PI*2/5;
        oval(result,'#f6b7ae',-1.74+.1*Math.cos(theta),.014,-.31+.1*Math.sin(theta),.12,.058,.091,Math.cos(theta)*.37);
      }
      oval(result,'#fbd784',-1.74,.055,-.31,.069,.043,.067);
    }
  } else {
    const rock = mesh(result,stone,index%2 ? '#97a18b' : '#a6a88d',0,-.19,0);
    rock.scale.set(2.18,.29,.73);
    rock.rotation.z = index%2 ? .012 : -.022;
    const pebble = mesh(result,stone,'#869987',1.68,-.081,-.22);
    pebble.scale.set(.40,.15,.29);
    oval(result,'#eee0b0',-1.53,-.075,.31,.15,.053,.11,-.19);
  }
  return result;
}

export function buttonsLayout(targets, bounds, count) {
  const { width, height } = bounds;
  const columns = count >= 7 && width/height > 1.1 ? 3 : 2;
  const rows = Math.ceil(count/columns);
  const top = rows > 3 ? .26 : .30;
  const bottom = .86;
  const verticalGap = (bottom-top)/Math.max(1,rows-1);
  const units = Math.min(width/(columns*5.05),height*verticalGap/1.82,82);
  const anchors = [];
  for (let i=0; i<count; i++) {
    const row = Math.floor(i/columns);
    const inRow = Math.min(columns,count-row*columns);
    const x = .5 + (i%columns-(inRow-1)/2)*(.95/columns);
    const y = top+row*verticalGap;
    anchors.push([x,y]);
    const button = targets.children[i];
    if (!button) continue;
    button.style.left = x*100 + '%';
    button.style.top = (y*height-units*.35) + 'px';
    button.style.width = Math.min(width/columns*.94,units*4.22) + 'px';
    button.style.height = Math.max(44,units*1.57) + 'px';
  }
  return { units, anchors };
}

export function createScene(container, targets, reduced) {
  const renderer = new T.WebGLRenderer({
    alpha: true, antialias: true, powerPreference: 'low-power'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.65));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  container.append(renderer.domElement);

  const world = new T.Scene();
  const camera = new T.OrthographicCamera(-5,5,4,-4,.1,100);
  camera.position.copy(axis).multiplyScalar(22);
  camera.lookAt(0,0,0);
  world.add(new T.HemisphereLight('#fff5d3','#749b8d', 2.0));
  const sun = new T.DirectionalLight('#ffe5b5',2.35);
  sun.position.set(-3,7,8);
  world.add(sun);
  const fill = new T.DirectionalLight('#c5ebff', .62);
  fill.position.set(5,2,-5);
  world.add(fill);

  const props = new T.Group();
  const animals = new T.Group();
  const party = new T.Group();
  world.add(props,animals,party);
  let theme = 'bird';
  let rows = [];
  let capacity = 3;
  let anchors = [];
  let move = null;
  let departure = null;
  let dancers = [];
  let visible = true;
  let refresh = true;

  function perchLocation(index) {
    const [x,y] = anchors[index];
    return up.clone().multiplyScalar((.5-y)*(camera.top-camera.bottom))
      .add(new T.Vector3((x-.5)*(camera.right-camera.left),0,0));
  }

  function place(index, slot) {
    const location = perchLocation(index);
    location.x += (slot-(capacity-1)/2)*step;
    return location;
  }

  function resize() {
    const bounds = container.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const layout = buttonsLayout(targets,bounds,rows.length);
    anchors = layout.anchors;
    camera.left = -bounds.width / layout.units / 2;
    camera.right = -camera.left;
    camera.top = bounds.height / layout.units / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(bounds.width,bounds.height,false);
    props.children.forEach((prop,index) => prop.position.copy(perchLocation(index)));
    refresh = true;
  }

  function makeEntry(color, index, slot) {
    const model = makeActor(theme,THEMES[theme].kinds[color],color);
    model.actor.rotation.y = theme === 'crab' ? -.10 : .14;
    const ground = addShadow(model.actor,1.12,.84,.004,'#27361882');
    animals.add(model.actor);
    return { model, ground, phase: index+slot*1.16 };
  }

  function clear() {
    if (move) {
      move.resolve();
      move = null;
    }
    if (departure) {
      departure.resolve();
      departure = null;
    }
    for (const node of animals.children) {
      node.traverse(child => child.isSkinnedMesh && child.skeleton.dispose());
    }
    party.traverse(child => child.isSkinnedMesh && child.skeleton.dispose());
    party.clear();
    dancers = [];
    props.visible = true;
    animals.visible = true;
    props.clear();
    animals.clear();
  }

  function setBoard(name, stacks, cap) {
    clear();
    theme = name;
    capacity = cap;
    rows = stacks.map((stack,index) => {
      props.add(platform(theme,index));
      return stack.map((color,slot) => makeEntry(color,index,slot));
    });
    resize();
  }

  function change(from,to,count) {
    const start = rows[from].length-count;
    const end = rows[to].length;
    const moved = rows[from].splice(start);
    rows[to].push(...moved);
    if (reduced.matches) { refresh = true; return Promise.resolve(); }

    const duration = theme === 'frog' ? 520 : theme === 'crab' ? 460 : 620;
    const legs = moved.map((entry,i) => ({entry, source:start+i, target:end+i}));
    for (const {entry} of legs) {
      const clips = entry.model.clips;
      clips?.get('idle')?.stop();
      const action = clips?.get(locomotion[theme]) ?? clips?.get('move');
      if (action) {
        action.reset().setLoop(T.LoopOnce,1).setDuration(duration/1000).play();
        action.clampWhenFinished = true;
      }
    }
    return new Promise(resolve => {
      move = { from,to,legs,resolve,startTime:performance.now(),duration };
    });
  }

  function removeDeparted(entries) {
    for (const {model} of entries) {
      animals.remove(model.actor);
      model.actor.traverse(child => child.isSkinnedMesh && child.skeleton.dispose());
    }
  }

  function release(index) {
    const entries = rows[index].splice(0);
    if (reduced.matches) {
      removeDeparted(entries);
      refresh = true;
      return Promise.resolve();
    }
    for (const {model,ground} of entries) {
      ground.visible = theme !== 'bird';
      model.clips?.get('idle')?.stop();
      const action = model.clips?.get(locomotion[theme]) ?? model.clips?.get('move');
      const cycle = theme === 'frog' ? departureDuration.frog/3000 : .50;
      action?.reset().setLoop(T.LoopRepeat,Infinity).setDuration(cycle).play();
    }
    return new Promise(resolve => {
      departure = { index,entries,resolve,startTime:performance.now() };
    });
  }

  function showDeparture(now,time,dt) {
    const leaving = departure;
    const side = anchors[leaving.index][0] > .5 ? 1 : -1;
    const duration = departureDuration[theme];
    let finished = true;
    leaving.entries.forEach((entry,slot) => {
      const p = Math.min(1,Math.max(0,(now-leaving.startTime-slot*73)/duration));
      if (p < 1) finished = false;
      const at = place(leaving.index,slot);
      const { actor } = entry.model;
      let action = p;
      if (theme === 'bird') {
        at.x += side*(camera.right*1.11+.4)*p*p;
        at.addScaledVector(up,(camera.top*2.1+1.25)*p);
        actor.rotation.y = .16+side*p;
        actor.rotation.z = -side*.25*p;
        action = .2+p*.36;
      } else {
        const exit = camera.right-side*at.x+1.15;
        at.x += side*exit*p;
        if (theme === 'frog') {
          action = (p*3)%1;
          const lift = Math.sin(action*Math.PI);
          at.y += .76*lift;
          at.addScaledVector(up,-.55*p);
          actor.rotation.y = .14+side*.91*Math.min(1,p*9);
          actor.rotation.z = -side*.15*lift;
          entry.ground.visible = lift < .24;
        } else {
          at.y += .044*Math.abs(Math.sin(p*Math.PI*13));
          at.addScaledVector(up,-.35*Math.min(1,p*5));
          action = p > 0 ? .5 : 0;
        }
      }
      actor.position.copy(at);
      animateActor(entry,theme,time,entry.phase,action,dt);
    });
    if (!finished) return;
    removeDeparted(leaving.entries);
    departure = null;
    leaving.resolve();
  }

  function celebrate(cast) {
    props.visible = false;
    animals.visible = false;
    party.add(platform(theme,0));
    dancers = cast.slice(0,Math.min(cast.length,4)).map((color,i) => {
      const model = makeActor(theme,THEMES[theme].kinds[color],color);
      party.add(model.actor);
      const shadow = addShadow(party,.96,.72,.005,'#273c2c65');
      return {model,shadow,phase:i*.78};
    });
    refresh = true;
  }

  function dance(time,dt) {
    const unit = Math.min(1.65,camera.right*.33);
    party.scale.setScalar(unit);
    party.position.copy(up).multiplyScalar(-camera.top*.13);
    dancers.forEach((entry,i) => {
      const phase = reduced.matches ? 0 : time*3.25 + entry.phase;
      const lift = Math.max(0,Math.sin(phase));
      const x = (i-(dancers.length-1)/2)*.95;
      entry.model.actor.position.set(x + .13*Math.sin(phase),lift*.36,0);
      entry.model.actor.rotation.set(0,.19 + .39*Math.sin(phase*.72),.21*Math.sin(phase));
      entry.shadow.position.x = x;
      entry.shadow.scale.set(.96-.18*lift,.72-.13*lift,1);
      if (!reduced.matches) animateActor(entry,theme,time,entry.phase,.17+lift*.54,dt);
    });
  }

  let previous = 0;
  function render(now) {
    requestAnimationFrame(render);
    const dt = Math.min(.04,(now-previous)/1000);
    previous = now;
    if (!visible || document.hidden || (reduced.matches && !refresh && !move && !departure)) return;
    refresh = false;
    const time = now/1000;

    rows.forEach((row,index) => row.forEach((entry,slot) => {
      const { model } = entry;
      model.actor.position.copy(place(index,slot));
      if (!reduced.matches) animateActor(entry,theme,time,entry.phase,null,dt);
    }));

    if (move) {
      const active = move;
      let finished = true;
      active.legs.forEach(({entry,source,target},i) => {
        const p = Math.min(1,Math.max(0,(now-active.startTime-i*38)/active.duration));
        if (p < 1) finished = false;
        const from = place(active.from,source);
        const to = place(active.to,target);
        const s = p*p*(3-2*p);
        const lift = Math.sin(p*Math.PI);
        const height = theme === 'bird' ? 1.13 : theme === 'frog' ? .90 : .10*Math.abs(Math.sin(p*10*Math.PI));
        entry.model.actor.position.copy(from.lerp(to,s)).add(new T.Vector3(0,lift*height,lift*.12));
        entry.ground.visible = theme === 'crab' || lift < .31;
        entry.model.actor.rotation.z = (to.x >= from.x ? -1 : 1) * lift * (theme === 'frog' ? .14 : .22);
        animateActor(entry,theme,time,entry.phase,p,0);
        if (p === 1) {
          entry.ground.visible = true;
          entry.model.actor.rotation.z = 0;
        }
      });
      if (finished) {
        for (const {entry} of active.legs) {
          const clips = entry.model.clips;
          clips?.forEach((clip,name) => { if(name !== 'idle') clip.stop(); });
          clips?.get('idle')?.reset().play();
        }
        move = null;
        active.resolve();
      }
    }
    if (departure) showDeparture(now,time,dt);
    if (dancers.length) dance(time,dt);
    renderer.render(world,camera);
  }

  renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); visible = false; });
  renderer.domElement.addEventListener('webglcontextrestored', () => { visible = true; refresh = true; });
  new ResizeObserver(resize).observe(container);
  reduced.addEventListener('change', () => { refresh = true; });
  requestAnimationFrame(render);
  return { setBoard, change, release, celebrate, resize };
}

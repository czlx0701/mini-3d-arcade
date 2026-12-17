import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const sphere = new T.SphereGeometry(1, 16, 12);
const materials = new Map();

export function paint(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .72 }));
  return materials.get(color);
}

export function mesh(parent, geometry, color, x, y, z) {
  const object = new T.Mesh(geometry, paint(color));
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function oval(parent, color, x, y, z, sx, sy, sz, roll = 0) {
  const part = mesh(parent, sphere, color, x, y, z);
  part.scale.set(sx, sy, sz);
  part.rotation.z = roll;
  return part;
}

function joint(parent, name, x, y, z) {
  const bone = new T.Bone();
  bone.name = name;
  bone.position.set(x, y, z);
  parent.add(bone);
  return bone;
}

function eyes(parent, x, y, z, size) {
  for (const side of [-1, 1]) {
    oval(parent, '#253126', side*x, y, z, size, size*1.05, size*.46);
    oval(parent, '#fffae9', side*x-size*.22, y+size*.28, z+size*.38, size*.28, size*.28, size*.17);
  }
}

const beak = new T.ConeGeometry(1, 1, 4);
const smile = new T.TubeGeometry(new T.QuadraticBezierCurve3(
  new T.Vector3(-.145,.51,.425), new T.Vector3(0,.425,.485), new T.Vector3(.145,.51,.425)
), 12, .013, 5, false);

function bird(root, kind, index) {
  oval(root, kind.color, 0,.44,0, .40,.43,.35);
  oval(root, kind.pale, 0,.32,.252, .263,.265,.127);
  const head = joint(root, 'Head', 0,.65,0);
  oval(head, kind.color, 0,.04,.028, .333,.33,.315);
  if (index === 4) {
    for (const side of [-1,1]) {
      oval(head,kind.pale,side*.123,.066,.268,.162,.181,.107);
      oval(head,kind.color,side*.208,.276,.009,.076,.155,.074,-side*.40);
    }
  }
  if (index === 6) {
    for (const side of [-1,1]) oval(head,'#efb367',side*.151,.079,.252,.130,.145,.101);
  }
  eyes(head,.141,.088,index === 4 || index === 6 ? .356 : .303,index === 4 ? .088 : .061);
  const bill = mesh(head, beak, index === 4 || index === 5 ? kind.shade : '#ed9c3d', 0,.008,.361);
  bill.scale.set(.096,.165,.070);
  bill.rotation.x = Math.PI/2;
  if (index === 6) {
    bill.visible = false;
    const orange = oval(head,'#ff9f39',0,.011,.44,.115,.150,.247,-.18);
    orange.rotation.x = -.33;
    oval(head,kind.shade,0,-.036,.624,.068,.073,.091,-.10);
  }

  const wings = [-1, 1].map(side => {
    const wing = joint(root, side < 0 ? 'Wing.L' : 'Wing.R', side*.28,.53,.012);
    oval(wing, kind.shade, side*.09,-.065,0, .133,.244,.161, side*.31);
    oval(wing, index === 3 ? '#a4d56c' : kind.color, side*.105,-.032,.045, .109,.197,.124, side*.30);
    if (index === 4) {
      for (const y of [-.13,-.052,.024]) oval(wing,kind.shade,side*.125,y,.150,.030,.046,.017,side*.32);
    }
    return wing;
  });
  const crown = [[-1,0,1],[0],[-1,1],[-1,1],[],[],[]][index];
  for (const p of crown) oval(head, kind.color, p*.084,.35,-.010, .050,p ? .123 : .157,.061,-p*.53);
  for (const side of [-1, 1]) {
    oval(root, '#e9a042', side*.14,.049,.087, .100,.05,.13);
    if (index === 2) oval(head, '#f46793', side*.229,.018,.242, .069,.040,.037);
  }
  if (index === 1 || index === 5) {
    for (const side of [-1,1]) {
      const tail = oval(root,kind.shade,side*.113,.267,-.38,.075,.071,.328,side*.15);
      tail.rotation.y = side*-.30;
    }
  } else {
    oval(root, kind.shade, 0,.24,-.32,.16,.10,.24);
  }
  if (index === 4) {
    for (const side of [-1,1]) oval(root,kind.shade,side*.145,.361,.356,.026,.045,.034,side*.41);
  }
  return { head, limbs: wings };
}

function frog(root, kind, index) {
  oval(root, kind.color, 0,.29,-.02,.402,.316,.339);
  oval(root, kind.pale, 0,.215,.225,.284,.206,.143);
  const head = joint(root, 'Head', 0,0,0);
  oval(head,kind.color,0,.50,.107,index === 6 ? .463 : .407,.258,index === 5 ? .385 : .326);
  for (const side of [-1, 1]) oval(head, kind.color, side*.228,.677,.119,.174,.163,.157);
  if (index === 5) {
    for (const side of [-1,1]) oval(head,'#ff6844',side*.230,.690,.248,.119,.115,.074);
    for (const side of [-1,1]) oval(head,'#28272a',side*.230,.694,.315,.038,.089,.023);
  } else {
    eyes(head,.233,.692,.256,.101);
  }
  mesh(head, smile, '#42382d', 0,0,0);

  const legs = [-1,1].map(side => {
    const leg = joint(root, side < 0 ? 'Thigh.L' : 'Thigh.R', side*.325,.18,-.03);
    oval(leg, kind.color, side*.036,.024,-.014,.156,.203,.242,-side*.56);
    const toeColor = index === 1 || index === 4 ? kind.shade : index === 5 ? '#ffd765' : kind.color;
    for (const toe of [-1,0,1]) oval(leg,toeColor,
      side*.055+toe*(index === 5 ? .075 : .048),-.134,.18+(.024*(1-Math.abs(toe))),
      index === 5 ? .081 : .062,.049,.107);
    oval(root, kind.color, side*.175,.133,.28,.076,.148,.101,side*.13);
    return leg;
  });

  if (index === 0) {
    for (const [x,y,z] of [[-.15,.64,.345],[.15,.64,.345],[0,.70,.29]]) {
      oval(head, kind.shade, x,y,z,.046,.023,.015);
    }
  } else if (index === 1) {
    for (const [x,y,z] of [[-.25,.48,.344],[.25,.48,.344],[0,.62,.397],[.08,.59,.404],[-.09,.59,.404]]) {
      oval(head, kind.shade, x,y,z,.035,.028,.015);
    }
  } else if (index === 2) {
    for (const leg of legs) oval(leg, '#575ac3', 0,-.069,.10,.115,.090,.155);
  } else if (index === 3) {
    for (const side of [-1,1]) oval(head, kind.shade, side*.287,.505,.326,.086,.032,.028,-side*.23);
  } else if (index === 4) {
    oval(head,kind.pale,0,.663,.325,.039,.096,.023);
    oval(head,kind.color,0,.527,.408,.126,.081,.041);
  } else if (index === 6) {
    for (const side of [-1,1]) {
      oval(head,'#e8ac68',side*.226,.826,.123,.060,.127,.056,-side*.37);
      oval(head,kind.shade,side*.287,.568,.289,.104,.052,.042,side*.26);
    }
  }
  return { head, limbs: legs };
}

function crab(root, kind, index) {
  oval(root,kind.color,0,.284,.012,index === 4 ? .482 : .433,.235,.317);
  if (index === 4) {
    for (const x of [-.30,-.15,0,.15,.30]) oval(root,kind.shade,x,.43,.04,.095,.092,.22,-x);
  } else if (index === 5) {
    for (const side of [-1,1]) oval(root,kind.pale,side*.234,.362,.233,.065,.126,.107,-side*.32);
  } else if (index === 6) {
    for (const x of [-.32,-.18,0,.18,.32]) oval(root,kind.pale,x,.303,.285,.109,.050,.090,-x*.3);
  }
  oval(root, kind.pale, 0,.198,.250,.282,.103,.116);
  const head = joint(root, 'Eyes', 0,0,0);
  for (const side of [-1,1]) {
    oval(head,kind.shade,side*.157,.486,.133,.045,index === 5 ? .175 : .153,.05,-side*.12);
    oval(head, index === 6 ? '#e8b66a' : kind.color, side*.174,.587,.145,.100,.094,.097);
  }
  eyes(head,.174,.60,.222,.068);
  for (const [x,y] of [[-.17,.38],[0,.406],[.17,.38]]) {
    const pattern = oval(root, index === 1 ? kind.pale : kind.shade, x,y,.279,.055,.022,.023);
    pattern.rotation.z = x;
  }

  const limbs = [];
  for (const side of [-1,1]) {
    for (let i = 0; i < 3; i++) {
      const leg = joint(root, 'Leg' + (i+1) + (side < 0 ? '.L' : '.R'), side*.305,.205,.17-i*.17);
      oval(leg, kind.shade, side*(.101+i*.02),-.061,-.018,.163,.060,.072,-side*.40);
      oval(leg, index === 5 ? kind.pale : kind.color, side*(.195+i*.02),-.109,.006,.068,.053,.086,-side*.70);
      limbs.push(leg);
    }
    const claw = joint(root, side < 0 ? 'Claw.L' : 'Claw.R', side*.322,.29,.20);
    oval(claw, kind.shade, side*.125,.074,.012,.17,.058,.072,side*.53);
    const clawPaint = index === 4 || index === 5 ? kind.pale : kind.color;
    oval(claw,clawPaint,side*.204,.161,.041,.139,.129,.094,side*.42);
    oval(claw,index === 2 ? kind.pale : clawPaint,side*.259,.240,.047,.064,index === 1 ? .155 : .109,.070,-side*.32);
    oval(claw,clawPaint,side*.141,.236,.072,.059,.101,.069,side*.39);
    if (index === 3) claw.scale.setScalar(side < 0 ? 1.23 : .76);
    if (index === 6) claw.rotation.z = side*-.29;
    limbs.push(claw);
  }
  return { head, limbs };
}

const makers = { bird, frog, crab };
const candidates = new Map();

export async function loadAsset(theme, variant, path) {
  const url = new URL(path, window.location.href);
  const asset = await new GLTFLoader().loadAsync(url.href);
  candidates.set(theme + ':' + variant, asset);
}

function copyModel(source) {
  const clone = source.clone(true);
  const copies = new Map();
  function mapNodes(original, copy) {
    copies.set(original, copy);
    original.children.forEach((child, i) => mapNodes(child, copy.children[i]));
  }
  mapNodes(source, clone);
  for (const [original, copy] of copies) {
    if (!original.isSkinnedMesh) continue;
    const skin = new T.Skeleton(original.skeleton.bones.map(b => copies.get(b)), original.skeleton.boneInverses);
    copy.bind(skin, original.bindMatrix);
  }
  return clone;
}

export function makeActor(theme, kind, index) {
  const actor = new T.Group();
  const body = new T.Group();
  actor.add(body);
  const asset = candidates.get(theme + ':' + index);
  if (!asset) return { actor, body, ...makers[theme](body,kind,index) };

  const model = copyModel(asset.scene);
  body.add(model);
  body.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(model);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const scale = Math.min((theme === 'bird' ? 1.18 : .91)/size.y, (theme === 'crab' ? 1.26 : 1.07)/size.x);
  model.scale.multiplyScalar(scale);
  model.position.sub(center.multiplyScalar(scale));
  model.position.y = -bounds.min.y * scale;

  const mixer = new T.AnimationMixer(model);
  const clips = new Map(asset.animations.map(clip => [clip.name.toLowerCase(), mixer.clipAction(clip)]));
  const idle = clips.get('idle');
  idle?.play();
  return { actor, body, mixer, clips, limbs: [] };
}

export function animateActor(entry, theme, time, phase, moving, delta) {
  entry.model.mixer?.update(delta);
  const { body, limbs, head } = entry.model;
  const t = time*2.7 + phase;
  const p = moving ?? 0;
  const activity = p ? Math.sin(p*Math.PI) : 0;
  const squash = theme === 'frog' && p ? Math.cos(p*2*Math.PI)*.12 : 0;
  body.position.y = p ? 0 : Math.sin(t)*.015;
  body.scale.set(1+squash*.55,1+(p ? -squash : Math.sin(t)*.020),1+squash*.40);
  if (head) head.rotation.y = p ? 0 : Math.sin(t*.44)*.14;

  limbs.forEach((part, i) => {
    const side = i < limbs.length/2 ? -1 : 1;
    if (theme === 'bird') part.rotation.z = (i ? 1 : -1) * activity * (.75 + .47*Math.sin(p*32));
    if (theme === 'frog') part.rotation.x = -activity * .98;
    if (theme === 'crab') part.rotation.z = side * Math.sin(t*(p ? 12 : 1.15) + i*1.4) * (p ? .44 : .11);
  });
}

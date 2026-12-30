// Bundled locally by scripts/build-blender-webgl.cjs. Only the 3D tab loads this code.
import * as THREE from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js";
window.createStudioModel=async function(canvas,url) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.06;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.001,25);
  const model=(await new GLTFLoader().loadAsync(url)).scene;
  const box=new THREE.Box3().setFromObject(model,true);
  const center=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3());
  const radius=size.length()/2;
  if(!Number.isFinite(radius)||radius<=0)throw Error("Invalid model size");
  model.position.sub(center);
  scene.add(model);
  const lighting=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  const env=lighting.fromScene(room,.04);
  scene.environment=env.texture;
  scene.environmentIntensity=.87;
  room.dispose();lighting.dispose();
  const key=new THREE.DirectionalLight(0xfff3e5,1.9);
  key.position.set(2,5,4);scene.add(key);
  const fill=new THREE.DirectionalLight(0xfffbf2,.82);
  fill.position.set(-3,1.6,-1);scene.add(fill);
  const controls=new OrbitControls(camera, canvas);
  controls.enablePan=false;controls.minDistance=radius*.7;controls.maxDistance=radius*8;
  const draw=()=>{if(!canvas.hidden)renderer.render(scene,camera);};
  function resize(){
    const rect=canvas.parentElement.getBoundingClientRect();
    camera.aspect=rect.width/Math.max(1,rect.height);
    renderer.setSize(rect.width,rect.height,false);
    camera.updateProjectionMatrix();
    draw();
  }
  function orient(angle){
    resize();
    const dirs={home:[.6,.36,1],front:[0,0,1],top:[0,1,.0001],side:[1,0,0],back:[0,0,-1]};
    const distance=radius/Math.sin(camera.fov*Math.PI/360)*Math.max(.85,1/camera.aspect);
    camera.position.set(...dirs[angle]).normalize().multiplyScalar(distance);
    controls.update();draw();
  }
  controls.addEventListener("change",draw);
  new ResizeObserver(resize).observe(canvas.parentElement);
  return {orient,mm:[size.x,size.z,size.y].map(n=>Math.round(n*10000)/10)};
};

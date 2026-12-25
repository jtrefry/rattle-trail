// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import type { TrailAnimal } from "./animal.ts";
import type { Traits } from "./snake-skin.ts";
import { createTrailSnake, shadeSnake, snakeLookKey, snakeQuality } from "./snake.ts";

/** How long a snake takes to turn once by itself, in seconds. */
const ONCE = 40;
/** How long it stays where somebody turned it, in milliseconds. */
const STAYS = 5000;

/**
 * One snake to look at, turned by dragging it. `plate` is for one on a page: it
 * also turns by itself and with the arrow keys, and is a little less fine,
 * which takes half as long to build.
 */
export function createSnakePreview(canvas: HTMLCanvasElement, message: HTMLElement, plate = false) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio || 1.5));
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,8);
  const origin = new THREE.Vector3();
  const sample = new THREE.Vector3();
  const bounds = new THREE.Box3();
  const sun = new THREE.DirectionalLight(0xffefd2,2.55);
  sun.position.set(-1,2,1);
  const rim = new THREE.DirectionalLight(0xffc486,3);
  rim.position.set(1,1,-2);
  scene.add(sun,rim,new THREE.HemisphereLight(0xe2f0ff,0xf5cd99,1.36));
  // This rig poses its skin on the GPU. The default shadow pass instead
  // projects its straight rest pose, so ground the coil with a soft shadow.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:"varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 st;void main(){gl_FragColor=vec4(.015,.02,.01,.63*(1.-smoothstep(.18,.5,length(st-.5))));}",
  }));
  floor.rotation.x = -Math.PI/2;
  scene.add(floor);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let snake: TrailAnimal | null = null, currentKey: string | null = null, revision=0, frame=0, last=0, angle=0.6, pitch=.38, aspect=1, shade=0, wanted=0, turned=-STAYS;

  function render(now: number) {
    frame = 0;
    if (!canvas.clientWidth || !snake) return;
    const delta = Math.min(.05,(now-last)/1000);
    last = now;
    if (!reduced.matches) {
      snake.update(delta);
      if (plate && now-turned > STAYS) angle += delta*2*Math.PI/ONCE;
    }
    if (shade !== wanted) {
      const step = reduced.matches ? 2 : delta*.8;
      shade += THREE.MathUtils.clamp(wanted-shade,-step,step);
      shadeSnake(snake,shade);
    }
    // Fit the *posed* spine in camera space. The alert coil extends the
    // snout far beyond the ground contacts, especially when viewed side-on.
    camera.position.setFromSphericalCoords(3,Math.PI/2-pitch,angle);
    camera.lookAt(origin);
    camera.updateMatrixWorld();
    const {px,py,pz,TL} = snake.motion;
    bounds.makeEmpty();
    for (let i=0;i<px.length;i++) {
      sample.set(px[i],py[i],pz[i]).applyMatrix4(camera.matrixWorldInverse);
      bounds.expandByPoint(sample);
    }
    const size = bounds.getSize(sample);
    const height = Math.max(size.y+.125*TL,(size.x+.18*TL)/aspect);
    const width = aspect*height;
    const middle = bounds.getCenter(sample);
    camera.left = middle.x-width/2;
    camera.right = middle.x+width/2;
    camera.top = middle.y+height/2;
    camera.bottom = middle.y-height/2;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    if (!reduced.matches) refresh();
  }
  function refresh() {
    if (!frame && canvas.clientWidth && snake) frame = requestAnimationFrame(render);
  }
  function resize() {
    if (!canvas.clientWidth) return;
    aspect = canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    refresh();
  }
  new ResizeObserver(resize).observe(canvas);
  canvas.onpointerdown = event => canvas.setPointerCapture(event.pointerId);
  canvas.onpointermove = event => {
    if (!canvas.hasPointerCapture(event.pointerId)) return;
    turned = performance.now();
    angle -= event.movementX*.014;
    pitch = THREE.MathUtils.clamp(pitch+event.movementY*.008,.06,1.36);
    refresh();
  };
  if (plate) canvas.onkeydown = event => {
    const by = ({ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]} as Record<string, [number, number]>)[event.key];
    if (!by) return;
    event.preventDefault();
    turned = performance.now();
    angle += by[0];
    pitch = THREE.MathUtils.clamp(pitch+by[1],.06,1.36);
    refresh();
  };

  return {
    /** A picture of it as it is now, to leave behind when the drawing goes elsewhere. */
    still() {
      const copy = document.createElement("canvas");
      copy.width = canvas.width;
      copy.height = canvas.height;
      if (snake && canvas.width && canvas.height) {
        renderer.render(scene,camera);
        copy.getContext("2d")!.drawImage(canvas,0,0);
      }
      return copy;
    },
    /** Paler or darker than it is at home, from -1 to 1. */
    shade(to: number) {
      wanted = to;
      refresh();
    },
    async show(look: Traits) {
      const key = snakeLookKey(look);
      if (currentKey === key) return resize();
      const ticket = ++revision;
      currentKey = key;
      if (snake) {
        scene.remove(snake.object);
        snake.dispose();
        snake = null;
      }
      message.hidden = false;
      message.textContent = plate ? "It is being drawn…" : "Loading diamondback…";
      canvas.style.visibility = "hidden";
      try {
        const next = await createTrailSnake(look,{
          quality:plate ? "medium" : snakeQuality(look,true),ground:()=>0,water:()=>null,
          position:new THREE.Vector3(),heading:0,
        });
        if (ticket !== revision) return next.dispose();
        snake = next;
        shade = 0;
        // Let the original simulation finish winding the body before framing it.
        for (let i=0;i<180;i++) snake.update(1/30);
        snake.play("sit");
        for (let i=0;i<60;i++) snake.update(1/30);
        bounds.makeEmpty();
        for (const point of snake.motion.state.contacts) {
          if (point.contact) bounds.expandByPoint(point.position);
        }
        bounds.getCenter(floor.position);
        floor.scale.setScalar(.44*snake.motion.TL);
        angle = -.72;
        pitch = .46;
        scene.add(snake.object);
        message.hidden = true;
        canvas.style.visibility = "visible";
        resize();
      } catch (error) {
        if (ticket !== revision) return;
        currentKey = null;
        message.textContent = "Preview unavailable. Select the snake again to retry.";
        console.error(error);
      }
    },
  };
}

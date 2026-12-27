
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
import { SVGLoader } from "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/SVGLoader.js";

// ==========================================
// ELEMENTS HTML
// ==========================================

const container = document.getElementById("moll3d-scene");
const video = document.getElementById("moll-camera");

if (!container || !video) {
  throw new Error("Falten els elements 3D de MOLL a l'HTML.");
}

// ==========================================
// CÀMERA
// ==========================================

const cameraTexture = new THREE.VideoTexture(video);
cameraTexture.colorSpace = THREE.SRGBColorSpace;
cameraTexture.minFilter = THREE.LinearFilter;
cameraTexture.magFilter = THREE.LinearFilter;
cameraTexture.generateMipmaps = false;

// ==========================================
// ESCENA
// ==========================================

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 0, 7);
camera.lookAt(0, 0, 0);

// ==========================================
// RENDERITZADOR
// ==========================================

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.domElement.className = "moll-3d-canvas";

container.appendChild(renderer.domElement);

// ==========================================
// ENTORN DE REFLEXIÓ: METALL LÍQUID
// ==========================================

const envCanvas = document.createElement("canvas");
envCanvas.width = 1024;
envCanvas.height = 512;

const ctx = envCanvas.getContext("2d");

// Base fosca amb bandes de llum
const gradient = ctx.createLinearGradient(0, 0, 1024, 0);

gradient.addColorStop(0, "#050505");
gradient.addColorStop(0.12, "#454545");
gradient.addColorStop(0.20, "#080808");
gradient.addColorStop(0.34, "#eeeeee");
gradient.addColorStop(0.42, "#777777");
gradient.addColorStop(0.52, "#050505");
gradient.addColorStop(0.66, "#f5f5f5");
gradient.addColorStop(0.74, "#252525");
gradient.addColorStop(0.86, "#080808");
gradient.addColorStop(0.94, "#aaaaaa");
gradient.addColorStop(1, "#050505");

ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 1024, 512);

// Franges verticals de reflexió
const panels = [
  { x: 45, width: 65, color: "#ffffff" },
  { x: 155, width: 55, color: "#000000" },
  { x: 290, width: 100, color: "#ffffff" },
  { x: 445, width: 65, color: "#050505" },
  { x: 565, width: 55, color: "#ffffff" },
  { x: 700, width: 100, color: "#000000" },
  { x: 875, width: 75, color: "#ffffff" }
];

panels.forEach(panel => {
  const panelGradient = ctx.createLinearGradient(
    panel.x, 0,
    panel.x + panel.width, 0
  );

  panelGradient.addColorStop(0, "transparent");
  panelGradient.addColorStop(0.5, panel.color);
  panelGradient.addColorStop(1, "transparent");

  ctx.fillStyle = panelGradient;
  ctx.fillRect(panel.x, 0, panel.width, 512);
});

// Lleugeres variacions horitzontals
const horizontalGradient = ctx.createLinearGradient(0, 0, 0, 512);

horizontalGradient.addColorStop(0, "#111111");
horizontalGradient.addColorStop(0.18, "#888888");
horizontalGradient.addColorStop(0.35, "#222222");
horizontalGradient.addColorStop(0.58, "#eeeeee");
horizontalGradient.addColorStop(0.72, "#333333");
horizontalGradient.addColorStop(1, "#080808");

ctx.globalAlpha = 0.22;
ctx.fillStyle = horizontalGradient;
ctx.fillRect(0, 0, 1024, 512);
ctx.globalAlpha = 1;

// Crear textura d'entorn
const environmentTexture = new THREE.CanvasTexture(envCanvas);

environmentTexture.mapping = THREE.EquirectangularReflectionMapping;
environmentTexture.colorSpace = THREE.SRGBColorSpace;

scene.environment = environmentTexture;

// ==========================================
// MATERIAL CROMAT
// ==========================================

let cameraReady = 0;

const chromeMaterial = new THREE.MeshPhysicalMaterial({
  metalness: 0.5,
  roughness: 0.0555,
  clearcoat: 0.1,
  envMapIntensity: 1.8,
  side: THREE.DoubleSide
});

// ==========================================
// REFLEX DE LA CÀMERA SOBRE EL CROM
// ==========================================

chromeMaterial.onBeforeCompile = (shader) => {

  shader.uniforms.mollCamera = {
    value: cameraTexture
  };

  shader.uniforms.cameraReady = {
    value: 0
  };

  shader.uniforms.mollResolution = {
    value: new THREE.Vector2(
      renderer.domElement.width,
      renderer.domElement.height
    )
  };

  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <common>",
    `
      #include <common>

      uniform sampler2D mollCamera;
      uniform float cameraReady;
      uniform vec2 mollResolution;
    `
  );

  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
    vec2 cameraUV = (gl_FragCoord.xy / mollResolution - 0.5) * 1.1 + 0.5;
      cameraUV.x = 1.0 - cameraUV.x;

      vec3 surfaceNormal = normalize(normal);

      // Distorsió suau del reflex
      cameraUV += surfaceNormal.xy * 0.0;

      cameraUV = clamp(
        cameraUV,
        vec2(0.001),
        vec2(0.999)
      );

      // Imatge de la càmera
      vec3 liveCamera = texture2D(
        mollCamera,
        cameraUV
      ).rgb;

// Contrast i reflex
float fresnel = pow(
  1.0 - abs(surfaceNormal.z),
  2.0
);

// Intensitat del reflex de càmera
float reflectionStrength =
  cameraReady * (0.38 + fresnel * 0.12);

// Integrar la càmera sense enfosquir el cromat
vec3 cameraContribution =
  liveCamera * reflectionStrength;

// Barreja tipus SCREEN:
// conserva els reflexos originals i afegeix la càmera
outgoingLight = 1.0 - (
  (1.0 - outgoingLight) *
  (1.0 - cameraContribution)
);

#include <opaque_fragment>
    `
  );

  chromeMaterial.userData.shader = shader;
};

chromeMaterial.customProgramCacheKey = () => "moll-liquid-chrome-v8";

// ==========================================
// SUAVITZAR CONTORNS
// ==========================================

function smoothContour(points, iterations = 2) {

  let result = points.map(
    p => new THREE.Vector2(p.x, p.y)
  );

  if (
    result.length > 2 &&
    result[0].distanceTo(result[result.length - 1]) < 0.001
  ) {
    result.pop();
  }

  for (let k = 0; k < iterations; k++) {

    const next = [];

    for (let i = 0; i < result.length; i++) {

      const a = result[i];
      const b = result[(i + 1) % result.length];

      next.push(
        new THREE.Vector2(
          a.x * 0.75 + b.x * 0.25,
          a.y * 0.75 + b.y * 0.25
        ),
        new THREE.Vector2(
          a.x * 0.25 + b.x * 0.75,
          a.y * 0.25 + b.y * 0.75
        )
      );
    }

    result = next;
  }

  return result;
}

function createSmoothShape(original) {

  const outer = smoothContour(original.getPoints(1), 2);
  const shape = new THREE.Shape(outer);

  original.holes.forEach(hole => {
    shape.holes.push(
      new THREE.Path(
        smoothContour(hole.getPoints(1), 2)
      )
    );
  });

  return shape;
}

// ==========================================
// DISTÀNCIES
// ==========================================

function distanceToSegment(p, a, b) {

  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return p.distanceTo(a);
  }

  const t = THREE.MathUtils.clamp(
    ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared,
    0,
    1
  );

  const closest = new THREE.Vector2(
    a.x + t * dx,
    a.y + t * dy
  );

  return p.distanceTo(closest);
}

function distanceToContours(point, contours) {

  let minimum = Infinity;

  contours.forEach(contour => {

    for (let i = 0; i < contour.length; i++) {

      minimum = Math.min(
        minimum,
        distanceToSegment(
          point,
          contour[i],
          contour[(i + 1) % contour.length]
        )
      );
    }
  });

  return minimum;
}

// ==========================================
// SUBDIVIDIR GEOMETRIA
// ==========================================

function subdivideGeometry(geometry, levels = 3) {

  const original = geometry.attributes.position;
  const positions = Array.from(original.array);

  let indices = geometry.index
    ? Array.from(geometry.index.array)
    : Array.from(
        { length: original.count },
        (_, i) => i
      );

  for (let level = 0; level < levels; level++) {

    const midpointCache = new Map();
    const newIndices = [];

    function midpoint(a, b) {

      const low = Math.min(a, b);
      const high = Math.max(a, b);
      const key = `${low}_${high}`;

      if (midpointCache.has(key)) {
        return midpointCache.get(key);
      }

      const index = positions.length / 3;

      positions.push(
        (positions[a * 3] + positions[b * 3]) / 2,
        (positions[a * 3 + 1] + positions[b * 3 + 1]) / 2,
        0
      );

      midpointCache.set(key, index);

      return index;
    }

    for (let i = 0; i < indices.length; i += 3) {

      const a = indices[i];
      const b = indices[i + 1];
      const c = indices[i + 2];

      const ab = midpoint(a, b);
      const bc = midpoint(b, c);
      const ca = midpoint(c, a);

      newIndices.push(
        a, ab, ca,
        ab, b, bc,
        ca, bc, c,
        ab, bc, ca
      );
    }

    indices = newIndices;
  }

  const result = new THREE.BufferGeometry();

  result.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );

  result.setIndex(indices);

  geometry.dispose();

  return result;
}

// ==========================================
// CREAR LOGO INFLAT
// ==========================================

function createBubbleGeometry(shape) {

  const outerContour = shape.getPoints(1);

  const holeContours = shape.holes.map(
    hole => hole.getPoints(1)
  );

  const boundary = [
    outerContour,
    ...holeContours
  ].map(contour =>
    contour.map(
      p => new THREE.Vector2(p.x, p.y)
    )
  );

  const topGeometry = subdivideGeometry(
    new THREE.ShapeGeometry(shape, 64),
    3
  );

  const position = topGeometry.attributes.position;

  const distances = [];
  let maxDistance = 0;

  for (let i = 0; i < position.count; i++) {

    const point = new THREE.Vector2(
      position.getX(i),
      position.getY(i)
    );

    const distance = distanceToContours(point, boundary);

    distances.push(distance);

    maxDistance = Math.max(maxDistance, distance);
  }

  const domeHeight = Math.min(
    48,
    maxDistance * 0.85
  );

  for (let i = 0; i < position.count; i++) {

    const t = THREE.MathUtils.clamp(
      distances[i] / maxDistance,
      0,
      1
    );

    const z = domeHeight * Math.sqrt(
      Math.max(0, 1 - Math.pow(1 - t, 2))
    );

    position.setZ(i, z);
  }

  position.needsUpdate = true;

  topGeometry.computeVertexNormals();

  // PART POSTERIOR
  const thickness = 20;

  const bottomGeometry = new THREE.ShapeGeometry(
    shape,
    64
  );

  const bottomPosition = bottomGeometry.attributes.position;

  for (let i = 0; i < bottomPosition.count; i++) {
    bottomPosition.setZ(i, -thickness);
  }

  const bottomIndex = bottomGeometry.index;

  if (bottomIndex) {

    for (let i = 0; i < bottomIndex.count; i += 3) {

      const a = bottomIndex.getX(i);
      const b = bottomIndex.getX(i + 1);
      const c = bottomIndex.getX(i + 2);

      bottomIndex.setX(i, c);
      bottomIndex.setX(i + 1, b);
      bottomIndex.setX(i + 2, a);
    }
  }

  bottomGeometry.computeVertexNormals();

  // LATERALS
  const sidePositions = [];
  const sideIndices = [];

  boundary.forEach(contour => {

    for (let i = 0; i < contour.length; i++) {

      const a = contour[i];
      const b = contour[(i + 1) % contour.length];

      const start = sidePositions.length / 3;

      sidePositions.push(
        a.x, a.y, 0,
        b.x, b.y, 0,
        b.x, b.y, -thickness,
        a.x, a.y, -thickness
      );

      sideIndices.push(
        start, start + 1, start + 2,
        start, start + 2, start + 3
      );
    }
  });

  const sideGeometry = new THREE.BufferGeometry();

  sideGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(sidePositions, 3)
  );

  sideGeometry.setIndex(sideIndices);

  sideGeometry.computeVertexNormals();

  const group = new THREE.Group();

  group.add(
    new THREE.Mesh(topGeometry, chromeMaterial)
  );

  group.add(
    new THREE.Mesh(bottomGeometry, chromeMaterial)
  );

  group.add(
    new THREE.Mesh(sideGeometry, chromeMaterial)
  );

  return group;
}

// ==========================================
// CARREGAR SVG
// ==========================================

const logoGroup = new THREE.Group();

scene.add(logoGroup);

const loader = new SVGLoader();

loader.load(
  "./imatges/IsotipMoll_vector.svg",

  data => {

    console.log("NOMBRE DE PATHS:", data.paths.length);

    data.paths.forEach((path, index) => {

      const shapes = SVGLoader.createShapes(path);

      console.log(
        "PATH",
        index,
        "FORMES:",
        shapes.length
      );
    });

    data.paths.forEach(path => {

      const shapes = SVGLoader.createShapes(path);

      shapes.forEach(originalShape => {

        const smoothShape = createSmoothShape(originalShape);

        const bubble = createBubbleGeometry(smoothShape);

        logoGroup.add(bubble);
      });
    });

    // CENTRAR I AUGMENTAR EL LOGOTIP
    const box = new THREE.Box3().setFromObject(logoGroup);

    const center = box.getCenter(new THREE.Vector3());

    const size = box.getSize(new THREE.Vector3());

    const scale = 5 / Math.max(size.x, size.y);
    logoGroup.scale.set(scale, -scale, scale);

    logoGroup.position.set(
      -center.x * scale,
      center.y * scale,
      -center.z * scale
    );

    console.log("ISOTIP MOLL CARREGAT");
  },

  undefined,

  error => {
    console.error("ERROR SVG:", error);
  }
);

// ==========================================
// ACTIVAR CÀMERA AUTOMÀTICAMENT
// ==========================================


async function startCamera() {

    try {
  
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
  
      video.srcObject = stream;
  
      await video.play();
  
      cameraReady = 1;
      cameraTexture.needsUpdate = true;
  
      if (chromeMaterial.userData.shader) {
        chromeMaterial.userData.shader.uniforms.cameraReady.value = 1;
      }
  
      console.log("CÀMERA ACTIVADA");
      console.log(
        "Resolució:",
        video.videoWidth,
        "x",
        video.videoHeight
      );
  
    } catch (error) {
  
      console.error("ERROR CÀMERA:", error);
  
    }
  }
  
  startCamera();
  

// ==========================================
// ANIMACIÓ
// ==========================================

const clock = new THREE.Clock();

function animate() {

  requestAnimationFrame(animate);

  const time = clock.getElapsedTime();

  logoGroup.rotation.y = Math.sin(time * 0.5) * 0.16;

  logoGroup.rotation.x = Math.sin(time * 0.35) * 0.035;

  if (video.readyState >= video.HAVE_CURRENT_DATA) {

    cameraTexture.needsUpdate = true;

    if (chromeMaterial.userData.shader) {

      chromeMaterial.userData.shader.uniforms.cameraReady.value = 1;
    }
  }

  renderer.render(scene, camera);
}

animate();

// ==========================================
// RESPONSIVE
// ==========================================

function resize() {

  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;

  camera.updateProjectionMatrix();

  renderer.setSize(width, height);

  if (chromeMaterial.userData.shader) {

    chromeMaterial.userData.shader.uniforms.mollResolution.value.set(
      renderer.domElement.width,
      renderer.domElement.height
    );
  }
}

const resizeObserver = new ResizeObserver(resize);

resizeObserver.observe(container);

window.addEventListener("resize", resize);

resize();

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { islandHeight } from './islandHeight.js';

const TAU = Math.PI * 2;

function colored(geometry, hex) {
  geometry.deleteAttribute('uv');
  const color = new THREE.Color(hex);
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function fin(points) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  geometry.setIndex([0, 1, 2]);
  geometry.computeVertexNormals();
  return colored(geometry, 0x6c9ba7);
}

function fishGeometry() {
  const body = new THREE.SphereGeometry(1, 12, 8).scale(0.43, 0.15, 0.092);
  colored(body, 0xe0eaf0);
  const { position, color } = body.attributes;
  const back = new THREE.Color(0x376a84);
  const belly = new THREE.Color(0xe0eaf0);
  const shade = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    shade.copy(belly).lerp(back, THREE.MathUtils.smoothstep(position.getY(i), -0.06, 0.15));
    color.setXYZ(i, shade.r, shade.g, shade.b);
  }
  const eye = (side) => colored(
    new THREE.SphereGeometry(0.027, 6, 4).translate(0.29, 0.045, side * 0.067),
    0x151e24,
  );
  return mergeGeometries([
    body, eye(-1), eye(1),
    fin([[-0.35, 0, 0], [-0.65, 0.20, 0], [-0.54, 0, 0]]),
    fin([[-0.35, 0, 0], [-0.54, 0, 0], [-0.66, -0.19, 0]]),
    fin([[0.16, 0.12, 0], [-0.11, 0.24, 0], [-0.26, 0.09, 0]]),
    fin([[0.15, -0.035, 0.07], [-0.15, -0.12, 0.18], [-0.08, -0.03, 0.08]]),
    fin([[0.15, -0.035, -0.07], [-0.08, -0.03, -0.08], [-0.15, -0.12, -0.18]]),
  ]);
}

function grassGeometry() {
  const vertices = [], faces = [];
  for (let blade = 0; blade < 7; blade++) {
    const angle = blade * 2.4, height = 0.62 + 0.45 * Math.sin(blade * 1.75) ** 2;
    const x = Math.cos(angle), z = Math.sin(angle);
    for (let segment = 0; segment <= 5; segment++) {
      const t = segment / 5, spread = 0.41 * t * t, width = 0.052 * (1 - 0.98 * t);
      vertices.push(
        x * spread - z * width, t * height, z * spread + x * width,
        x * spread + z * width, t * height, z * spread - x * width,
      );
      if (segment) {
        const i = blade * 12 + segment * 2;
        faces.push(i - 2, i - 1, i, i, i - 1, i + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function coralGeometry() {
  const branches = [
    [[0, 0, 0], [0.04, 0.53, 0], 0.115],
    [[0.04, 0.41, 0], [0.12, 0.98, 0.09], 0.08],
    [[0.01, 0.30, 0], [-0.35, 0.61, -0.09], 0.08],
    [[-0.35, 0.61, -0.09], [-0.44, 0.90, -0.13], 0.055],
    [[0.04, 0.46, 0], [0.38, 0.67, -0.19], 0.075],
    [[0.38, 0.67, -0.19], [0.46, 0.98, -0.21], 0.05],
    [[0.03, 0.34, 0], [-0.09, 0.52, 0.33], 0.065],
    [[-0.09, 0.52, 0.33], [-0.14, 0.78, 0.41], 0.045],
  ];
  const up = new THREE.Vector3(0, 1, 0);
  return mergeGeometries(branches.map(([start, end, radius]) => {
    const base = new THREE.Vector3(...start);
    const axis = new THREE.Vector3(...end).sub(base);
    const geometry = new THREE.CylinderGeometry(radius * 0.62, radius, axis.length(), 6);
    const rotation = new THREE.Quaternion().setFromUnitVectors(up, axis.clone().normalize());
    return geometry.applyQuaternion(rotation).translate(...base.addScaledVector(axis, 0.5).toArray());
  }));
}

export class MarineLife {
  constructor(origin, direction, patchProp, mobile) {
    this.group = new THREE.Group();
    this.origin = origin;
    this.forward = direction;
    this.right = new THREE.Vector2(-direction.y, direction.x);
    this.time = { value: 0 };
    this.transform = new THREE.Object3D();

    let seed = 713;
    const between = (min, max) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return min + (seed / 4294967296) * (max - min);
    };
    const countPerSchool = mobile ? 15 : 28;
    this.schools = [
      { across: -3.8, ahead: 1, depth: -1.45, phase: 0, speed: 0.55, color: 0x6fe4e6 },
      { across: 3.5, ahead: 8, depth: -1.65, phase: 1.15, speed: -0.46, color: 0xffca55 },
      { across: 0.5, ahead: 17, depth: -2.0, phase: 2.4, speed: 0.40, color: 0xff9976 },
    ];
    this.fish = new THREE.InstancedMesh(fishGeometry(), this.material(patchProp, 'fish', `
      float tail = smoothstep(0.02, 0.66, -position.x);
      transformed.z += tail * tail * 0.13 * sin(uMarineTime * 12.0 + position.x * 6.0
        + dot(instanceMatrix[3].xz, vec2(1.2, 1.7)));
    `, true), this.schools.length * countPerSchool);
    this.fish.name = 'Fish schools';
    this.fish.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.fish.frustumCulled = false;
    const tint = new THREE.Color();
    let index = 0;
    for (const school of this.schools) {
      school.members = Array.from({ length: countPerSchool }, () => {
        this.fish.setColorAt(index++, tint.setHex(school.color).multiplyScalar(between(0.73, 1.18)));
        return { right: between(-2.7, 2.7), along: between(-3.4, 3.4),
          lift: between(-0.85, 0.85), size: between(0.8, 1.42), phase: between(0, TAU) };
      });
    }
    this.group.add(this.fish);

    const grass = this.plant(grassGeometry(), this.material(patchProp, 'grass', `
      float bend = position.y * position.y;
      float phase = dot(instanceMatrix[3].xz, vec2(0.36, 0.29));
      transformed.x += 0.24 * bend * sin(uMarineTime * 1.65 + phase);
      transformed.z += 0.19 * bend * cos(uMarineTime * 1.3 + phase);
    `), mobile ? 80 : 144, [0x4c8935, 0x70a043, 0x356b48], 1.6, between);
    grass.name = 'Seagrass beds';
    const coral = this.plant(coralGeometry(), this.material(patchProp), mobile ? 20 : 36,
      [0xfd8764, 0xd76a8b, 0xf3b573], 1.3, between);
    coral.name = 'Branching coral';
    const mounds = this.plant(new THREE.IcosahedronGeometry(0.88, 1).scale(1,0.68,1.15),
      this.material(patchProp), mobile ? 24 : 48, [0xe1ac80,0xd99996,0xc2b97a,0xb69bc6],1.38,between);
    this.group.add(grass, coral, mounds);
    this.update(0, { x: origin.x, z: origin.y });
  }

  material(patchProp, animation, deform, vertexColors = false) {
    const material = new THREE.MeshStandardMaterial({
      roughness: 0.77, envMapIntensity: 0.65, vertexColors,
      side: animation ? THREE.DoubleSide : THREE.FrontSide,
    });
    patchProp(material);
    if (deform) {
      const compile = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        compile(shader, renderer);
        shader.uniforms.uMarineTime = this.time;
        shader.vertexShader = 'uniform float uMarineTime;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n' + deform,
        );
      };
      material.customProgramCacheKey = () => 'marine-' + animation;
    }
    return material;
  }

  plant(geometry, material, count, colors, maxSize, between) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const tint = new THREE.Color();
    const transform = this.transform;
    for (let i = 0; i < count; i++) {
      const patch = i % 5;
      const across = (patch - 2) * 3.4 + between(-2.2, 2.2);
      const ahead = 7.5 + patch * 2.8 + between(-2.4, 2.4);
      const x = this.origin.x + this.right.x * across + this.forward.x * ahead;
      const z = this.origin.y + this.right.y * across + this.forward.y * ahead;
      transform.position.set(x, islandHeight(x, z) - 0.16, z);
      transform.rotation.set(0, between(0, TAU), 0);
      transform.scale.setScalar(between(0.48, maxSize));
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, tint.setHex(colors[i % colors.length]).multiplyScalar(between(0.8, 1.15)));
    }
    mesh.computeBoundingSphere();
    return mesh;
  }

  update(time, cameraPosition) {
    this.group.visible = Math.hypot(cameraPosition.x - this.origin.x, cameraPosition.z - this.origin.y) < 120;
    if (!this.group.visible) return;
    this.time.value = time;
    const { origin, forward, right, transform } = this;
    let index = 0;
    for (const school of this.schools) {
      const phase = time * school.speed + school.phase;
      const across = school.across + 4.2 * Math.cos(phase);
      const ahead = school.ahead + 2.6 * Math.sin(phase);
      const acrossSpeed = -4.2 * Math.sin(phase);
      const aheadSpeed = 2.6 * Math.cos(phase);
      const normalize = Math.sign(school.speed) / Math.hypot(acrossSpeed, aheadSpeed);
      const dirX = (right.x * acrossSpeed + forward.x * aheadSpeed) * normalize;
      const dirZ = (right.y * acrossSpeed + forward.y * aheadSpeed) * normalize;
      const yaw = Math.atan2(-dirZ, dirX);
      const centerX = origin.x + right.x * across + forward.x * ahead;
      const centerZ = origin.y + right.y * across + forward.y * ahead;
      for (const fish of school.members) {
        const sway = fish.right + 0.3 * Math.sin(phase * 2 + fish.phase);
        const x = centerX + dirX * fish.along - dirZ * sway;
        const z = centerZ + dirZ * fish.along + dirX * sway;
        const floor = islandHeight(x, z) + 0.45;
        const depth = school.depth + fish.lift + 0.3 * Math.sin(phase + fish.phase);
        transform.position.set(x, Math.min(-0.75, Math.max(floor, depth)), z);
        transform.rotation.set(0, yaw + 0.13 * Math.sin(time * 2.3 + fish.phase), 0);
        transform.scale.setScalar(fish.size);
        transform.updateMatrix();
        this.fish.setMatrixAt(index++, transform.matrix);
      }
    }
    this.fish.instanceMatrix.needsUpdate = true;
  }
}

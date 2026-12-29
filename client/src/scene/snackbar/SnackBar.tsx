import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { AvatarRig, type AvatarDrive } from '../../avatar/AvatarRig';
import { interactables } from '../../interaction/interactables';
import { useGame } from '../../state/store';
import { BAR, HALL_DOOR, TO_BAR, TO_HALL, SNACKS } from './places';
import { travel } from './travel';
import type { LightSample } from '../probes';

/** Bardagi avatarlar uchun issiq yorug'lik (zal chiroqlariga bog'liq emas) */
export const BAR_LIGHT = new THREE.Color(1.1, 0.88, 0.66);

function useTiled(url: string, rx: number, ry: number) {
  const src = useTexture(url);
  return useMemo(() => {
    const t = src.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }, [src, rx, ry]);
}

function sign(text: string, sub: string, w = 1024, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#140d0a';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#c8a05a';
  g.lineWidth = 8;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.textAlign = 'center';
  g.fillStyle = '#f0dcae';
  g.font = `600 ${h * 0.34}px Inter, sans-serif`;
  g.fillText(text, w / 2, h * 0.48);
  g.font = `400 ${h * 0.16}px Inter, sans-serif`;
  g.fillText(sub, w / 2, h * 0.76);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Devor: pastdan yuqoriga qorayadigan gradient (pishirilgan yoritishga o'xshash) */
function wallGeometry(w: number, h: number) {
  const g = new THREE.PlaneGeometry(w, h, 8, 8);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = Math.abs(p.getX(i)) / (w / 2), v = (p.getY(i) + h / 2) / h;
    const k = (1 - 0.45 * u * u) * (0.35 + 0.65 * Math.sin(Math.min(1, v + 0.25) * Math.PI * 0.8));
    colors.set([k, k * 0.94, k * 0.86], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

function Seller() {
  const scene = useThree((s) => s.scene);
  const rig = useRef<AvatarRig | null>(null);
  const data = useMemo(() => {
    const drive: AvatarDrive = {
      pos: new THREE.Vector3(BAR.x - 3.9, 0, BAR.z), bodyYaw: -Math.PI / 2, headYaw: -Math.PI / 2, headPitch: 0,
      gait: 0, speed: 0, seated: false, seatYaw: 0, pose: null, poseAt: 0,
    };
    const light: LightSample = { house: new THREE.Color(0, 0, 0), base: BAR_LIGHT.clone(), screen: new THREE.Color(0, 0, 0) };
    return { drive, light };
  }, []);
  useEffect(() => {
    const r = new AvatarRig('Female_Adult_04', 'Dilnoza · sotuvchi');
    scene.add(r.root);
    rig.current = r;
    return () => {
      r.dispose();
      rig.current = null;
    };
  }, [scene]);
  useFrame(({ camera }, dt) => {
    const r = rig.current;
    if (!r) return;
    const d = data.drive;
    // Sotuvchi boshi bilan sizga qaraydi
    const yaw = Math.atan2(-(camera.position.x - d.pos.x), -(camera.position.z - d.pos.z));
    d.headYaw = camera.position.x < BAR.x + 1 ? yaw : d.bodyYaw;
    r.setLight(data.light);
    r.update(Math.min(dt, 0.1), d, camera.position);
  });
  return null;
}

/** Zal eshigi va gazak bari: peshtaxta, sotuvchi, menyu, qaytish eshigi. */
export function SnackBar() {
  const wood = useTiled('/textures/dark_wood/diff.jpg', 3, 2);
  const carpet = useTiled('/textures/velour_velvet/diff.jpg', 6, 5);
  const hallDoor = useRef<THREE.Mesh>(null);
  const exitDoor = useRef<THREE.Mesh>(null);
  const counter = useRef<THREE.Group>(null);
  const { w, d, h } = BAR;
  const res = useMemo(
    () => ({
      wallZ: wallGeometry(w, h),
      wallX: wallGeometry(d, h),
      title: sign('GAZAK BARI', "popkorn · ichimlik · nachos"),
      menu: sign('BUGUN BEPUL', 'Sotuvchiga yaqinlashib E ni bosing'),
      exit: sign('KINO ZAL', 'qaytish', 512, 160),
    }),
    [w, d, h],
  );
  useEffect(() => () => Object.values(res).forEach((r) => r.dispose()), [res]);

  useEffect(() => {
    const talk = () => useGame.setState({ dialog: 'hello' });
    const off = [
      interactables.add({ id: 'door-out', target: hallDoor.current!, maxDistance: 2.4, label: () => 'Gazak bariga chiqish', use: () => travel(TO_BAR) }),
      interactables.add({ id: 'door-in', target: exitDoor.current!, maxDistance: 2.4, label: () => 'Zalga qaytish', use: () => travel(TO_HALL) }),
      interactables.add({ id: 'seller', target: counter.current!, maxDistance: 3, label: () => 'Sotuvchi bilan gaplashish', use: talk }),
    ];
    return () => off.forEach((f) => f());
  }, []);

  const wall = <meshBasicMaterial map={wood} vertexColors color="#b9a58f" />;
  return (
    <>
      {/* Zaldagi chap eshik oldidagi ko'rinmas nishon */}
      <mesh ref={hallDoor} position={[HALL_DOOR.x, HALL_DOOR.y, HALL_DOOR.z]} visible={false}>
        <boxGeometry args={[0.1, 2.3, 1.7]} />
      </mesh>

      <group position={[BAR.x, 0, BAR.z]}>
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial map={carpet} color="#8a2f34" />
        </mesh>
        <mesh position-y={h} rotation-x={Math.PI / 2}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial color="#120d0c" />
        </mesh>
        <mesh position={[0, h / 2, -d / 2]} geometry={res.wallZ}>{wall}</mesh>
        <mesh position={[0, h / 2, d / 2]} rotation-y={Math.PI} geometry={res.wallZ}>{wall}</mesh>
        <mesh position={[-w / 2, h / 2, 0]} rotation-y={Math.PI / 2} geometry={res.wallX}>{wall}</mesh>
        <mesh position={[w / 2, h / 2, 0]} rotation-y={-Math.PI / 2} geometry={res.wallX}>{wall}</mesh>

        {/* Qaytish eshigi */}
        <mesh ref={exitDoor} position={[w / 2 - 0.05, 1.2, 0]}>
          <boxGeometry args={[0.08, 2.4, 1.7]} />
          <meshBasicMaterial map={wood} color="#7a5a43" />
        </mesh>
        {[-0.12, 0.12].map((z) => (
          <mesh key={z} position={[w / 2 - 0.12, 1.05, z]}>
            <boxGeometry args={[0.04, 0.3, 0.04]} />
            <meshBasicMaterial color="#c8a05a" />
          </mesh>
        ))}
        <mesh position={[w / 2 - 0.06, 2.75, 0]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[1.3, 0.4]} />
          <meshBasicMaterial map={res.exit} />
        </mesh>

        {/* Peshtaxta */}
        <group ref={counter} position={[-3, 0, 0]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.7, 1, 4.4]} />
            <meshBasicMaterial map={wood} color="#8d6a4d" />
          </mesh>
          <mesh position={[0.03, 1.03, 0]}>
            <boxGeometry args={[0.85, 0.07, 4.6]} />
            <meshBasicMaterial color="#2a211d" />
          </mesh>
          <mesh position={[0.37, 0.12, 0]}>
            <boxGeometry args={[0.03, 0.05, 4.4]} />
            <meshBasicMaterial color={[3, 1.7, 0.6]} toneMapped={false} />
          </mesh>
          {/* Sotuvchining yuziga qarab ham gaplashish mumkin */}
          <mesh position={[-0.5, 1.4, 0]} visible={false}>
            <boxGeometry args={[0.6, 1, 2.4]} />
          </mesh>
          {/* Popkorn apparati */}
          <group position={[0, 1.07, -1.5]}>
            <mesh position-y={0.32}>
              <boxGeometry args={[0.55, 0.64, 0.7]} />
              <meshBasicMaterial color="#ffd27a" transparent opacity={0.22} depthWrite={false} />
            </mesh>
            <mesh position-y={0.69}>
              <boxGeometry args={[0.62, 0.1, 0.76]} />
              <meshBasicMaterial color="#a3242c" />
            </mesh>
            {Array.from({ length: 40 }, (_, i) => (
              <mesh key={i} position={[((i * 37) % 11) / 26 - 0.2, 0.05 + (i % 4) * 0.035, ((i * 53) % 13) / 22 - 0.27]}>
                <icosahedronGeometry args={[0.04, 0]} />
                <meshBasicMaterial color={i % 3 ? '#f5df9a' : '#e8c56a'} />
              </mesh>
            ))}
          </group>
          {/* Stakanlar */}
          {[0.9, 1.15, 1.4, 1.65].map((z, i) => (
            <mesh key={z} position={[0.05, 1.17, z]}>
              <cylinderGeometry args={[0.07, 0.05, 0.2, 12]} />
              <meshBasicMaterial color={i % 2 ? '#a3242c' : '#e9e2d4'} />
            </mesh>
          ))}
        </group>

        <mesh position={[-w / 2 + 0.03, 2.8, 0]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[3.6, 0.9]} />
          <meshBasicMaterial map={res.title} />
        </mesh>
        <mesh position={[-1, 2, -d / 2 + 0.03]}>
          <planeGeometry args={[2.6, 0.65]} />
          <meshBasicMaterial map={res.menu} />
        </mesh>
        {/* Shift chiroqlari */}
        {[-3, 0, 3].flatMap((x) =>
          [-2, 2].map((z) => (
            <mesh key={`${x}:${z}`} position={[x, h - 0.02, z]} rotation-x={Math.PI / 2}>
              <circleGeometry args={[0.16, 20]} />
              <meshBasicMaterial color={[4, 3, 1.8]} toneMapped={false} />
            </mesh>
          )),
        )}
      </group>

      <RigidBody type="fixed" colliders={false} position={[BAR.x, 0, BAR.z]}>
        <CuboidCollider args={[w / 2, 0.1, d / 2]} position={[0, -0.1, 0]} />
        <CuboidCollider args={[w / 2, h / 2, 0.1]} position={[0, h / 2, -d / 2 - 0.1]} />
        <CuboidCollider args={[w / 2, h / 2, 0.1]} position={[0, h / 2, d / 2 + 0.1]} />
        <CuboidCollider args={[0.1, h / 2, d / 2]} position={[-w / 2 - 0.1, h / 2, 0]} />
        <CuboidCollider args={[0.1, h / 2, d / 2]} position={[w / 2 + 0.1, h / 2, 0]} />
        <CuboidCollider args={[0.4, 0.7, 2.3]} position={[-3, 0.7, 0]} />
      </RigidBody>
      <Seller />
    </>
  );
}

export const SNACK_COLOR: Record<(typeof SNACKS)[number]['id'], [string, string]> = {
  popcorn: ['#a3242c', '#f5df9a'],
  cola: ['#b3202a', '#e9e2d4'],
  nachos: ['#3b2a20', '#e8b23c'],
};

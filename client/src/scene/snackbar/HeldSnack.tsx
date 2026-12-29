import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGame } from '../../state/store';
import { lightingState } from '../lighting';
import { BAR_MAX_X, SNACKS } from './places';
import { SNACK_COLOR } from './SnackBar';

/** Qo'ldagi gazak (ekranning pastki o'ng burchagida). */
export function HeldSnack() {
  const snack = useGame((s) => s.snack);
  const group = useRef<THREE.Group>(null);
  const cup = useRef<THREE.MeshBasicMaterial>(null);
  const top = useRef<THREE.MeshBasicMaterial>(null);
  const offset = useRef(new THREE.Vector3());

  useFrame(({ camera }) => {
    const g = group.current;
    if (!g || !snack) return;
    g.position.copy(camera.position).add(offset.current.set(0.2, -0.19, -0.45).applyQuaternion(camera.quaternion));
    g.quaternion.copy(camera.quaternion);
    // Qorong'u zalda xira ko'rinsin
    const k = camera.position.x < BAR_MAX_X ? 1 : 0.18 + 0.6 * lightingState.house;
    const [a, b] = SNACK_COLOR[snack.id];
    cup.current?.color.set(a).multiplyScalar(k);
    top.current?.color.set(b).multiplyScalar(k);
  });

  if (!snack) return null;
  const fill = snack.left / SNACKS.find((s) => s.id === snack.id)!.bites;
  return (
    <group ref={group}>
      <mesh>
        <cylinderGeometry args={[0.05, 0.036, 0.11, snack.id === 'cola' ? 20 : 6]} />
        <meshBasicMaterial ref={cup} />
      </mesh>
      <mesh position-y={0.055} scale={[1, 0.3 + 0.7 * fill, 1]}>
        {snack.id === 'cola' ? <cylinderGeometry args={[0.006, 0.006, 0.12, 8]} /> : <icosahedronGeometry args={[0.046, 1]} />}
        <meshBasicMaterial ref={top} />
      </mesh>
    </group>
  );
}

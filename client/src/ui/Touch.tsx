import { useRef, useState } from 'react';
import { input } from '../player/input';
import { useGame } from '../state/store';
import { useRoom } from '../net/roomStore';
import { useScreen } from '../screen/screenStore';
import { useVoice } from '../voice/voiceStore';
import { toggleMic } from '../voice/voice';

const RADIUS = 50;
const LOOK_SPEED = 2.4;

/** Telefon boshqaruvi: chapda joystik (yurish), o'ngda touchpad (qarash), tugmalar. */
export function TouchControls({ onFullscreen }: { onFullscreen: () => void }) {
  const [knob, setKnob] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const stick = useRef<number | null>(null);
  const look = useRef<{ id: number; x: number; y: number } | null>(null);
  const hasVideo = useScreen((s) => !!s.video);
  const snack = useGame((s) => s.snack);
  const micOn = useVoice((s) => s.micOn);
  const voiceOn = useRoom((s) => s.voice && s.status === 'connected');
  const press = (code: string) => input.pressed.add(code);

  const move = (e: React.PointerEvent) => {
    if (stick.current !== e.pointerId || !knob) return;
    let dx = e.clientX - knob.x, dy = e.clientY - knob.y;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx *= RADIUS / len;
      dy *= RADIUS / len;
    }
    input.stickX = dx / RADIUS;
    input.stickY = -dy / RADIUS;
    setKnob({ ...knob, dx, dy });
  };
  const release = () => {
    stick.current = null;
    input.stickX = input.stickY = 0;
    setKnob(null);
  };

  return (
    <div className="touch">
      <div
        className="touch-move"
        onPointerDown={(e) => {
          if (stick.current !== null) return;
          stick.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          setKnob({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
      />
      <div
        className="touch-look"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          look.current ??= { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const l = look.current;
          if (!l || l.id !== e.pointerId) return;
          input.mouseDX += (e.clientX - l.x) * LOOK_SPEED;
          input.mouseDY += (e.clientY - l.y) * LOOK_SPEED;
          l.x = e.clientX;
          l.y = e.clientY;
        }}
        onPointerUp={() => (look.current = null)}
        onPointerCancel={() => (look.current = null)}
      />
      {knob && (
        <div className="stick" style={{ left: knob.x, top: knob.y }}>
          <i style={{ transform: `translate(${knob.dx}px, ${knob.dy}px)` }} />
        </div>
      )}
      <button className="touch-btn menu" onClick={() => useGame.getState().setPhase('paused')}>☰</button>
      <div className="touch-buttons">
        {hasVideo && <button className="touch-btn" onClick={onFullscreen}>⛶</button>}
        {voiceOn && <button className="touch-btn" onClick={() => void toggleMic()}>{micOn ? '🎤' : '🔇'}</button>}
        <button className="touch-btn" onClick={() => press('KeyF')}>🔦</button>
        {snack && <button className="touch-btn" onClick={() => press('KeyG')}>😋</button>}
        <button className="touch-btn big" onClick={() => press('KeyE')}>E</button>
      </div>
    </div>
  );
}

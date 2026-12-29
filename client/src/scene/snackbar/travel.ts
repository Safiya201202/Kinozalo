import { useGame } from '../../state/store';
import { localPlayer } from '../../player/Player';

/** Eshikdan o'tish: ekran qorayadi, player ko'chiriladi, yana ochiladi. */
export function travel(to: { pos: readonly [number, number, number]; yaw: number }) {
  if (useGame.getState().fade) return;
  useGame.setState({ fade: true, dialog: null });
  setTimeout(() => {
    localPlayer.warp = to;
    useGame.setState({ atBar: to.pos[0] < -18 });
  }, 260);
  setTimeout(() => useGame.setState({ fade: false }), 480);
}

import { useGame } from '../state/store';
import { SNACKS } from '../scene/snackbar/places';

export function playDialogKey(code: string) {
  const n = Number(code.replace(/^(Digit|Numpad)/, ''));
  if (!useGame.getState().dialog || !(n >= 1 && n <= 5)) return;
  const item = SNACKS[n - 1];
  if (item) useGame.setState({ snack: { id: item.id, left: item.bites }, dialog: 'given' });
  else useGame.setState({ dialog: n === 4 ? 'chat' : null });
}

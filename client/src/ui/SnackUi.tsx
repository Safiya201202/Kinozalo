import { useEffect } from 'react';
import { useGame } from '../state/store';
import { SNACKS } from '../scene/snackbar/places';
import { playDialogKey } from './dialog';

/** Sotuvchi bilan suhbat oynasi (raqam tugmalari yoki bosish bilan tanlanadi). */
export function SellerDialog() {
  const dialog = useGame((s) => s.dialog);
  const snack = useGame((s) => s.snack);

  useEffect(() => {
    if (!dialog) return;
    const down = (e: KeyboardEvent) => playDialogKey(e.code);
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [dialog]);

  if (!dialog) return null;
  const text = {
    hello: 'Salom! Xush kelibsiz. Kino oldidan nima olasiz?',
    given: `Mana, ${SNACKS.find((s) => s.id === snack?.id)?.label.toLowerCase() ?? 'buyurtmangiz'}. Yoqimli ishtaha!`,
    chat: "Bugun zal juda shinam. Maslahatim: o'rta qatorlar - ekran eng yaxshi ko'rinadigan joy.",
  }[dialog];
  return (
    <div className="dialog">
      <strong>Dilnoza</strong>
      <p>{text}</p>
      {SNACKS.map((s, i) => (
        <button key={s.id} onClick={() => playDialogKey(`Digit${i + 1}`)}>
          {i + 1}. {s.icon} {s.label}
        </button>
      ))}
      <button onClick={() => playDialogKey('Digit4')}>4. Suhbatlashish</button>
      <button onClick={() => playDialogKey('Digit5')}>5. Xayr</button>
    </div>
  );
}

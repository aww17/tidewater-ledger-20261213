// Keyboard and pointer input in one place. Held keys steer (A/D arrows, mouse) and hold-to-reel
// (Space/left button); one-shot presses (cast, confirm, pause, mute, help, shop keys) are queued
// as tokens and drained by the loop, so a quick tap between frames is never lost.

export function createInput(canvas) {
  const held = { left: false, right: false, space: false, pointer: false };
  const press = [];
  const pointer = { x: 0, y: 0, inside: false, down: false };
  const toView = { scale: 1, x: 0, y: 0 };

  function mapPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    pointer.x = (px - toView.x) / toView.scale;
    pointer.y = (py - toView.y) / toView.scale;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.code === 'Space') event.preventDefault();
      return;
    }
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        held.left = true;
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        held.right = true;
        event.preventDefault();
        break;
      case 'Space':
      case 'Enter':
        held.space = true;
        press.push(event.code === 'Space' ? 'space' : 'confirm');
        event.preventDefault();
        break;
      case 'KeyP':
      case 'Escape':
        press.push('pause');
        event.preventDefault();
        break;
      case 'KeyM':
        press.push('mute');
        break;
      case 'KeyH':
      case 'Slash':
        press.push('help');
        event.preventDefault();
        break;
      case 'KeyB':
        press.push('shop');
        break;
      case 'KeyE':
        press.push('shop');
        break;
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Digit4':
      case 'Digit5':
      case 'Digit6':
      case 'Digit7':
      case 'Digit8':
      case 'Digit9':
        press.push(`digit:${event.code.slice(5)}`);
        break;
      case 'KeyR':
        press.push('restart');
        break;
      default:
        break;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') held.left = false;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') held.right = false;
    else if (event.code === 'Space' || event.code === 'Enter') held.space = false;
  });
  window.addEventListener('blur', () => {
    held.left = false;
    held.right = false;
    held.space = false;
    pointer.down = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    mapPointer(event);
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mapPointer(event);
    pointer.down = true;
    pointer.inside = true;
    press.push(event.button === 2 ? 'rightclick' : 'click');
    if (event.button === 0) held.pointer = true;
    event.preventDefault();
  });
  canvas.addEventListener('pointerup', (event) => {
    pointer.down = false;
    held.pointer = false;
    press.push('release');
    event.preventDefault();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    held,
    pointer,
    toView,
    steer() {
      return (held.right ? 1 : 0) - (held.left ? 1 : 0);
    },
    reeling() {
      return held.space || held.pointer;
    },
    take() {
      return press.splice(0, press.length);
    },
    peek() {
      return press.length > 0 ? press[0] : null;
    },
  };
}

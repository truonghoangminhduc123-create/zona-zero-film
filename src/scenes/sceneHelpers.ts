import type { CastMap, CharacterRig } from '../engine/types';

export function hideAllCast(cast: CastMap) {
  Object.values(cast).forEach((c) => {
    c.root.visible = false;
    c.anim.limp = false;
    c.anim.sonicActive = false;
    c.anim.lookTarget = null;
    c.anim.expression = 'neutral';
    c.anim.state = 'IDLE';
    c.anim.moveSpeed = 0;
    if (c.props.phone) c.props.phone.visible = false;
    if (c.props.tablet) c.props.tablet.visible = false;
    if (c.props.radio) c.props.radio.visible = false;
    if (c.props.pistol) c.props.pistol.visible = false;
    if (c.props.crowbar) c.props.crowbar.visible = false;
    if (c.props.muzzle) c.props.muzzle.intensity = 0;
    if (c.props.bandageWrap) c.props.bandageWrap.visible = false;
    if (c.props.gauzeRoll) c.props.gauzeRoll.visible = false;
  });
}

export function place(char: CharacterRig, x: number, z: number, yaw = 0, state = 'IDLE') {
  char.root.visible = true;
  char.root.position.set(x, 0, z);
  char.root.rotation.set(0, yaw, 0);
  char.anim.state = state;
  char.anim.moveSpeed = 0;
}

import * as THREE from 'three';

export interface LimbJoints {
  upperArm: THREE.Bone;
  forearm: THREE.Bone;
  hand?: THREE.Bone;
}

export interface LegJoints {
  thigh: THREE.Bone;
  shin: THREE.Bone;
  foot: THREE.Bone;
}

export interface EyeRig {
  group: THREE.Group;
  pupil: THREE.Mesh;
  lid: THREE.Mesh;
}

export interface CharacterAnimState {
  state: string;
  prevState: string;
  cyclePhase: number;
  lastStepHalf: number;
  blinkTimer: number;
  blinkProgress: number;
  expression: string;
  lookTarget: THREE.Vector3 | null;
  moveSpeed: number;
  limp: boolean;
  sonicActive: boolean;
  headLeadYaw?: number;
}

export interface CharacterProps {
  phone?: THREE.Group;
  tablet?: THREE.Group;
  radio?: THREE.Group;
  pistol?: THREE.Group;
  muzzle?: THREE.PointLight;
  crowbar?: THREE.Group;
  antidote?: THREE.Group;
  sonicAura?: THREE.Mesh;
  sonicAura2?: THREE.Mesh;
  bandageWrap?: THREE.Group;
  gauzeRoll?: THREE.Group;
}

export interface CharacterOptions {
  id: string;
  name?: string;
  scale?: number;
  broad?: boolean;
  female?: boolean;
  skin?: number;
  shirt?: number;
  coatColor?: number;
  collarColor?: number;
  pants?: number;
  shoes?: number;
  hair?: number;
  hairStyle?: 'swept' | 'spiky' | 'bob' | 'cap' | 'ragged' | 'cyber';
  longHair?: boolean;
  longSleeve?: boolean;
  hasCap?: boolean;
  hasFirstAidBag?: boolean;
  hasMedicalCoat?: boolean;
  isZombie?: boolean;
  isZ00?: boolean;
}

export interface CharacterRig {
  id: string;
  name: string;
  root: THREE.Group;
  skinnedMesh: THREE.SkinnedMesh;
  skelHelper: THREE.SkeletonHelper;
  bones: Record<string, THREE.Bone>;
  hips: THREE.Bone;
  spine: THREE.Bone;
  chest: THREE.Bone;
  neck: THREE.Bone;
  head: THREE.Bone;
  eyeL?: EyeRig;
  eyeR?: EyeRig;
  browL?: THREE.Mesh;
  browR?: THREE.Mesh;
  mouth?: THREE.Mesh;
  armL: LimbJoints;
  armR: LimbJoints;
  legL: LegJoints;
  legR: LegJoints;
  hipY: number;
  isZombie: boolean;
  isZ00: boolean;
  props: CharacterProps;
  anim: CharacterAnimState;
}

export type CastMap = Record<string, CharacterRig>;

export interface SceneSubtitle {
  0: number;
  1: number;
  2: string;
  3: string;
}

export interface DirectorContext {
  cast: CastMap;
  env: any;
  cam: any;
  audio: any;
  once: (key: string, fn: () => void) => void;
  showPhoneAlert: (header: string, body: string) => void;
  hidePhoneAlert: () => void;
}

export interface SceneDefinition {
  id: number;
  part: 1 | 2 | 3;
  partLabel: string;
  title: string;
  location: string;
  start: number;
  end: number;
  envId: string;
  ambience: string;
  subs: Array<[number, number, string, string]>;
  onEnter: (ctx: DirectorContext) => void;
  onUpdate: (ctx: DirectorContext, t: number, dt: number, globalTime: number) => void;
}

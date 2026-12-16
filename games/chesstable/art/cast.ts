import type { PieceSymbol as Role } from '../lib/chess.js'
// Dimensions, stride cadence in 24 Hz frames, and feet in local sprite coordinates.
// Heights refer to the helmet base. Positive y goes down.
export const cast = {
  p: { name: 'Pawn', step: 8, span: 8, hip: 10, shoulder: 16, chin: 19, stance: 4, spread: 8, tilt: 1 },
  n: { name: 'Knight', step: 6, span: 11, hip: 13, shoulder: 21, chin: 23, stance: 6, spread: 10, tilt: 2 },
  b: { name: 'Bishop', step: 9, span: 10, hip: 11, shoulder: 20, chin: 22, stance: 3, spread: 9, tilt: 0 },
  r: { name: 'Rook', step: 10, span: 9, hip: 10, shoulder: 19, chin: 20, stance: 6, spread: 12, tilt: 1 },
  q: { name: 'Queen', step: 8, span: 11, hip: 12, shoulder: 22, chin: 23, stance: 4, spread: 9, tilt: 1 },
  k: { name: 'King', step: 10, span: 9, hip: 11, shoulder: 21, chin: 22, stance: 5, spread: 11, tilt: 0 },
} satisfies Record<Role, unknown>
export const roles = Object.keys(cast) as Role[]
export const anchor = { x: 40, y: 62, w: 81, h: 72 }
export type Gesture =
  | 'idle'
  | 'look'
  | 'jump'
  | 'brace'
  | 'offer'
  | 'point'
  | 'lift'
  | 'bow'
  | 'squat'
  | 'puff'
  | 'fall'
  | 'shrug'
  | 'dash'
  | 'wave'
  | 'salute'
  | 'hide'
  | 'lean'
  | 'reach'
export type Pose = {
  face: number
  back: boolean
  gesture: Gesture
  action: number
  walk: number
  lift: number
  feet: [number, number, number, number]
  sink: number
  flip: number
  blink?: boolean
}
export function idle(white: boolean, face = 1): Pose {
  return {
    face,
    back: white,
    gesture: 'idle',
    action: 0,
    walk: 0,
    lift: 0,
    feet: [0, 0, 0, 0],
    sink: 0,
    flip: 0,
  }
}

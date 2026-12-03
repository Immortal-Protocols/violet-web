// The four machines the kernel is used in, each a line drawing (see drawings.js for the pens and the sheet).
import { drone } from './drawings.js';
import { guard } from './machine-guard.js';
import { sat } from './machine-sat.js';
import { arm } from './machine-arm.js';
export const DRAW = { heli: drone, drone, guard, sat, arm };

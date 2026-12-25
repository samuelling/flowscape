// Something in the Walls: made for FlowScape
import { studio } from '../studio/score.js';
import * as piece from './compose.js';
export const walls = (ctx, out, opts) => studio(ctx, out, piece, import.meta.url, opts);

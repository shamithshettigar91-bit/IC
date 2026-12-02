import type { ExplanationMap } from '../../types';
import { unit1 } from './unit1';
import { unit2 } from './unit2';
import { unit3 } from './unit3';
import { unit4 } from './unit4';
import { unit5 } from './unit5';

export const explanations: ExplanationMap = { ...unit1, ...unit2, ...unit3, ...unit4, ...unit5 };

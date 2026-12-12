import {head} from './head.mjs';
import {horns,hair} from './hair.mjs';
import {bodyAndGown} from './body.mjs';
import {dress} from './silk.mjs';
import {wings,tail} from './dragon.mjs';
import {save} from './bake.mjs';
head();hair();horns();bodyAndGown();dress();wings();tail();
save(Number(process.argv[2]??144));


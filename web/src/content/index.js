import basics from './t1-basics.js';
import python from './t2-python.js';
import python2 from './t2-python2.js';
import python3 from './t2-python3.js';
import pyeng from './t2-pyeng.js';
import pyprojects from './t2-pyprojects.js';
import pyexer from './t2-pyexer.js';
import web from './t3-web.js';
import web2 from './t3-web2.js';
import ai from './t4-ai.js';
import ai2 from './t4-ai2.js';
import robots from './t5-robots.js';
import robots2 from './t5-robots2.js';
import servers from './t6-servers.js';
import servers2 from './t6-servers2.js';
import bots from './t7-bots.js';
import bots2 from './t7-bots2.js';
import { attachDiagrams } from './diagrams.js';

attachDiagrams([basics, python, python2, python3, pyeng, pyprojects, pyexer, web, web2, ai, ai2, robots, robots2, servers, servers2, bots, bots2]);

export const TRACKS = [basics, python, python2, python3, pyeng, pyprojects, pyexer, web, web2, ai, ai2, robots, robots2, servers, servers2, bots, bots2];

export const LEVELS = [
  [0, 'مبتدئ'],
  [50, 'متعلم نشيط'],
  [150, 'مبرمج ناشئ'],
  [300, 'مبرمج'],
  [500, 'محترف'],
  [800, 'أسطورة البرمجة'],
];

export const APPTAG = 'من الصفر للاحتراف: برمجة، بايثون، ويب، ذكاء اصطناعي، روبوتات، سيرفرات، وبوتات.';

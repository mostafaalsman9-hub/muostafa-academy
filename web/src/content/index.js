import basics from './t1-basics.js';
import python from './t2-python.js';
import web from './t3-web.js';
import ai from './t4-ai.js';
import robots from './t5-robots.js';
import servers from './t6-servers.js';
import bots from './t7-bots.js';

export const TRACKS = [basics, python, web, ai, robots, servers, bots];

export const LEVELS = [
  [0, 'مبتدئ'],
  [50, 'متعلم نشيط'],
  [150, 'مبرمج ناشئ'],
  [300, 'مبرمج'],
  [500, 'محترف'],
  [800, 'أسطورة البرمجة'],
];

export const APPTAG = 'من الصفر للاحتراف: برمجة، بايثون، ويب، ذكاء اصطناعي، روبوتات، سيرفرات، وبوتات.';

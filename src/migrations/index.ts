import * as migration_20261203_153211_initial_schema from './20261203_153211_initial_schema';
import * as migration_20261204_002246_add_ai_routing from './20261204_002246_add_ai_routing';

export const migrations = [
  {
    up: migration_20261203_153211_initial_schema.up,
    down: migration_20261203_153211_initial_schema.down,
    name: '20261203_153211_initial_schema',
  },
  {
    up: migration_20261204_002246_add_ai_routing.up,
    down: migration_20261204_002246_add_ai_routing.down,
    name: '20261204_002246_add_ai_routing'
  },
];

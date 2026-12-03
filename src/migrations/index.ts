import * as migration_20261203_153211_initial_schema from './20261203_153211_initial_schema';

export const migrations = [
  {
    up: migration_20261203_153211_initial_schema.up,
    down: migration_20261203_153211_initial_schema.down,
    name: '20261203_153211_initial_schema'
  },
];

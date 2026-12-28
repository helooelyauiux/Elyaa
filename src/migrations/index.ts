import * as migration_20261222_072323_initial from './20261222_072323_initial';
import * as migration_20261223_143005_memory_photo from './20261223_143005_memory_photo';

export const migrations = [
  {
    up: migration_20261222_072323_initial.up,
    down: migration_20261222_072323_initial.down,
    name: '20261222_072323_initial',
  },
  {
    up: migration_20261223_143005_memory_photo.up,
    down: migration_20261223_143005_memory_photo.down,
    name: '20261223_143005_memory_photo'
  },
];

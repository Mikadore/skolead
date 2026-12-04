import * as migration_20261203_153211_initial_schema from './20261203_153211_initial_schema';
import * as migration_20261204_002246_add_ai_routing from './20261204_002246_add_ai_routing';
import * as migration_20261204_002844_knowledge_base from './20261204_002844_knowledge_base';
import * as migration_20261204_030839_add_article_search_keywords from './20261204_030839_add_article_search_keywords';
import * as migration_20261204_031712_knowledge_base_metadata from './20261204_031712_knowledge_base_metadata';
import * as migration_20261204_064509_add_lessons from './20261204_064509_add_lessons';

export const migrations = [
  {
    up: migration_20261203_153211_initial_schema.up,
    down: migration_20261203_153211_initial_schema.down,
    name: '20261203_153211_initial_schema',
  },
  {
    up: migration_20261204_002246_add_ai_routing.up,
    down: migration_20261204_002246_add_ai_routing.down,
    name: '20261204_002246_add_ai_routing',
  },
  {
    up: migration_20261204_002844_knowledge_base.up,
    down: migration_20261204_002844_knowledge_base.down,
    name: '20261204_002844_knowledge_base',
  },
  {
    up: migration_20261204_030839_add_article_search_keywords.up,
    down: migration_20261204_030839_add_article_search_keywords.down,
    name: '20261204_030839_add_article_search_keywords',
  },
  {
    up: migration_20261204_031712_knowledge_base_metadata.up,
    down: migration_20261204_031712_knowledge_base_metadata.down,
    name: '20261204_031712_knowledge_base_metadata',
  },
  {
    up: migration_20261204_064509_add_lessons.up,
    down: migration_20261204_064509_add_lessons.down,
    name: '20261204_064509_add_lessons',
  },
];

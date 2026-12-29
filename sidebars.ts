import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';
import data from './.generated/library.json';
import type { Topic } from './src/core/model';

type Category = { type: 'category'; key: string; label: string; items: Entry[] };
type Entry = string | Category;
function sidebar(topic: Topic) {
  const entries: Entry[] = [];
  const categories = new Map<string, Category>();
  for (const group of topic.groups) {
    let items = entries;
    for (const segment of group.segments) {
      let category = categories.get(segment.id);
      if (!category) {
        category = { type: 'category', key: segment.key, label: segment.title, items: [] };
        categories.set(segment.id, category);
        items.push(category);
      }
      items = category.items;
    }
    items.push(...group.ids);
  }
  return entries;
}
const topics: Topic[] = data.libraries.en.topics;
const sidebars: SidebarsConfig = Object.fromEntries(topics.map((topic) => [topic.id, sidebar(topic)]));
export default sidebars;

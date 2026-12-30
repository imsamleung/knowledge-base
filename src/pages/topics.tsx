import { useLanguage, useLibrary } from '../useLibrary';
import { Page, Empty, More } from '../ui/Shared';
import { TopicCard } from '../directory/TopicCard';
import { useList, NoMatch, Filter } from '../directory/useList';
import { matchesFilter } from '../core/search';
import { isQuick, topicSize } from '../core/model';
import useBrokenLinks from '@docusaurus/useBrokenLinks';

export default function Topics() {
  const ui = useLanguage();
  const { topics, notes, byId } = useLibrary();
  const state = useList();
  useBrokenLinks().collectAnchor('references');
  const filtered = topics.flatMap((topic) => {
    const matches = matchesFilter(topic.title + ' ' + topic.summary, state.term);
    const groups = topic.groups.flatMap((group) => {
      const ids = group.ids.filter((id) => !state.quick || isQuick(byId.get(id)!));
      return ids.length && (matches || matchesFilter(group.title, state.term))
        ? [{ ...group, ids }]
        : [];
    });
    return groups.length ? [{ ...topic, groups }] : [];
  });
  const filterableEntries =
    topics.length + topics.flatMap((topic) => topic.groups.filter((group) => group.id)).length;
  const visibleNotes = filtered.reduce((n, topic) => n + topicSize(topic), 0);
  return (
    <Page
      title={state.quick ? ui.quick : ui.allTopics}
      actions={
        state.quick ? (
          <More href="/topics/">{ui.allTopics}</More>
        ) : notes.some((n) => n.tags.length) ? (
          <More href="/docs/tags/">{ui.t('Tags', '標籤', '标签')}</More>
        ) : null
      }
    >
      <div id="references" />
      {!topics.length ? (
        <Empty />
      ) : (
        <>
          <Filter
            state={state}
            total={filterableEntries}
            count={ui.topicCount(filtered.length) + ' · ' + ui.noteCount(visibleNotes)}
          />
          {filtered.length ? (
            <div className="topic-grid expanded">
              {filtered.map((topic) => (
                <TopicCard expanded quick={state.quick} key={topic.id} topic={topic} />
              ))}
            </div>
          ) : (
            <NoMatch state={state} />
          )}
        </>
      )}
    </Page>
  );
}

import Link from '@docusaurus/Link';
import { groupLink, topicPath, type Topic } from '../core/model';
import { useLanguage } from '../useLibrary';
import { Icon, topicIcon } from '../ui/Icon';

export function TopicCard({
  topic,
  expanded = false,
  quick = false,
}: {
  topic: Topic;
  expanded?: boolean;
  quick?: boolean;
}) {
  const { t } = useLanguage();
  const href = topicPath(topic.id);
  const size = topic.groups.reduce((total, g) => total + g.ids.length, 0);
  const Heading = expanded ? 'h2' : 'h3';
  return (
    <section className="topic-card" data-icon={topic.icon}>
      <Link className="topic-title" to={href + (quick ? '#references' : '')}>
        <div>
          <span className="topic-icon">
            <Icon name={topicIcon(topic.icon)} size={22} />
          </span>
          <Heading>{topic.title}</Heading>
          <span
            className="topic-count"
            aria-label={t(size + ' notes', size + ' 篇筆記', size + ' 篇笔记')}
          >
            {size}
          </span>
          <Icon name="arrow" size={17} />
        </div>
        {topic.summary && <p>{topic.summary}</p>}
      </Link>
      {expanded && (
        <div className="topic-sections">
          {topic.groups
            .filter((group) => group.id)
            .map((group) => (
              <Link
                key={group.id}
                to={
                  href +
                  (quick
                    ? '?category=' + encodeURIComponent(group.id) + '#references'
                    : '#' + groupLink(topic.id, group.id))
                }
              >
                <span>{group.title}</span>
                <small>{group.ids.length}</small>
                <Icon name="right" size={15} />
              </Link>
            ))}
        </div>
      )}
    </section>
  );
}

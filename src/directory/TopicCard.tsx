import Link from '@docusaurus/Link';
import { groupLink, topicPath, topicSize, type Topic } from '../core/model';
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
  const { noteCount } = useLanguage();
  const href = topicPath(topic.id);
  const size = topicSize(topic);
  const Heading = expanded ? 'h2' : 'h3';
  return (
    <section className="topic-card" data-icon={topic.icon}>
      <Link className="topic-title" to={href + (quick ? '#references' : '')}>
        <div>
          <span className="topic-icon">
            <Icon name={topicIcon(topic.icon)} size={22} />
          </span>
          <Heading>{topic.title}</Heading>
          <span className="topic-count" aria-label={noteCount(size)}>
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

import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import { useLanguage, useLibrary } from '../useLibrary';
import { TopicCard } from '../directory/TopicCard';
import { Empty, More, Label } from '../ui/Shared';
import { Icon } from '../ui/Icon';
import { Find } from '../search/Find';
import { useSession } from '../reading/Session';
import { isQuick, type Note } from '../core/model';

function Preview({
  title,
  notes,
  href,
  icon,
}: {
  title: string;
  notes: Note[];
  href: string;
  icon: 'book' | 'bookmark';
}) {
  if (!notes.length) return null;
  return (
    <section className="home-links">
      <h2>
        <Icon name={icon} />
        <More href={href}>{title}</More>
      </h2>
      {notes.slice(0, 3).map((note) => (
        <Link key={note.id} to={note.href}>
          <Icon name="note" size={16} />
          <Label note={note} />
        </Link>
      ))}
    </section>
  );
}

export default function Home() {
  const ui = useLanguage();
  const { topics, notes, byId } = useLibrary();
  const { data } = useSession();
  useBrokenLinks().collectAnchor('search');
  const recent = data.history.map((id) => byId.get(id)).find(Boolean);
  const saved = data.bookmarks.map((id) => byId.get(id)).filter((note): note is Note => !!note);
  const references = notes.filter(isQuick);
  const firstByTopic = new Map<string, Note>();
  for (const note of references) if (!firstByTopic.has(note.topic)) firstByTopic.set(note.topic, note);
  const quick = Array.from(new Set([...firstByTopic.values(), ...references]));
  const [title, accent] = ui.copy.heading;
  return (
    <Layout title={title + accent} description={ui.copy.description}>
      <main className="shell home">
        <header className="hero-search">
          <h1>
            {title}
            <span>{accent}</span>
          </h1>
          <Find />
          {recent && (
            <div className="recent">
              <Link to="/history/">
                <Icon name="history" size={16} />
                {ui.history}
              </Link>
              <Link to={recent.href}>
                <Label note={recent} />
                <Icon name="arrow" size={16} />
              </Link>
            </div>
          )}
        </header>
        <section>
          <div className="browse-heading">
            <h2>{ui.t('Browse by topic', '按主題瀏覽', '按主题浏览')}</h2>
            <More href="/topics/">{ui.allTopics}</More>
          </div>
          {topics.length ? (
            <div className="topic-grid">
              {topics.slice(0, 6).map((topic) => (
                <TopicCard key={topic.id} topic={topic} />
              ))}
            </div>
          ) : (
            <Empty />
          )}
        </section>
        {!!(saved.length || quick.length) && (
          <div className="home-extras">
            <Preview icon="bookmark" title={ui.bookmarks} notes={saved} href="/bookmarks/" />
            <Preview icon="book" title={ui.quick} notes={quick} href="/topics/#references" />
          </div>
        )}
      </main>
    </Layout>
  );
}

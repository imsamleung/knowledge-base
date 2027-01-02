import { useEffect, useState } from 'react';
import { groupLink, type Topic } from '../core/model';

// Keep a clicked section current when the page is too short to scroll it to the top.
export function useCurrentGroup(topic: Topic, enabled: boolean) {
  const [current, setCurrent] = useState('');
  useEffect(() => {
    if (!enabled) return;
    const groups = topic.groups
      .map((g) => document.getElementById(groupLink(topic.id, g.id)))
      .filter((node): node is HTMLElement => !!node);
    const bar = document.querySelector('.navbar');
    let frame = 0;
    function update() {
      frame = 0;
      const edge = (bar?.getBoundingClientRect().bottom ?? 0) + 16;
      const target = groups.find((node) => '#' + node.id === location.hash);
      const top = target?.getBoundingClientRect().top;
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      let group = groups[0];
      if (target && top !== undefined && top >= edge - 32 && (bottom || top <= edge + 16)) {
        group = target;
      } else if (bottom && window.scrollY > 0) {
        group = groups[groups.length - 1];
      } else {
        for (const node of groups) {
          if (node.getBoundingClientRect().top > edge) break;
          group = node;
        }
      }
      setCurrent(group?.id ?? '');
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('hashchange', schedule);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('hashchange', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [enabled, topic]);
  return current;
}

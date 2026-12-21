import type { TopicVideo } from "./videos";

// Keep curated remasters first and preserve unaffected remote publications.
export function mergeVideoFeed(curated: readonly TopicVideo[], remote: readonly TopicVideo[]) {
  const seen = new Set<string>();
  return [...curated, ...remote].filter(({ topicId }) => {
    if (seen.has(topicId)) return false;
    seen.add(topicId);
    return true;
  });
}

import manifest from "../../data/editorial-videos.json";
import type { TopicVideo } from "./videos";

export const editorialVideos: TopicVideo[] = manifest.map((episode) => {
  const watchUrl = `${import.meta.env.BASE_URL}watch/${episode.topicId}/`;
  return {
    topicId: episode.topicId,
    title: episode.title,
    category: episode.category,
    generated: false,
    duration: 59,
    url: `${watchUrl}${episode.file}`,
    poster: `${watchUrl}${episode.poster}`,
    watchUrl,
    script: episode.transcript.join("\n\n"),
    captions: "", // Editorial clips have synchronized, center-positioned captions in the master.
  };
});
export const editorialVideosByTopic = new Map(editorialVideos.map((v) => [v.topicId, v]));
for (const [index, episode] of manifest.entries()) {
  if ("relatedTopicId" in episode && typeof episode.relatedTopicId === "string" && !editorialVideosByTopic.has(episode.relatedTopicId)) {
    editorialVideosByTopic.set(episode.relatedTopicId, editorialVideos[index]);
  }
}

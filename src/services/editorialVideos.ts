import type { TopicVideo } from "./videos";
import transcript from "../../public/watch/rag/captions.vtt?raw";

const watchUrl = `${import.meta.env.BASE_URL}watch/rag/`;
export const ragExplainer: TopicVideo = {
  topicId: "rag",
  title: "RAG in 60 seconds",
  category: "AI Models & Assistants",
  generated: false,
  duration: 59,
  url: `${watchUrl}rag-v1.mp4`,
  poster: `${watchUrl}poster.jpg`,
  watchUrl,
  script: transcript.split("\n").filter((line) => line && line !== "WEBVTT" && !line.includes(" --> ")).join(" "),
  captions: "", // The mastered clip already carries high-contrast captions.
};

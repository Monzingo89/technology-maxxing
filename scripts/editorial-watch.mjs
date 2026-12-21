import fs from "node:fs";
import path from "node:path";
const safeId = /^[a-z0-9_]+$/;
const safeAsset = /^[a-z0-9-]+\.(mp4|jpg|vtt)$/;
const escape = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export function buildEditorialWatch({ episodes, out, site, knownIds }) {
  const routes = [];
  const ids = new Set();
  const root = new URL(site);
  const html = fs.readFileSync(new URL("./watch-template.html", import.meta.url), "utf8");
  for (const episode of episodes) {
    const {topicId, title, file, poster, captionsFile, description, transcript, reference, relatedTopicId} = episode;
    if (!safeId.test(topicId) || ids.has(topicId) || !knownIds.has(topicId)) throw Error(`Invalid editorial topic: ${topicId}`);
    ids.add(topicId);
    if (relatedTopicId && (!safeId.test(relatedTopicId) || !knownIds.has(relatedTopicId) || relatedTopicId === topicId))
      throw Error(`Invalid related editorial topic for ${topicId}`);
    const route = `watch/${topicId}/`;
    const folder = path.join(out, route);
    const assets = [[file, ".mp4"], [poster, ".jpg"], [captionsFile, ".vtt"]];
    for (const [asset, ext] of assets)
      if (!safeAsset.test(asset) || !asset.endsWith(ext) || !fs.existsSync(path.join(folder, asset)))
        throw Error(`Missing or unsafe editorial asset for ${topicId}: ${asset}`);
    if (!title.endsWith(" in 60 seconds") || !description || transcript.length !== 2 || transcript.some((x) => !x))
      throw Error(`Incomplete 30/29 editorial script for ${topicId}`);
    const referenceUrl = new URL(reference);
    if (referenceUrl.protocol !== "https:") throw Error(`Invalid editorial reference for ${topicId}`);
    const page = html.replace(/\{\{([A-Z_]+)\}\}/g, (_all,k) => escape({
      TITLE: title, DESCRIPTION:description, CANONICAL:new URL(route,root).href,
      POSTER_URL:new URL(route+poster,root).href, POSTER:poster, MEDIA:file,
      TECH:transcript[0], METAPHOR:transcript[1], REFERENCE:referenceUrl.href,
      TOPIC_ID:topicId, CAPTIONS:captionsFile,
    }[k] ?? "")).replace("<!-- RELATED_TOPIC -->",
      relatedTopicId ? `<a href="/learn/${relatedTopicId}/">Explore the companion topic</a>` : "");

    fs.writeFileSync(path.join(folder,"index.html"),page);
    routes.push(route);
  }
  return routes;
}

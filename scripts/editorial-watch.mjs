import fs from "node:fs";
import path from "node:path";

const safeId = /^[a-z0-9_]+$/;
const safeAsset = /^[a-z0-9-]+\.(mp4|jpg|vtt)$/;
const escape = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const jsonLd = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
const durationSeconds = 59;

export function buildEditorialWatch({ episodes, out, site, knownIds }) {
  const routes = [];
  const ids = new Set();
  const entries = [];
  const root = new URL(site);
  const absolute = (route) => new URL(route, root).href;
  const html = fs.readFileSync(new URL("./watch-template.html", import.meta.url), "utf8");
  const hub = absolute("videos/");
  for (const episode of episodes) {
    const {topicId, title, file, poster, captionsFile, description, transcript, reference, relatedTopicId, publishedOn} = episode;
    if (!safeId.test(topicId) || ids.has(topicId) || !knownIds.has(topicId)) throw Error(`Invalid editorial topic: ${topicId}`);
    ids.add(topicId);
    if (relatedTopicId && (!safeId.test(relatedTopicId) || !knownIds.has(relatedTopicId) || relatedTopicId === topicId))
      throw Error(`Invalid related editorial topic for ${topicId}`);
    const route = `watch/${topicId}/`;
    const folder = path.join(out, route);
    for (const [asset, ext] of [[file, ".mp4"], [poster, ".jpg"], [captionsFile, ".vtt"]])
      if (!safeAsset.test(asset) || !asset.endsWith(ext) || !fs.existsSync(path.join(folder, asset)))
        throw Error(`Missing or unsafe editorial asset for ${topicId}: ${asset}`);
    if (!title.endsWith(" in 60 seconds") || title.length > 100 || !description || description.length > 2048 ||
        transcript.length !== 2 || transcript.some((x) => !x))
      throw Error(`Incomplete 30/29 editorial script for ${topicId}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(publishedOn) ||
        Number.isNaN(Date.parse(publishedOn)) || new Date(publishedOn).toISOString().slice(0,10) !== publishedOn)
      throw Error(`Use the verified first public date for editorial asset ${topicId}`);
    const referenceUrl = new URL(reference);
    if (referenceUrl.protocol !== "https:") throw Error(`Invalid editorial reference for ${topicId}`);
    const watchUrl = absolute(route);
    const thumbnailUrl = absolute(route + poster);
    const contentUrl = absolute(route + file);
    const structured = {
      "@context": "https://schema.org", "@type": "VideoObject", "@id": watchUrl + "#video",
      name: title, description, thumbnailUrl: [thumbnailUrl], uploadDate: publishedOn,
      duration: "PT59S", inLanguage: "en", contentUrl, url: watchUrl, isAccessibleForFree: true,
    };
    const page = html.replace(/\{\{([A-Z_]+)\}\}/g, (_all,k) => escape({
      TITLE:title, DESCRIPTION:description, CANONICAL:watchUrl, POSTER_URL:thumbnailUrl,
      POSTER:poster, MEDIA:file, MEDIA_URL:contentUrl, HUB:new URL(hub).pathname,
      TECH:transcript[0], METAPHOR:transcript[1], REFERENCE:referenceUrl.href,
      TOPIC_URL:new URL(absolute(`learn/${topicId}/`)).pathname, CAPTIONS:captionsFile,
    }[k] ?? "")).replace("<!-- RELATED_TOPIC -->",
      relatedTopicId ? `<a href="${escape(new URL(absolute(`learn/${relatedTopicId}/`)).pathname)}">Explore the companion topic</a>` : "")
      .replace("<!-- VIDEO_JSON_LD -->", () => `<script type="application/ld+json">${jsonLd(structured)}</script>`);
    fs.writeFileSync(path.join(folder,"index.html"),page);
    routes.push(route);
    entries.push({ title, description, watchUrl, thumbnailUrl, contentUrl, publishedOn });
  }
  fs.mkdirSync(path.join(out, "videos"), { recursive: true });
  const hubTitle = "Technology in 60 Seconds | Technology Maxxing";
  const hubDescription = "Free, captioned videos about AI and software, with a technical explanation followed by an everyday analogy. Every clip has a transcript and sources.";
  const cards = entries.map(e => `<li><a href="${escape(new URL(e.watchUrl).pathname)}"><img src="${escape(new URL(e.thumbnailUrl).pathname)}" width="90" height="160" alt="" loading="lazy"><span><strong>${escape(e.title)}</strong><small>59 sec · Captions and transcript</small><span>${escape(e.description)}</span></span></a></li>`).join("\n");
  fs.writeFileSync(path.join(out,"videos","index.html"),`<!doctype html>
<html lang="en" data-tech-page="videos"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${hubTitle}</title><meta name="description" content="${escape(hubDescription)}">
<link rel="canonical" href="${escape(hub)}"><meta property="og:type" content="website">
<meta property="og:title" content="${hubTitle}"><meta property="og:description" content="${escape(hubDescription)}">
<meta property="og:url" content="${escape(hub)}"><meta name="theme-color" content="#09121e">
<style>
:root{color-scheme:dark;font:16px/1.55 system-ui,sans-serif;background:#09121e;color:#f8fbff}*{box-sizing:border-box}
body{margin:0}main{max-width:880px;margin:auto;padding:24px 16px 56px}a{color:#7fffd8}nav{display:flex;gap:20px;flex-wrap:wrap}
h1{font-size:clamp(2.2rem,8vw,4.3rem);letter-spacing:-.055em;line-height:1.05;margin:18px 0 10px}p,small{color:#afc2d4}
ul{list-style:none;padding:0;margin:24px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:14px}
li a{display:grid;grid-template-columns:76px minmax(0,1fr);gap:12px;padding:12px;background:#122135;border:1px solid #29405b;border-radius:14px;height:100%;text-decoration:none}
li a img{display:block;width:76px;height:auto;border-radius:8px;background:#09121e}li a span{display:block}strong{line-height:1.2}small{display:block;margin:3px 0 6px}li a span span{font-size:.88rem;color:#edf4fb}
</style><link rel="stylesheet" href="/tech-theme.css"><script src="/tech-theme.js"></script></head><body><main><nav aria-label="Technology Maxxing"><a href="${escape(root.pathname)}#videos">Swipeable feed</a><a href="${escape(new URL(absolute("learn/")).pathname)}">Knowledge library</a><button type="button" class="tech-theme-toggle" aria-label="Switch to dark mode" aria-pressed="false"><span aria-hidden="true" class="tech-theme-icon">◐</span><span class="tech-theme-label">Dark</span></button></nav>
<h1>Technology in 60 seconds</h1><p>${escape(hubDescription)}</p><ul aria-label="Video lessons">${cards}</ul></main></body></html>\n`);
  fs.writeFileSync(path.join(out,"video-sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${entries.map(e=>`<url><loc>${escape(e.watchUrl)}</loc><video:video><video:thumbnail_loc>${escape(e.thumbnailUrl)}</video:thumbnail_loc><video:title>${escape(e.title)}</video:title><video:description>${escape(e.description)}</video:description><video:content_loc>${escape(e.contentUrl)}</video:content_loc><video:duration>${durationSeconds}</video:duration><video:publication_date>${e.publishedOn}</video:publication_date></video:video></url>`).join("\n")}\n</urlset>\n`);
  return ["videos/", ...routes];
}

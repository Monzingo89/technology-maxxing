export const PROGRESS_KEY = "techmaxxing:ai-daily-progress:v1";
const REMOTE_FEED = "https://raw.githubusercontent.com/Monzingo89/technology-maxxing/main/public/ai-daily/briefings.json";
export function safeURL(value) {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; } catch { return null; }
}
export function validateFeed(value) {
  if (!value || value.schemaVersion !== 1 || !Array.isArray(value.briefings) || !value.briefings.length) throw new Error("Invalid briefing feed.");
  const ids = new Set();
  for (const briefing of value.briefings) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(briefing.date) || ids.has(briefing.date) || typeof briefing.summary !== "string" || !Array.isArray(briefing.updates) || briefing.updates.length > 7) throw new Error("Invalid briefing.");
    ids.add(briefing.date);
    const updates = new Set();
    for (const update of briefing.updates) {
      if (!/^[a-z0-9-]{1,120}$/.test(update.id) || updates.has(update.id) || !["TRY", "WATCH", "ACT NOW"].includes(update.action) || !["title", "whatChanged", "whyItMatters", "availability", "cost"].every(key => typeof update[key] === "string" && update[key].length <= 5000) || !Array.isArray(update.sources) || !update.sources.length || !update.sources.every(s => typeof s.label === "string" && safeURL(s.url))) throw new Error("Invalid update.");
      updates.add(update.id);
      const task = update.experiment;
      if (task && (!/^[a-z0-9-]{1,120}$/.test(task.id) || typeof task.title !== "string" || !Number.isInteger(task.minutes) || task.minutes < 1 || !Array.isArray(task.steps) || !task.steps.length || !task.steps.every(s => typeof s === "string" && s.length <= 5000))) throw new Error("Invalid experiment.");
    }
  }
  return value;
}
export function validateProgress(value) {
  if (!value || value.schemaVersion !== 1 || !value.items || typeof value.items !== "object" || Array.isArray(value.items)) throw new Error("Choose an AI Daily progress export.");
  const items = Object.create(null);
  for (const [id, item] of Object.entries(value.items)) {
    if (!/^[a-z0-9-]{1,120}$/.test(id) || !item || typeof item.done !== "boolean" || typeof item.note !== "string" || item.note.length > 10000) throw new Error("Invalid progress entry.");
    items[id] = { done: item.done, note: item.note, updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : "" };
  }
  return { schemaVersion: 1, items };
}
export function experimentsIn(feed) {
  const tasks = new Map();
  for (const briefing of [...feed.briefings].sort((a,b) => a.date.localeCompare(b.date))) for (const update of briefing.updates) if (update.experiment) tasks.set(update.experiment.id, { ...update.experiment, date: briefing.date, source: update.sources[0] });
  return [...tasks.values()].sort((a,b) => b.date.localeCompare(a.date));
}

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const element = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };
  let feed = null, filter = "todo", search = "", busy = false;
  let progress = { schemaVersion: 1, items: Object.create(null) };
  try { const saved = localStorage.getItem(PROGRESS_KEY); if (saved) progress = validateProgress(JSON.parse(saved)); } catch { $("save-status").textContent = "Saved progress could not be loaded. Changes will be kept here; export a backup before leaving."; }
  function save() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); $("save-status").textContent = "Saved in this browser. Export progress to move checkmarks and notes to another device."; }
    catch { $("save-status").textContent = "Browser storage is unavailable or full. Export your progress before leaving this page."; }
  }
  function sourceLink(source) { const link = element("a", source.label); link.href = safeURL(source.url); link.target = "_blank"; link.rel = "noopener noreferrer"; return link; }
  function renderTasks() {
    if (!feed) return;
    const tasks = experimentsIn(feed), completed = tasks.filter(t => progress.items[t.id]?.done).length;
    $("completed-count").textContent = `${completed} completed`;
    $("progress").max = Math.max(tasks.length,1); $("progress").value = completed;
    $("progress-caption").textContent = `${tasks.length - completed} to try · ${tasks.length} experiments collected`;
    const visible = tasks.filter(t => (filter === "all" || (filter === "done") === !!progress.items[t.id]?.done) && `${t.title} ${t.steps.join(" ")}`.toLowerCase().includes(search));
    const list = $("experiments"); list.replaceChildren();
    if (!visible.length) list.append(element("p", search ? "No experiments match your search." : filter === "done" ? "Your completed experiments will appear here." : "You're caught up. New experiments will appear with future briefings.", "empty"));
    for (const task of visible) {
      const done = !!progress.items[task.id]?.done;
      const card = element("article", undefined, `experiment${done ? " done" : ""}`), heading = element("div", undefined, "experiment-heading");
      const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.id = `task-${task.id}`; checkbox.checked = done;
      const label = element("label", task.title); label.htmlFor = checkbox.id;
      checkbox.addEventListener("change", () => { progress.items[task.id] = { done: checkbox.checked, note: progress.items[task.id]?.note || "", updatedAt: new Date().toISOString() }; save(); renderTasks(); });
      heading.append(checkbox,label); card.append(heading,element("p", `${task.date} · About ${task.minutes} min${done ? " · Completed" : ""}`, "meta"));
      const steps = element("ol"); for (const step of task.steps) steps.append(element("li",step)); card.append(steps);
      const link = sourceLink(task.source); link.className = "source"; card.append(link);
      const details = element("details"), summary = element("summary", "Your notes"), noteLabel = element("label", "What did you learn?");
      const notes = document.createElement("textarea"); notes.id = `notes-${task.id}`; notes.maxLength = 10000; notes.value = progress.items[task.id]?.note || ""; noteLabel.htmlFor = notes.id;
      notes.addEventListener("input", () => { progress.items[task.id] = { done: !!progress.items[task.id]?.done, note: notes.value, updatedAt: new Date().toISOString() }; save(); });
      details.append(summary,noteLabel,notes); card.append(details); list.append(card);
    }
  }
  function renderBriefing() {
    const briefing = feed?.briefings.find(b => b.date === $("briefing-date").value); if (!briefing) return;
    $("briefing-summary").textContent = briefing.summary;
    const list = $("updates"); list.replaceChildren();
    for (const update of briefing.updates) {
      const card = element("article", undefined, "news"); card.append(element("span",update.action,"tag"),element("h3",update.title),element("p",update.whatChanged));
      for (const [label, text] of [["Why it matters",update.whyItMatters],["Availability",update.availability],["Cost",update.cost]]) { const p = element("p"); p.append(element("strong",`${label}: `),document.createTextNode(text)); card.append(p); }
      const sources = element("div",undefined,"sources"); for (const source of update.sources) sources.append(sourceLink(source)); card.append(sources); list.append(card);
    }
  }
  async function fetchFeed(url) {
    const response = await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error("Feed unavailable");
    const text = await response.text(); if (text.length > 5_000_000) throw new Error("Feed too large");
    return validateFeed(JSON.parse(text));
  }
  async function refresh() {
    if (busy) return; busy = true; $("refresh").disabled = true;
    const results = await Promise.allSettled([fetchFeed(REMOTE_FEED),fetchFeed("./briefings.json")]);
    const feeds = results.filter(r => r.status === "fulfilled").map(r => r.value).sort((a,b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    if (feeds.length) {
      const selection = $("briefing-date").value; feed = feeds[0];
      const dates = [...feed.briefings].sort((a,b) => b.date.localeCompare(a.date));
      $("briefing-date").replaceChildren(...dates.map(b => { const option = element("option",b.date); option.value = b.date; return option; }));
      if (dates.some(b => b.date === selection)) $("briefing-date").value = selection;
      $("feed-status").textContent = `Latest briefing: ${dates[0].date}${results[0].status === "rejected" ? " · Showing the last published copy; live feed could not be reached." : " · Checked for updates just now."}`;
      renderTasks(); renderBriefing();
    } else $("feed-status").textContent = "Briefings could not be loaded. Your saved progress is still here. Try Refresh.";
    busy = false; $("refresh").disabled = false;
  }
  document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click",() => { filter = button.dataset.filter; document.querySelectorAll("[data-filter]").forEach(b => b.setAttribute("aria-pressed",String(b === button))); renderTasks(); }));
  $("search").addEventListener("input",event => { search = event.target.value.toLowerCase(); renderTasks(); });
  $("briefing-date").addEventListener("change",renderBriefing);
  $("refresh").addEventListener("click",refresh);
  $("export").addEventListener("click",() => { const blob = new Blob([JSON.stringify(progress,null,2)],{type:"application/json"}), url = URL.createObjectURL(blob), link = element("a"); link.href = url; link.download = "ai-daily-progress.json"; link.click(); setTimeout(() => URL.revokeObjectURL(url),1000); });
  $("import").addEventListener("change",async event => {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error("Progress file is too large.");
      const imported = validateProgress(JSON.parse(await file.text()));
      // Merge by the latest edit, keeping unrelated and newer local progress.
      for (const [id,item] of Object.entries(imported.items)) if (!progress.items[id] || item.updatedAt > progress.items[id].updatedAt) progress.items[id] = item;
      save(); renderTasks();
    } catch(error) { $("save-status").textContent = error instanceof Error ? error.message : "Progress could not be imported."; }
    event.target.value = "";
  });
  window.addEventListener("storage",event => { if (event.key === PROGRESS_KEY && event.newValue) { try { progress = validateProgress(JSON.parse(event.newValue)); renderTasks(); } catch { /* Preserve current progress when another tab writes invalid data. */ } } });
  refresh();
}

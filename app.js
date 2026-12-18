import { prepareJobs, filterJobs, sorts, views, statuses, priorities } from "./work.mjs";
import { html, icon, clientMark, formatDate, identity, selector, jobRow, details, emptyMessage } from "./components.js";

const $ = id => document.getElementById(id);
const perPage = 25;
const fieldIds = ["client", "owner", "status", "priority", "type"];
const mobile = matchMedia("(max-width: 960px)");
const dialog = $("details");
let snapshot, people, clients, jobs;
let scope = "All work";
let view = "";
let page = 1;
let layout = "list";
let starred = new Set();
try { starred = new Set(JSON.parse(localStorage.getItem("stars") || "[]")) } catch {}

function save(key, value) {
  try { localStorage.setItem(key, value) } catch { /* Private browsing can disable storage. */ }
}

function showTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  $("theme").innerHTML = icon(dark ? "sun" : "moon");
  $("theme").ariaLabel = $("theme").title = `Switch to ${dark ? "light" : "dark"} theme`;
}
$("theme").onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  save("theme", root.dataset.theme);
  showTheme();
};
showTheme();
document.querySelectorAll("[data-icon]").forEach(el => el.outerHTML = icon(el.dataset.icon));

function inScope(job, name) {
  if (name === "All work") return true;
  if (name === "My work") return job.owners.includes($("profile").value);
  if (name === "Starred") return starred.has(job.id);
  return job.client === name;
}

function renderNav() {
  const link = (name, symbol) => `<button data-scope="${html(name)}" aria-current="${scope === name}">
    ${symbol}${html(name)}<span>${jobs.filter(job => inScope(job, name)).length}</span></button>`;
  $("workspace").innerHTML = link("All work", icon("layers")) + link("My work", icon("user-round")) + link("Starred", icon("star"));
  $("clients").innerHTML = clients.map(({ name }) => link(name, clientMark(name))).join("");
  $("person").innerHTML = identity(people.get($("profile").value));
  document.querySelector("h1").textContent = scope;
  document.querySelector("h1").classList.toggle("client-title", clients.some(c => c.name === scope));
  document.title = scope + " · Workroom";
  $("client").parentElement.hidden = clients.some(c => c.name === scope);
}

function renderSummary(filtered) {
  for (const [key, { matches }] of Object.entries(views)) {
    const button = $("summary").querySelector(`[data-view="${key}"]`);
    button.ariaPressed = view === key;
    button.querySelector("strong").textContent = filtered.filter(matches).length;
  }
}

function renderChips() {
  const activeFields = fieldIds.filter(id => $(id).value);
  $("filter-count").hidden = !activeFields.length;
  $("filter-count").textContent = activeFields.length;
  const labels = activeFields.map(id => [id, $(id).selectedOptions[0].text]);
  if (view) labels.unshift(["view", views[view].label]);
  $("active").hidden = !labels.length && !$("query").value;
  $("active").innerHTML = labels.map(([id, text]) =>
    `<button data-remove="${id}" aria-label="Remove ${html(text)} filter">${html(text)}${icon("x")}</button>`
  ).join("") + '<button id="reset">Clear all</button>';
}

function noResults() {
  if (!snapshot.items.length) {
    return emptyMessage("inbox", "No work yet", "Jobs will appear here when they’re added.", "reload", "Refresh");
  }
  if (!jobs.length) {
    return emptyMessage("inbox", "No work yet", "Jobs will appear here when they’re added.",
      "normal", "Show normal data");
  }
  if (scope === "Starred" && !jobs.some(job => starred.has(job.id))) {
    return emptyMessage("star", "No starred jobs", "Use the star next to a job to keep it here.", "all", "Browse all work");
  }
  if (scope === "My work" && !jobs.some(job => inScope(job, scope))) {
    return emptyMessage("inbox", "No assigned jobs", "This team member has no jobs yet.", "all", "Browse all work");
  }
  return emptyMessage("search-x", "No matching jobs", "Try another search or clear your filters.", "clear", "Clear filters");
}

function render() {
  const fields = Object.fromEntries(fieldIds.map(id => [id, $(id).value]));
  const filtered = filterJobs(jobs.filter(job => inScope(job, scope)), { ...fields, query: $("query").value });
  renderSummary(filtered);
  renderChips();
  const results = (view ? filtered.filter(views[view].matches) : filtered).sort(sorts[$("sort").value]);
  const total = results.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  page = Math.min(page, pages);
  const start = (page - 1) * perPage;
  const slice = results.slice(start, start + perPage);
  $("total").textContent = `${total} ${total === 1 ? "job" : "jobs"}`;
  $("result-count").textContent = `${$("total").textContent}, page ${page} of ${pages}`;
  $("results").className = total ? layout : "";
  $("results").innerHTML = total ? `
    <div class="columns" aria-hidden="true"><span>Job</span><span>Status</span><span>Priority</span><span>Owners</span><span>Due date</span></div>
    ${slice.map(job => jobRow(job, people, starred.has(job.id))).join("")}` : noResults();
  $("pagination").innerHTML = total ? `<span>${start + 1}–${start + slice.length} of ${total} ${total === 1 ? "job" : "jobs"}</span>
    ${pages > 1 ? `<button class="control square" aria-label="Previous page" data-page="-1" ${page === 1 ? "disabled" : ""}>${icon("chevron-left")}</button>
    ${page} / ${pages}
    <button class="control square" aria-label="Next page" data-page="1" ${page === pages ? "disabled" : ""}>${icon("chevron-right")}</button>` : ""}` : "";
}

function refresh() {
  page = 1;
  render();
}

function changeScope(name) {
  scope = name;
  view = "";
  for (const key of [...fieldIds, "query"]) $(key).value = "";
  renderNav();
  refresh();
  window.scrollTo(0, 0);
}

function setMode(mode) {
  $("mode").value = mode;
  $("mode-name").textContent = $("mode").selectedOptions[0].text;
  const url = new URL(location.href);
  if (mode === "normal") url.searchParams.delete("mode");
  else url.searchParams.set("mode", mode);
  history.replaceState(null, "", url);
  jobs = prepareJobs(snapshot, [...people.values()], mode);
  changeScope("All work");
}

function toggleNav(open) {
  $("sidebar").inert = mobile.matches && !open;
  $("sidebar").classList.toggle("open", open);
  $("shade").hidden = !open;
  $("open-nav").ariaExpanded = open;
  document.querySelector("main").inert = open;
  if (open) $("close-nav").focus();
  else if (mobile.matches) $("open-nav").focus({ preventScroll: true });
}

function showJob(id) {
  const job = jobs.find(item => item.id === id);
  dialog.innerHTML = details(job, people, starred.has(id));
  dialog.showModal();
}

function toggleStar(id) {
  if (starred.has(id)) starred.delete(id);
  else starred.add(id);
  save("stars", JSON.stringify([...starred]));
  renderNav();
  render();
  if (dialog.open) showJob(id);
  const root = dialog.open ? dialog : $("results");
  root.querySelector(`[data-star="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
}

function bindControls() {
  $("query").oninput = refresh;
  $("fields").onchange = refresh;
  $("sort").onchange = () => {
    $("sort-name").textContent = $("sort").selectedOptions[0].text;
    refresh();
  };
  $("mode").onchange = () => setMode($("mode").value);
  $("profile").onchange = () => {
    changeScope("My work");
    toggleNav(false);
  };
  $("filters").onclick = () => {
    $("fields").hidden = !$("fields").hidden;
    $("filters").ariaExpanded = !$("fields").hidden;
  };
  $("open-nav").onclick = () => toggleNav(true);
  $("close-nav").onclick = $("shade").onclick = () => toggleNav(false);
  mobile.onchange = () => {
    if (!$("shade").hidden) toggleNav(false);
    $("sidebar").inert = mobile.matches;
  };
  $("sidebar").inert = mobile.matches;

  document.addEventListener("keydown", event => {
    if (dialog.open) return;
    if (!$("shade").hidden) {
      if (event.key === "Escape") toggleNav(false);
      return;
    }
    if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.target.matches("input,select")) {
      event.preventDefault();
      $("query").focus();
    }
  });

  document.addEventListener("click", event => {
    if (event.target === dialog && event.clientX < dialog.getBoundingClientRect().left) dialog.close();
    if (event.target.closest(".job .owners, .job .deadline")) {
      event.target.closest(".job").querySelector("[data-job]").click();
      return;
    }
    const button = event.target.closest("button");
    if (!button) return;
    const data = button.dataset;
    if (data.scope) {
      changeScope(data.scope);
      toggleNav(false);
    } else if (data.view) {
      view = view === data.view ? "" : data.view;
      refresh();
    } else if (data.remove) {
      if (data.remove === "view") view = "";
      else $(data.remove).value = "";
      refresh();
    } else if (data.job) showJob(data.job);
    else if (data.star) toggleStar(data.star);
    else if (data.layout) {
      layout = data.layout;
      document.querySelectorAll("[data-layout]").forEach(el => el.ariaPressed = el === button);
      render();
    } else if (data.page) {
      page += Number(data.page);
      render();
      document.querySelector(".toolbar").scrollIntoView();
      $("results").querySelector("[data-job]").focus({ preventScroll: true });
    } else if (button.id === "close") dialog.close();
    else if (button.id === "reload") location.reload();
    else if (button.id === "normal") setMode("normal");
    else if (button.id === "all") changeScope("All work");
    else if (["reset", "clear"].includes(button.id)) changeScope(scope);
  });
}

async function read(name) {
  const response = await fetch(`data/${name}.json`);
  if (!response.ok) throw new Error(`Could not load ${name} (${response.status})`);
  return response.json();
}

async function start() {
  const [work, directory] = await Promise.all([read("work-items"), read("people-and-clients")]);
  snapshot = work;
  people = new Map(directory.people.map(person => [person.initials, person]));
  clients = directory.clients;
  $("date").dateTime = snapshot.today;
  $("date").textContent = formatDate(snapshot.today, true);
  $("profile").innerHTML = directory.people.map(p =>
    `<option value="${html(p.initials)}">${html(p.name)}</option>`).join("");
  $("summary").innerHTML = Object.entries(views).map(([key, { label }]) =>
    `<button class="${key}" data-view="${key}"><span>${label}</span><strong></strong><img alt="" src="assets/${key}.svg"></button>`).join("");
  const types = [...new Set(snapshot.items.map(job => job.type))].sort();
  $("fields").innerHTML =
    selector("client", "Client", clients.map(c => [c.name, c.name])) +
    selector("owner", "Owner", directory.people.map(p => [p.initials, p.name])) +
    selector("status", "Status", Object.entries(statuses)) +
    selector("priority", "Priority", priorities.map(p => [p, p[0].toUpperCase() + p.slice(1)])) +
    selector("type", "Type", types.map(t => [t, t]));
  const mode = new URLSearchParams(location.search).get("mode");
  setMode(["empty", "overloaded"].includes(mode) ? mode : "normal");
  bindControls();
}

start().catch(error => {
  console.error(error);
  $("results").innerHTML = emptyMessage("triangle-alert", "Couldn’t load work", "Check your connection and try again.", "retry", "Retry");
  $("retry").onclick = () => location.reload();
});

import { statuses, views } from "./work.mjs";

const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const html = value => String(value).replace(/[&<>"']/g, ch => escapes[ch]);
export const icon = name => `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`;
export const clientMark = name =>
  `<svg class="mark" aria-hidden="true"><use href="assets/clients.svg#${html(name.split(" ")[0])}"/></svg>`;

export function formatDate(iso, long = false) {
  return new Date(iso).toLocaleDateString("en-US", {
    timeZone: "UTC", day: "numeric", month: long ? "long" : "short",
    ...(long && { weekday: "long", year: "numeric" }),
  });
}

export function identity(person) {
  return `<span class="avatar ${html(person.initials)}">${html(person.initials)}</span>
    <span>${html(person.name)}<small>${html(person.role)}</small></span>`;
}

export function selector(name, label, options) {
  return `<label>${label}<select id="${name}"><option value="">All</option>
    ${options.map(([id, title]) => `<option value="${html(id)}">${html(title)}</option>`).join("")}
  </select></label>`;
}

const symbols = { blocked: "circle-slash", todo: "circle-dashed", in_progress: "circle-dot",
  done: "circle-check", client_review: "eye" };
function badge({ status }) {
  return `<span class="badge ${status}">${icon(symbols[status])}${statuses[status]}</span>`;
}

function priority(job) {
  return `<span class="priority ${job.priority}"><span class="bars" aria-hidden="true"><b></b><b></b><b></b></span>${html(job.priority)}</span>`;
}

function deadline(job) {
  const late = views.overdue.matches(job);
  const today = views.today.matches(job);
  const text = late ? `${-job.days} ${job.days === -1 ? "day" : "days"} late` :
    today ? "Today" : job.days === 1 && job.status !== "done" ? "Tomorrow" : formatDate(job.due);
  return `<time datetime="${job.due}" title="${formatDate(job.due, true)}" class="deadline ${late ? "late" : today ? "today" : ""}">
    ${icon(late ? "clock-alert" : "calendar-days")}${text}</time>`;
}

function star(job, saved) {
  return `<button class="square star" aria-label="${saved ? "Unstar" : "Star"} ${html(job.id)}"
    title="${saved ? "Unstar" : "Star"}" data-star="${html(job.id)}" aria-pressed="${saved}">${icon("star")}</button>`;
}

export function jobRow(job, people, saved) {
  const owners = job.owners.map(id => {
    const name = html(people.get(id).name);
    return `<span class="avatar ${html(id)}" title="${name}" aria-label="${name}">${html(id)}</span>`;
  }).join("");
  return `<article class="job ${job.status === "done" ? "finished" : ""}">
    <div class="title">
      <button data-job="${html(job.id)}">${html(job.title)}</button>
      <div class="meta">${clientMark(job.client)}${html(job.client)}<span>·</span>${html(job.id)}</div>
    </div>
    ${badge(job)}${priority(job)}
    <div class="owners">${owners}</div>
    ${deadline(job)}${star(job, saved)}
  </article>`;
}

export function details(job, people, saved) {
  return `<div class="detail-top">${html(job.id)}${star(job, saved)}
      <button class="square" id="close" autofocus aria-label="Close job details">${icon("x")}</button></div>
    <h2 id="detail-title">${html(job.title)}</h2>
    <dl>
      <dt>Status</dt><dd>${badge(job)}</dd>
      <dt>Due date</dt><dd>${formatDate(job.due, true)}${job.days <= 1 && job.status !== "done" ? deadline(job) : ""}</dd>
      <dt>Priority</dt><dd>${priority(job)}</dd>
      <dt>Client</dt><dd>${clientMark(job.client)}${html(job.client)}</dd>
      <dt>Brand</dt><dd>${html(job.brand)}</dd>
      <dt>Type</dt><dd>${html(job.type)}</dd>
      <dt>Owners</dt><dd class="names">${job.owners.map(id => `<div>${identity(people.get(id))}</div>`).join("")}</dd>
    </dl>`;
}

export function emptyMessage(symbol, title, copy, action, button) {
  return `<div class="empty">${icon(symbol)}<h2>${title}</h2><p>${copy}</p>
    <button class="control" id="${action}">${button}</button></div>`;
}

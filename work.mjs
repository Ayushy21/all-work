export const statuses = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};
export const priorities = ["urgent", "high", "normal", "low"];

export const views = {
  overdue: { label: "Overdue", matches: job => job.days < 0 && job.status !== "done" },
  blocked: { label: "Blocked", matches: job => job.status === "blocked" },
  today: { label: "Due today", matches: job => job.days === 0 && job.status !== "done" },
  done: { label: "Completed", matches: job => job.status === "done" },
};

export function prepareJobs({ items, today }, people, mode) {
  const copies = { normal: 1, empty: 0, overloaded: 5 }[mode];
  return Array.from({ length: copies }, (_, i) => items.map(item => {
    const id = i ? item.id + "-" + (i + 1) : item.id;
    const owners = item.owners.map(code => people.find(p => p.initials === code));
    return {
      ...item, id,
      // Both ISO dates are parsed at UTC midnight, independent of the viewer's timezone.
      days: (Date.parse(item.due) - Date.parse(today)) / 86400000,
      search: [id, item.title, item.client, item.brand, item.type, item.priority,
        statuses[item.status], item.due, ...owners.flatMap(p => [p.name, p.initials, p.role])]
        .join(" ").toLowerCase(),
    };
  })).flat();
}

export function filterJobs(jobs, { query, status, owner, priority, type, client }) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return jobs.filter(job =>
    (!client || job.client === client) &&
    (!status || job.status === status) &&
    (!owner || job.owners.includes(owner)) &&
    (!priority || job.priority === priority) &&
    (!type || job.type === type) &&
    terms.every(term => job.search.includes(term))
  );
}

const priority = (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority);
const date = (a, b) => a.days - b.days;
function rank(job) {
  if (views.overdue.matches(job)) return 0;
  if (views.blocked.matches(job)) return 1;
  if (views.today.matches(job)) return 2;
  return job.status === "done" ? 4 : 3;
}
export const sorts = {
  urgency: (a, b) => rank(a) - rank(b) || date(a, b) ||
    Number(views.blocked.matches(b)) - Number(views.blocked.matches(a)) || priority(a, b),
  date: (a, b) => date(a, b) || priority(a, b),
  priority: (a, b) => priority(a, b) || date(a, b),
  client: (a, b) => a.client.localeCompare(b.client) || date(a, b),
  title: (a, b) => a.title.localeCompare(b.title),
};

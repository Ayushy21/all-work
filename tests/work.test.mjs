import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { prepareJobs, filterJobs, sorts, views } from "../work.mjs";

const read = name => JSON.parse(readFileSync(new URL("../data/" + name + ".json", import.meta.url)));
const snapshot = read("work-items");
const { people } = read("people-and-clients");
const jobs = prepareJobs(snapshot, people, "normal");

test("late and blocked overlap once, and finished jobs never need action", () => {
  assert.deepEqual(Object.values(views).map(v => jobs.filter(v.matches).length), [10, 4, 5, 9]);
  assert.deepEqual(jobs.filter(views.overdue.matches).filter(views.blocked.matches).map(j => j.id), ["WRD-128"]);
  assert.equal(views.overdue.matches({ status: "done", days: -4 }), false);
  const sorted = jobs.slice().sort(sorts.urgency);
  assert.equal(sorted[0].id, "WRD-128");
  assert.ok(sorted.slice(0, 10).every(views.overdue.matches));
  assert.ok(sorted.slice(10, 13).every(views.blocked.matches));
  assert.ok(sorted.slice(13, 18).every(views.today.matches));
  assert.ok(sorted.slice(-9).every(views.done.matches));
});

test("search and filters include the second owner and brand", () => {
  const results = filterJobs(jobs, { query: "men Arjun", client: "Bloom Skincare",
    status: "blocked", type: "Shoot Prep", priority: "normal", owner: "AK" });
  assert.deepEqual(results.map(j => j.id), ["WRD-128"]);
});

test("dataset previews preserve source jobs and assign distinct IDs", () => {
  assert.equal(prepareJobs(snapshot, people, "empty").length, 0);
  const large = prepareJobs(snapshot, people, "overloaded");
  assert.equal(new Set(large.map(job => job.id)).size, 250);
  assert.equal(large.filter(views.overdue.matches).length, 50);
  assert.equal(snapshot.items.length, 50);
});

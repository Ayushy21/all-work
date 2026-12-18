# Workroom · All work

A responsive production tracker built from the [assignment template](https://github.com/automation-gif/frontend-assignment) with HTML, CSS and JavaScript.

**[Open the live app](https://ayushy21.github.io/all-work/)** · [Read the one-page design note and AI disclosure](docs/design.md) · [View the commit history](https://github.com/Ayushy21/all-work/commits/main/)

![All work with overdue jobs first](docs/all-work.png)

## Try the three states

| State | Jobs | What to check |
| --- | ---: | --- |
| [Normal](https://ayushy21.github.io/all-work/) | 50 | Select Blocked to see the four blocked jobs across five clients. |
| [Empty](https://ayushy21.github.io/all-work/?mode=empty) | 0 | Return to normal data from the empty screen. |
| [Overloaded](https://ayushy21.github.io/all-work/?mode=overloaded) | 250 | Search for `WRD-128-5` or page through ten sets of 25 jobs. |

Use the dataset menu at the top to switch states. The moon button switches themes. Select a summary to filter the list and select it again to clear it. The counts follow the current workspace, search and field filters.

Press `/` to search. Open a job for its complete details and press Escape to close it. Choose a team member at the bottom of the sidebar to preview their assignments in My work. The initial profile is Riya Menon, the producer. Stars and theme are stored in the current browser.

[Phone preview](docs/phone.png) · [Dark theme](docs/dark.png) · [Original screen](docs/starting-screen.png)

## Run locally

From the repository root, serve the static files over HTTP.

```sh
python -m http.server 8000
```

Open [localhost on port 8000](http://localhost:8000). No build or package installation is required. Run `node --test` with Node 22 to check date handling, sorting, overlapping risks, filters and dataset sizes.

## Data and assets

The original JSON files in [data](data/) are unchanged. The reference day is November 20, 2026, read from `work-items.json`. Overloaded mode makes four additional copies in memory with ID suffixes. A computed day offset and searchable text are also kept in memory.

[Inter](assets/Inter-LICENSE.txt) and [Lucide icons](assets/Lucide-LICENSE.txt) are served locally. The summary illustrations, workspace symbol and fictional client marks are custom SVGs.

const seed = {
  orgs: [
    {
      name: "Computer Studies Student Council",
      org: "CSSC",
      officer: "Alex Reyes",
    },
    {
      name: "Junior Philippine Computer Society",
      org: "JPCS",
      officer: "Jamie Cruz",
    },
    {
      name: "Student Government",
      org: "SG",
      officer: "Sam Garcia",
    },
  ],
  docs: [
    {
      title: "Leadership Seminar Proposal",
      org: "CSSC",
      type: "Activity Proposal",
      status: "Pending for Approval",
      route: ["SSD Administrator"],
      step: 0,
      comment: "",
      attachment: "",
    },
    {
      title: "Community Outreach Permit",
      org: "JPCS",
      type: "Permit",
      status: "Approved",
      route: ["SSD Administrator"],
      step: 1,
      comment: "",
      attachment: "",
    },
  ],
  reqs: [
    {
      title: "Annual Activity Plan",
      org: "CSSC",
      date: "2026-12-18",
      status: "Submitted",
    },
    {
      title: "Recognition Documents",
      org: "JPCS",
      date: "2026-12-20",
      status: "Not Yet Submitted",
    },
    {
      title: "Accomplishment Report",
      org: "SG",
      date: "2026-12-22",
      status: "For Revision",
    },
  ],
  funds: [
    {
      title: "Leadership Seminar",
      org: "CSSC",
      amount: 5000,
      status: "Pending for Approval",
    },
    {
      title: "Community Outreach",
      org: "JPCS",
      amount: 3500,
      status: "Approved",
    },
  ],
  events: [
    {
      title: "Leadership Seminar",
      org: "CSSC",
      date: "2026-12-19",
    },
    {
      title: "Community Outreach",
      org: "JPCS",
      date: "2026-12-21",
    },
  ],
  alerts: ["Welcome to DOCUFLOW. Sample records are ready."],
};

let db;

try {
  db = JSON.parse(localStorage.getItem("docuflow-v1")) || seed;
} catch (error) {
  db = seed;
}

let migratedApprovalRoutes = false;
db.docs.forEach((document) => {
  if (
    Array.isArray(document.route) &&
    document.route.some((role) => ["Organization Adviser", "Finance Reviewer"].includes(role))
  ) {
    document.route = ["SSD Administrator"];
    document.step = document.status === "Approved" ? 1 : 0;
    migratedApprovalRoutes = true;
  }
});

let page = "Dashboard";
let query = "";
let filter = "All";
let month = 11;
let year = 2026;

const demoAccounts = [
  { username: "admin", password: "admin123", role: "SSD Administrator" },
  { username: "officer", password: "officer123", role: "RSO Officer" },
];
const documentStatuses = ["Pending for Approval", "Approved", "For Revision"];
const requirementStatuses = ["Submitted", "Not Yet Submitted", "For Revision"];
const fundStatuses = [...documentStatuses, "Denied"];
const pages = [
  "Dashboard",
  "List of RSOs",
  "Documents",
  "Calendar of Activities",
  "Submission Deadlines",
  "Submitted Requirements",
  "Fund Requests",
  "Notifications",
  "Organization Records",
];

const studentPages = [
  "Dashboard",
  "List of RSOs",
  "Documents",
  "Calendar of Activities",
  "Submission Deadlines",
  "Fund Requests",
  "Notifications",
];

const pageIcons = ["▦", "♙", "▤", "▣", "◷", "☑", "₱", "◉", "▥"];

const $ = (id) => document.getElementById(id);
let currentUser = null;

try {
  const savedSession = JSON.parse(sessionStorage.getItem("docuflow-session") || "null");
  if (
    savedSession &&
    demoAccounts.some(
      (account) =>
        account.username === savedSession.username && account.role === savedSession.role,
    )
  ) {
    currentUser = { username: savedSession.username, role: savedSession.role };
  }
} catch (error) {
  currentUser = null;
}

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function currentRole() {
  return currentUser ? currentUser.role : "";
}

function isAdmin() {
  return currentRole() === "SSD Administrator";
}

function isOfficer() {
  return currentRole() === "RSO Officer";
}

function isStudent() {
  return currentRole() === "Student";
}

function canAccessPage(targetPage) {
  return !isStudent() || studentPages.includes(targetPage);
}

function canSubmitDocuments() {
  return isOfficer() || isStudent();
}

function canSubmitFunds() {
  return isOfficer() || isStudent();
}

function save(message) {
  if (message) {
    db.alerts.unshift(message);
  }

  try {
    localStorage.setItem("docuflow-v1", JSON.stringify(db));
  } catch (error) {
    // The page remains usable when browser storage is unavailable.
  }

  render();
}

function go(nextPage) {
  if (!canAccessPage(nextPage)) {
    window.alert("You do not have access to that page.");
    return;
  }

  page = nextPage;
  query = "";
  filter = "All";
  render();
}

function badge(status) {
  let styleClass = "";

  if (["Approved", "Submitted"].includes(status)) {
    styleClass = "good";
  } else if (status.includes("Pending")) {
    styleClass = "pending";
  } else if (status === "Denied") {
    styleClass = "denied";
  } else if (status.includes("Revision")) {
    styleClass = "revision";
  }

  return `<span class="badge ${styleClass}">${escapeHtml(status)}</span>`;
}

function actionButton(label, action, primary = false) {
  return `<button ${primary ? 'class="primary"' : ""} onclick="${action}">${label}</button>`;
}

function table(headers, rows) {
  const body = rows.length
    ? rows
        .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
        .join("")
    : `<tr><td colspan="${headers.length}">No matching records.</td></tr>`;

  return `
    <div class="scroll">
      <table>
        <thead>
          <tr>${headers.map((header) => `<th>${header}</th>`).join("")}</tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  `;
}

function matches(record) {
  const matchesQuery = JSON.stringify(record).toLowerCase().includes(query.toLowerCase());
  return matchesQuery && (filter === "All" || record.status === filter);
}

function toolbar(statuses, addAction = "") {
  const statusFilter = statuses.length
    ? `<select onchange="filter=this.value;render()">
        ${["All", ...statuses]
          .map((status) => `<option ${status === filter ? "selected" : ""}>${status}</option>`)
          .join("")}
      </select>`
    : "";

  return `
    <div class="toolbar">
      <input
        id="search"
        placeholder="Search records..."
        value="${escapeHtml(query)}"
        oninput="search(this.value,this.selectionStart)"
      >
      ${statusFilter}
      ${addAction}
    </div>
  `;
}

function search(value, cursorPosition) {
  query = value;
  render();
  $("search").focus();
  $("search").setSelectionRange(cursorPosition, cursorPosition);
}

function panel(content) {
  return `<div class="panel">${content}</div>`;
}

function heading(title, description) {
  return `<h2>${title}</h2><p>${description}</p>`;
}

function money(amount) {
  return `₱${Number(amount).toLocaleString("en-PH")}`;
}

function documentsTable(items) {
  return table(
    ["Document", "RSO", "Status", "Current approver", "Action"],
    items.map((document) => [
      escapeHtml(document.title),
      escapeHtml(document.org),
      badge(document.status),
      escapeHtml(
        document.status === "For Revision"
          ? "Organization"
          : document.route[document.step] || "Completed",
      ),
      actionButton("View", `review('docs',${db.docs.indexOf(document)})`),
    ]),
  );
}

function requirementsTable(items) {
  return table(
    ["Requirement", "RSO", "Deadline", "Status", "Action"],
    items.map((requirement) => [
      escapeHtml(requirement.title),
      escapeHtml(requirement.org),
      escapeHtml(requirement.date),
      badge(requirement.status),
      actionButton("View", `review('reqs',${db.reqs.indexOf(requirement)})`),
    ]),
  );
}

function renderDashboard() {
  if (isStudent()) {
    const stats = [
      ["Organization documents", db.docs.length, "Documents"],
      [
        "Pending documents",
        db.docs.filter((document) => document.status === documentStatuses[0]).length,
        "Documents",
      ],
      ["Upcoming activities", db.events.length, "Calendar of Activities"],
      ["Submission deadlines", db.reqs.length, "Submission Deadlines"],
    ];

    return `
      ${heading(
        "Student Dashboard",
        "View organization updates, track submissions and check upcoming deadlines.",
      )}
      <div class="stats">
        ${stats
          .map(
            ([label, value, destination]) => `
              <button class="stat" onclick="go('${destination}')">
                <small>${label}</small>
                <strong>${value}</strong>
                <small>View details →</small>
              </button>
            `,
          )
          .join("")}
      </div>
      <div class="toolbar">
        ${actionButton("+ Submit document", "add('docs')", true)}
        ${actionButton("+ Fund request", "add('funds')")}
      </div>
      ${panel("<h3>Organization documents</h3>" + documentsTable(db.docs.slice(-5).reverse()))}
    `;
  }

  const stats = [
    ["Recognized organizations", db.orgs.length, "List of RSOs"],
    [
      "Pending documents",
      db.docs.filter((document) => document.status === documentStatuses[0]).length,
      "Documents",
    ],
    ["Scheduled activities", db.events.length, "Calendar of Activities"],
    [
      "Pending fund requests",
      db.funds.filter((fund) => fund.status === documentStatuses[0]).length,
      "Fund Requests",
    ],
  ];

  const upcomingActivities = db.events
    .map(
      (event) =>
        `<div class="event"><b>${escapeHtml(event.title)}</b><p>${escapeHtml(event.org)} · ${escapeHtml(event.date)}</p></div>`,
    )
    .join("");

  const requirementsOverview = requirementStatuses
    .map(
      (status) =>
        `<div class="event">${badge(status)} &nbsp; <b>${db.reqs.filter((requirement) => requirement.status === status).length}</b></div>`,
    )
    .join("");

  return `
    ${heading(
      `Welcome, ${escapeHtml(currentRole())}`,
      "Monitor student organizations, documents and activities in one place.",
    )}
    <div class="stats">
      ${stats
        .map(
          ([label, value, destination]) => `
            <button class="stat" onclick="go('${destination}')">
              <small>${label}</small>
              <strong>${value}</strong>
              <small>View details →</small>
            </button>
          `,
        )
        .join("")}
    </div>
    ${panel("<h3>Recent documents</h3>" + documentsTable(db.docs.slice(-5).reverse()))}
    <div class="split">
      ${panel("<h3>Upcoming activities</h3>" + upcomingActivities)}
      ${panel("<h3>Requirements overview</h3>" + requirementsOverview)}
    </div>
  `;
}

function renderCalendar() {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month, 1).toLocaleString("en", {
    month: "long",
    year: "numeric",
  });

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    .map((day) => `<small>${day}</small>`)
    .join("");

  const days = Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const items = [...db.events, ...db.reqs].filter((item) => item.date === date);
    const itemLabels = items
      .map((item) => `<small>${escapeHtml(item.title)}</small>`)
      .join("");

    return `
      <button
        class="day ${items.length ? "has" : ""}"
        onclick="showDay('${date}')"
      >
        ${day}${itemLabels}
      </button>
    `;
  }).join("");

  const addActivity = isAdmin() || isOfficer()
    ? actionButton("+ Activity", "add('events')", true)
    : "";

  const calendarContent = `
    <div class="toolbar">
      ${actionButton("‹", "move(-1)")}
      <b>${monthName}</b>
      ${actionButton("›", "move(1)")}
      ${addActivity}
    </div>
    <div class="calendar">
      ${weekdays}
      ${"<div></div>".repeat(firstDay)}
      ${days}
    </div>
  `;

  return `
    ${heading(page, "View scheduled activities and submission deadlines.")}
    ${panel(calendarContent)}
  `;
}

function render() {
  if (!canAccessPage(page)) {
    page = "Dashboard";
  }

  $("crumb").textContent = page;
  $("count").textContent = db.alerts.length;
  const visiblePages = isStudent() ? studentPages : pages;
  $("nav").innerHTML = visiblePages
    .map((item) => {
      const index = pages.indexOf(item);
      return `
        <button
          type="button"
          class="${item === page ? "active" : ""}"
          onclick="go('${item}')"
        >
          ${pageIcons[index]} &nbsp; ${item}
        </button>
      `;
    })
    .join("");

  let content = "";

  if (page === "Dashboard") {
    content = renderDashboard();
  } else if (page === "List of RSOs") {
    content = `
      ${heading(page, "Recognized student organization directory.")}
      ${toolbar([], isAdmin() ? actionButton("+ Add RSO", "add('orgs')", true) : "")}
      ${panel(
        table(
          ["Organization", "Code", "Representative"],
          db.orgs
            .filter(matches)
            .map((organization) => [
              escapeHtml(organization.name),
              escapeHtml(organization.org),
              escapeHtml(organization.officer),
            ]),
        ),
      )}
    `;
  } else if (page === "Documents" || page === "Organization Records") {
    content = `
      ${heading(page, "Submit and track proposals, permits, requests and reports.")}
      ${toolbar(
        documentStatuses,
        page === "Documents" && canSubmitDocuments()
          ? actionButton("+ Submit document", "add('docs')", true)
          : "",
      )}
      ${panel(documentsTable(db.docs.filter(matches)))}
    `;
  } else if (page === "Submission Deadlines" || page === "Submitted Requirements") {
    content = `
      ${heading(page, "Monitor required submissions and deadlines.")}
      ${toolbar(
        requirementStatuses,
        isAdmin() ? actionButton("+ Add requirement", "add('reqs')", true) : "",
      )}
      ${panel(
        requirementsTable(
          db.reqs
            .filter(matches)
            .sort((first, second) => first.date.localeCompare(second.date)),
        ),
      )}
    `;
  } else if (page === "Fund Requests") {
    const totals = fundStatuses
      .map(
        (status) => `
          <div class="stat">
            <small>${status}</small>
            <strong>${money(
              db.funds
                .filter((fund) => fund.status === status)
                .reduce((total, fund) => total + Number(fund.amount), 0),
            )}</strong>
          </div>
        `,
      )
      .join("");

    content = `
      ${heading(page, "Track organization funding requests.")}
      <div class="stats">${totals}</div>
      ${toolbar(
        fundStatuses,
        canSubmitFunds() ? actionButton("+ Fund request", "add('funds')", true) : "",
      )}
      ${panel(
        table(
          ["Purpose", "RSO", "Amount", "Status", "Action"],
          db.funds
            .filter(matches)
            .map((fund) => [
              escapeHtml(fund.title),
              escapeHtml(fund.org),
              money(fund.amount),
              badge(fund.status),
              `${actionButton("View", `review('funds',${db.funds.indexOf(fund)})`)}
              ${isAdmin() ? actionButton("Delete", `deleteFund(${db.funds.indexOf(fund)})`) : ""}`,
            ]),
        ),
      )}
    `;
  } else if (page === "Notifications") {
    content = `
      ${heading(page, "Approval updates and submission notices.")}
      ${panel(
        db.alerts
          .map((alert) => `<div class="event">${escapeHtml(alert)}</div>`)
          .join("") +
          (isStudent() ? "" : actionButton("Clear notifications", "db.alerts=[];save()")),
      )}
    `;
  } else {
    content = renderCalendar();
  }

  $("view").innerHTML = content;
}

function move(direction) {
  const nextDate = new Date(year, month + direction, 1);
  year = nextDate.getFullYear();
  month = nextDate.getMonth();
  render();
}

function showDay(date) {
  const items = [...db.events, ...db.reqs]
    .filter((item) => item.date === date)
    .map((item) => `<p>${escapeHtml(item.title)} · ${escapeHtml(item.org)}</p>`)
    .join("");

  openForm(date, items || "<p>No scheduled items.</p>", null);
}

function field(label, name, type = "text", value = "") {
  return `
    <label for="${name}">${label}</label>
    <input
      id="${name}"
      required
      name="${name}"
      type="${type}"
      value="${escapeHtml(value)}"
      ${type === "number" ? 'min="0"' : ""}
    >
  `;
}

function selectField(label, name, options, current) {
  return `
    <label for="${name}">${label}</label>
    <select id="${name}" name="${name}">
      ${options
        .map(
          (option) =>
            `<option ${option === current ? "selected" : ""}>${escapeHtml(option)}</option>`,
        )
        .join("")}
    </select>
  `;
}

function openForm(title, fields, submitHandler) {
  $("mt").textContent = title;
  $("fields").innerHTML = fields;

  const saveButton = $("form").querySelector(".primary");
  saveButton.hidden = !submitHandler;

  $("form").onsubmit = (event) => {
    event.preventDefault();

    if (submitHandler) {
      submitHandler(Object.fromEntries(new FormData(event.currentTarget)));
      $("modal").close();
    }
  };

  $("modal").showModal();
}

function add(collectionName) {
  const allowed =
    (collectionName === "orgs" && isAdmin()) ||
    (collectionName === "docs" && canSubmitDocuments()) ||
    (collectionName === "reqs" && isAdmin()) ||
    (collectionName === "funds" && canSubmitFunds()) ||
    (collectionName === "events" && (isAdmin() || isOfficer()));

  if (!allowed) {
    window.alert("You do not have permission to create this record.");
    return;
  }

  const organization = selectField(
    "Organization",
    "org",
    db.orgs.map((organization) => organization.org),
  );
  const title = field("Title", "title");
  const date = field(
    "Date",
    "date",
    "date",
    new Date().toISOString().slice(0, 10),
  );

  const fieldsByCollection = {
    orgs: [
      field("Organization name", "name"),
      field("Organization code", "org"),
      field("Representative", "officer"),
    ].join(""),
    docs: [
      title,
      organization,
      selectField("Document type", "type", [
        "Activity Proposal",
        "Permit",
        "Request Letter",
        "Report",
      ]),
      field("Budget (PHP)", "budget", "number", "0"),
      '<label for="attachment">Attachment (filename only)</label>',
      '<input id="attachment" type="file" name="attachment">',
    ].join(""),
    reqs: [title, organization, date].join(""),
    funds: [title, organization, field("Amount (PHP)", "amount", "number")].join(""),
    events: [title, organization, date].join(""),
  };

  openForm("New record", fieldsByCollection[collectionName], (values) => {
    if (collectionName === "docs") {
      values.route = ["SSD Administrator"];
      values.step = 0;
      values.status = documentStatuses[0];
      values.attachment = values.attachment && values.attachment.name
        ? values.attachment.name
        : "";
    }

    if (collectionName === "reqs") {
      values.status = requirementStatuses[1];
    }

    if (collectionName === "funds") {
      values.status = documentStatuses[0];
    }

    db[collectionName].push(values);
    save(`New record added: ${values.title || values.name}`);
  });
}

function review(collectionName, index) {
  const record = db[collectionName][index];
  let information = `
    <p>${escapeHtml(record.org)} · ${badge(record.status)}</p>
    <p>${escapeHtml(record.comment || "")}</p>
  `;

  if (collectionName === "docs") {
    information += `
      <p>Approval route: ${record.route.map(escapeHtml).join(" → ")}</p>
      <p>Attachment: ${escapeHtml(record.attachment || "None")}</p>
    `;

    if (
      record.status === documentStatuses[0] &&
      record.route[record.step] === currentRole()
    ) {
      openForm(
        record.title,
        information +
          selectField("Decision", "decision", [
            "Approve current step",
            "Return for Revision",
          ]) +
          '<label for="comment">Comments</label><textarea id="comment" name="comment"></textarea>',
        (values) => {
          record.comment = values.comment;

          if (values.decision === "Return for Revision") {
            record.status = documentStatuses[2];
          } else if (++record.step === record.route.length) {
            record.status = documentStatuses[1];
          }

          save(`${record.title}: ${record.status}`);
        },
      );
      return;
    }

    if (canSubmitDocuments() && record.status === documentStatuses[2]) {
      openForm(
        record.title,
        information +
          '<label for="attachment">Revised attachment (filename only)</label>' +
          '<input id="attachment" required type="file" name="attachment">',
        (values) => {
          record.attachment = values.attachment.name;
          record.step = 0;
          record.status = documentStatuses[0];
          save(`${record.title} resubmitted`);
        },
      );
      return;
    }
  }

  if (collectionName === "reqs" && (isAdmin() || isOfficer())) {
    openForm(
      record.title,
      information +
        selectField(
          "Status",
          "status",
          isAdmin() ? requirementStatuses : ["Submitted"],
          record.status,
        ),
      (values) => {
        record.status = values.status;
        save(`${record.title}: ${record.status}`);
      },
    );
    return;
  }

  if (collectionName === "funds" && isAdmin()) {
    openForm(
      record.title,
      information +
        selectField("Status", "status", fundStatuses, record.status) +
        '<label for="comment">Comments</label><textarea id="comment" name="comment"></textarea>',
      (values) => {
        Object.assign(record, values);
        save(`${record.title}: ${record.status}`);
      },
    );
    return;
  }

  openForm(record.title, information, null);
}

function deleteFund(index) {
  if (!isAdmin()) {
    window.alert("Only the SSD Administrator can delete fund requests.");
    return;
  }

  const record = db.funds[index];
  if (!record) {
    window.alert("The fund request could not be found.");
    return;
  }

  if (!window.confirm(`Delete "${record.title}" fund request? This cannot be undone.`)) {
    return;
  }

  db.funds.splice(index, 1);
  save(`Fund request deleted: ${record.title}`);
}

function showAuthenticatedApp() {
  $("login-screen").hidden = true;
  $("app-shell").hidden = false;
  $("identity").textContent = `${currentUser.username} · ${currentUser.role}`;
  render();
}

$("login-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const username = String(formData.get("username") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const account = demoAccounts.find(
    (candidate) => candidate.username === username && candidate.password === password,
  );

  if (!account) {
    $("login-error").textContent = "Incorrect username or password.";
    $("password").value = "";
    $("password").focus();
    return;
  }

  currentUser = { username: account.username, role: account.role };
  try {
    sessionStorage.setItem("docuflow-session", JSON.stringify(currentUser));
  } catch (error) {
    currentUser = null;
    $("login-error").textContent = "Unable to start a session in this browser.";
    return;
  }

  $("login-form").reset();
  $("login-error").textContent = "";
  page = "Dashboard";
  showAuthenticatedApp();
});

$("logout").addEventListener("click", () => {
  sessionStorage.removeItem("docuflow-session");
  currentUser = null;
  page = "Dashboard";
  if ($("modal").open) {
    $("modal").close();
  }
  $("app-shell").hidden = true;
  $("login-screen").hidden = false;
  $("login-error").textContent = "";
  $("login-form").reset();
  $("username").focus();
});

if (migratedApprovalRoutes) {
  save();
}

if (currentUser) {
  showAuthenticatedApp();
} else {
  $("login-screen").hidden = false;
  $("app-shell").hidden = true;
}

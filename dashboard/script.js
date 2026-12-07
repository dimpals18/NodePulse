
/* ==========================================
   NODEPULSE - SYSTEM MONITORING
========================================== */

const API_URL = "http://localhost:8080/api/metrics";
const HISTORY_API_URL = "http://localhost:8080/api/metrics/history";
const ACTIVE_ALERTS_URL = "http://localhost:8080/api/alerts/active";
const ALERT_HISTORY_URL = "http://localhost:8080/api/alerts/history";

const MAX_POINTS = 60;

const LIMITS = {
    cpu: [70, 85],
    ram: [70, 85],
    disk: [80, 90]
};

const GAUGE = {
    cpu: { base: "#3b82f6", track: "#c7dcff" },
    ram: { base: "#8b5cf6", track: "#d9cfff" },
    disk: { base: "#22c55e", track: "#bfe9d0" },
    warn: "#f59e0b",
    high: "#ef4444"
};

const el = id => document.getElementById(id);

const labels = [];
const cpuData = [];
const ramData = [];

let activeAlerts = [];
let alertHistory = [];

let currentView = "cards";
let searchQuery = "";
let severityFilter = "ALL";


/* ==========================================
   GAUGES
========================================== */

function createGauge(canvasId, key) {
    return new Chart(el(canvasId), {
        type: "doughnut",
        data: {
            datasets: [{
                data: [0, 100],
                backgroundColor: [
                    GAUGE[key].base,
                    GAUGE[key].track
                ],
                borderWidth: 0,
                borderRadius: 6
            }]
        },
        options: {
            cutout: "78%",
            rotation: -90,
            circumference: 180,
            animation: { duration: 500 },
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false }
            }
        }
    });
}

const gauges = {
    cpu: createGauge("cpuGauge", "cpu"),
    ram: createGauge("ramGauge", "ram"),
    disk: createGauge("diskGauge", "disk")
};

function updateGauge(key, value, state) {
    const gauge = gauges[key];
    const usage = Math.max(0, Math.min(100, value));

    const color =
        state === "high" ? GAUGE.high :
        state === "warn" ? GAUGE.warn :
        GAUGE[key].base;

    gauge.data.datasets[0].data = [
        usage,
        100 - usage
    ];

    gauge.data.datasets[0].backgroundColor = [
        color,
        GAUGE[key].track
    ];

    gauge.update();
}


/* ==========================================
   LIVE PERFORMANCE CHART
========================================== */

function areaFill(color) {
    return context => {
        const area = context.chart.chartArea;

        if (!area) return "transparent";

        const gradient = context.chart.ctx.createLinearGradient(
            0,
            area.top,
            0,
            area.bottom
        );

        gradient.addColorStop(0, color + "33");
        gradient.addColorStop(1, color + "00");

        return gradient;
    };
}

function lineSet(label, data, color) {
    return {
        label,
        data,
        borderColor: color,
        backgroundColor: areaFill(color),
        borderWidth: 2.5,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: color
    };
}

const performanceChart = new Chart(el("performanceChart"), {
    type: "line",
    data: {
        labels,
        datasets: [
            lineSet("CPU", cpuData, "#3b82f6"),
            lineSet("RAM", ramData, "#8b5cf6")
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: {
            mode: "index",
            intersect: false
        },
        scales: {
            y: {
                min: 0,
                max: 100,
                ticks: {
                    color: "#71717a",
                    stepSize: 25,
                    callback: value => value + "%"
                },
                grid: { color: "#f0eeea" },
                border: { display: false }
            },
            x: {
                ticks: {
                    color: "#71717a",
                    maxTicksLimit: 6,
                    maxRotation: 0
                },
                grid: { display: false },
                border: { display: false }
            }
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: "#ffffff",
                borderColor: "#ebe8e3",
                borderWidth: 1,
                cornerRadius: 12,
                padding: 12,
                titleColor: "#27272a",
                bodyColor: "#52525b",
                callbacks: {
                    label: context =>
                        ` ${context.dataset.label}: ${context.parsed.y.toFixed(1)}%`
                }
            }
        }
    }
});


/* ==========================================
   HISTORICAL PERFORMANCE CHART
========================================== */

const historyChart = new Chart(el("historyChart"), {
    type: "line",
    data: {
        labels: [],
        datasets: [
            {
                label: "CPU",
                data: [],
                borderColor: "#3b82f6",
                backgroundColor: "#3b82f622",
                borderWidth: 2,
                tension: 0.35,
                pointRadius: 0,
                fill: false
            },
            {
                label: "RAM",
                data: [],
                borderColor: "#8b5cf6",
                backgroundColor: "#8b5cf622",
                borderWidth: 2,
                tension: 0.35,
                pointRadius: 0,
                fill: false
            },
            {
                label: "Disk",
                data: [],
                borderColor: "#22c55e",
                backgroundColor: "#22c55e22",
                borderWidth: 2,
                tension: 0.35,
                pointRadius: 0,
                fill: false
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: "index",
            intersect: false
        },
        scales: {
            y: {
                min: 0,
                max: 100,
                ticks: {
                    color: "#71717a",
                    callback: value => value + "%"
                },
                grid: { color: "#f0eeea" }
            },
            x: {
                ticks: {
                    color: "#71717a",
                    maxTicksLimit: 8
                },
                grid: { display: false }
            }
        },
        plugins: {
            legend: { display: false }
        }
    }
});


async function fetchHistory() {
    try {
        const response = await fetch(HISTORY_API_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch historical metrics");
        }

        const history = await response.json();

        const records = history
            .sort((a, b) => a.id - b.id)
            .slice(-60);

        historyChart.data.labels = records.map(record =>
            record.recordedAt
                ? new Date(record.recordedAt).toLocaleTimeString()
                : "#" + record.id
        );

        historyChart.data.datasets[0].data =
            records.map(record => record.cpuUsage);

        historyChart.data.datasets[1].data =
            records.map(record => record.ramUsage);

        historyChart.data.datasets[2].data =
            records.map(record => record.diskUsage);

        historyChart.update();

        console.log("Historical metrics loaded:", records.length);

    } catch (error) {
        console.error("History loading failed:", error);
    }
}


/* ==========================================
   SYSTEM HEALTH
========================================== */

function stateFor(key, value) {
    const [warn, high] = LIMITS[key];

    return value > high ? "high" :
           value > warn ? "warn" : "ok";
}

function setMetric(key, value) {
    const state = stateFor(key, value);

    const statusText = {
        ok: "Normal",
        warn: "Elevated",
        high: "High usage"
    }[state];

    el(key + "Card").dataset.state = state;
    el(key + "Usage").textContent = value.toFixed(1) + "%";
    el(key + "Status").textContent = statusText;

    updateGauge(key, value, state);
}

/* UPDATED OVERALL HEALTH LOGIC */

function updateOverallHealth(cpu, ram, disk) {
    const tile = el("healthTile");
    const title = el("overallHealth");

    const states = [
        stateFor("cpu", cpu),
        stateFor("ram", ram),
        stateFor("disk", disk)
    ];

    if (states.includes("high")) {
        title.textContent = "High resource usage";
        tile.dataset.state = "high";

    } else if (states.includes("warn")) {
        title.textContent = "Resource usage elevated";
        tile.dataset.state = "warn";

    } else {
        title.textContent = "All systems normal";
        tile.dataset.state = "ok";
    }
}

function setConnection(online) {
    el("connectionPill").dataset.state =
        online ? "ok" : "offline";

    el("connectionText").textContent =
        online ? "System online" : "Server unreachable";
}


/* ==========================================
   METRICS FETCH LOOP
========================================== */

async function fetchMetrics() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Server returned an error");
        }

        const metrics = await response.json();

        if (!metrics) {
            throw new Error("No metrics received yet");
        }

        setConnection(true);

        setMetric("cpu", metrics.cpuUsage);
        setMetric("ram", metrics.ramUsage);
        setMetric("disk", metrics.diskUsage);

        updateOverallHealth(
            metrics.cpuUsage,
            metrics.ramUsage,
            metrics.diskUsage
        );

        const now = new Date().toLocaleTimeString(
            [],
            { hour12: false }
        );

        el("hostname").textContent = metrics.hostname;
        el("lastUpdated").textContent = now;

        labels.push(now);
        cpuData.push(metrics.cpuUsage);
        ramData.push(metrics.ramUsage);

        if (labels.length > MAX_POINTS) {
            labels.shift();
            cpuData.shift();
            ramData.shift();
        }

        performanceChart.update("none");

    } catch (error) {
        console.error("Unable to fetch metrics:", error);

        setConnection(false);
        el("lastUpdated").textContent = "Connection error";
    }
}

async function loop() {
    await fetchMetrics();
    setTimeout(loop, 1000);
}


/* ==========================================
   ALERT MANAGEMENT
========================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatAlertTime(timestamp) {
    if (!timestamp) return "Time unavailable";

    const date = new Date(timestamp);

    return isNaN(date.getTime())
        ? "Time unavailable"
        : date.toLocaleString();
}

function getSeverity(alert) {
    return String(alert.severity || "WARNING").toUpperCase();
}

function getStatus(alert) {
    return String(alert.status || "ACTIVE").toUpperCase();
}


/* ==========================================
   ALERT RESOLUTION DURATION
========================================== */

function formatDuration(milliseconds) {
    if (!Number.isFinite(milliseconds) || milliseconds < 0) {
        return "Unavailable";
    }

    const totalSeconds = Math.floor(milliseconds / 1000);

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const parts = [];

    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);

    if (days === 0 && hours === 0) {
        parts.push(`${seconds}s`);
    }

    return parts.join(" ");
}

function getAlertDuration(alert) {
    if (!alert.createdAt) return null;

    const created = new Date(alert.createdAt);

    if (isNaN(created.getTime())) return null;

    let endTime;

    if (getStatus(alert) === "RESOLVED") {
        if (!alert.resolvedAt) return null;

        endTime = new Date(alert.resolvedAt);

        if (isNaN(endTime.getTime())) return null;

    } else {
        endTime = new Date();
    }

    return Math.max(0, endTime.getTime() - created.getTime());
}

function getDurationLabel(alert) {
    const duration = getAlertDuration(alert);

    if (duration === null) return "Duration unavailable";

    const formatted = formatDuration(duration);

    return getStatus(alert) === "RESOLVED"
        ? `Duration: ${formatted}`
        : `Active for ${formatted}`;
}

function getDurationValue(alert) {
    const duration = getAlertDuration(alert);

    return duration === null
        ? "Unavailable"
        : formatDuration(duration);
}

function renderAlertTimeline(alert) {
    const created = formatAlertTime(alert.createdAt);
    const status = getStatus(alert);

    const isResolved = status === "RESOLVED";
    const resolved = alert.resolvedAt
        ? formatAlertTime(alert.resolvedAt)
        : null;

    const secondStepTitle = isResolved
        ? "Alert resolved"
        : "Still active";

    const secondStepTime = isResolved
        ? (resolved || "Resolution time unavailable")
        : "Monitoring in progress";

    const secondDotClass = isResolved
        ? "resolved"
        : "active";

    return `
        <div class="alert-timeline">

            <div class="timeline-item">
                <span class="timeline-dot detected"></span>
                <div>
                    <strong>Alert detected</strong>
                    <small>${escapeHTML(created)}</small>
                </div>
            </div>

            <div class="timeline-item">
                <span class="timeline-dot ${secondDotClass}"></span>
                <div>
                    <strong>${secondStepTitle}</strong>
                    <small>${escapeHTML(secondStepTime)}</small>
                </div>
            </div>

        </div>
    `;
}

function formatPercent(value) {
    const number = Number(value);

    return Number.isFinite(number)
        ? number.toFixed(1) + "%"
        : "--";
}


/* ==========================================
   ALERT FILTERING
========================================== */

function filterAlerts(alerts) {
    return alerts.filter(alert => {

        const matchesSeverity =
            severityFilter === "ALL" ||
            getSeverity(alert) === severityFilter;

        const searchableText = [
            alert.hostname,
            alert.metricType,
            alert.severity,
            alert.status
        ].join(" ").toLowerCase();

        const matchesSearch =
            searchableText.includes(searchQuery);

        return matchesSeverity && matchesSearch;
    });
}


/* ==========================================
   ALERT CARD RENDERING
========================================== */

function renderAlertCards(alerts) {
    if (!alerts.length) {
        return `
            <p class="empty-alert">
                No matching alerts found.
            </p>
        `;
    }

    return alerts.map(alert => {
        const severity = getSeverity(alert).toLowerCase();
        const status = getStatus(alert).toLowerCase();

        const badgeClass = status === "resolved"
            ? "resolved"
            : severity === "critical"
                ? "critical"
                : "warning";

        const value = Number(alert.actualValue);
        const threshold = Number(alert.threshold);

        return `
            <article class="alert-card ${badgeClass}">

                <div class="alert-card-top">

                    <span class="alert-indicator"></span>

                    <span class="alert-badge ${badgeClass}">
                        ${escapeHTML(
                            status === "resolved"
                                ? "RESOLVED"
                                : severity.toUpperCase()
                        )}
                    </span>

                </div>

                <div class="alert-details">

                    <h4>
                        ${escapeHTML(alert.metricType)} Usage
                    </h4>

                    <strong class="alert-value">
                        ${formatPercent(value)}
                    </strong>

                    <p>
                        Host: ${escapeHTML(alert.hostname)}
                    </p>

                    <p>
                        Threshold: ${formatPercent(threshold)}
                    </p>

                    <p class="alert-duration">
                        ${escapeHTML(getDurationLabel(alert))}
                    </p>

                    ${renderAlertTimeline(alert)}

                </div>

            </article>
        `;
    }).join("");
}


/* ==========================================
   ALERT TABLE RENDERING
========================================== */

function renderAlertTable(alerts) {
    if (!alerts.length) {
        return `
            <p class="empty-alert">
                No matching alerts found.
            </p>
        `;
    }

    return `
        <div class="alert-table-wrapper">

            <table class="alert-table">

                <thead>
                    <tr>
                        <th>Metric</th>
                        <th>Hostname</th>
                        <th>Usage</th>
                        <th>Threshold</th>
                        <th>Severity</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Duration</th>
                    </tr>
                </thead>

                <tbody>

                    ${alerts.map(alert => {
                        const severity = getSeverity(alert).toLowerCase();
                        const status = getStatus(alert).toLowerCase();

                        const badgeClass = status === "resolved"
                            ? "resolved"
                            : severity === "critical"
                                ? "critical"
                                : "warning";

                        return `
                            <tr>
                                <td>${escapeHTML(alert.metricType)}</td>
                                <td>${escapeHTML(alert.hostname)}</td>
                                <td>${formatPercent(alert.actualValue)}</td>
                                <td>${formatPercent(alert.threshold)}</td>

                                <td>
                                    <span class="alert-badge ${badgeClass}">
                                        ${escapeHTML(severity.toUpperCase())}
                                    </span>
                                </td>

                                <td>${escapeHTML(status.toUpperCase())}</td>

                                <td>
                                    ${escapeHTML(formatAlertTime(alert.createdAt))}
                                </td>

                                <td>
                                    ${escapeHTML(getDurationValue(alert))}
                                </td>
                            </tr>
                        `;
                    }).join("")}

                </tbody>

            </table>

        </div>
    `;
}


/* ==========================================
   RENDER ALERT SECTIONS
========================================== */

function renderAlerts() {
    const activeContainer = el("activeAlertsList");
    const historyContainer = el("alertHistoryList");

    const filteredActive = filterAlerts(activeAlerts);
    const filteredHistory = filterAlerts(alertHistory);

    const renderer = currentView === "cards"
        ? renderAlertCards
        : renderAlertTable;

    activeContainer.className =
        currentView === "cards"
            ? "alert-grid"
            : "alert-table-container";

    historyContainer.className =
        currentView === "cards"
            ? "alert-history-list"
            : "alert-table-container";

    activeContainer.innerHTML = renderer(filteredActive);
    historyContainer.innerHTML = renderer(filteredHistory);

    el("cardViewBtn").classList.toggle(
        "active",
        currentView === "cards"
    );

    el("tableViewBtn").classList.toggle(
        "active",
        currentView === "table"
    );
}


/* ==========================================
   ALERT SUMMARY COUNTS
========================================== */

function updateAlertSummary() {
    const criticalCount = activeAlerts.filter(
        alert => getSeverity(alert) === "CRITICAL"
    ).length;

    const warningCount = activeAlerts.filter(
        alert => getSeverity(alert) === "WARNING"
    ).length;

    const infoCount = activeAlerts.filter(
        alert => getSeverity(alert) === "INFO"
    ).length;

    const today = new Date().toDateString();

    const resolvedToday = alertHistory.filter(alert =>
        getStatus(alert) === "RESOLVED" &&
        alert.resolvedAt &&
        new Date(alert.resolvedAt).toDateString() === today
    ).length;

    el("activeAlertCount").textContent = activeAlerts.length;
    el("criticalAlertCount").textContent = criticalCount;
    el("warningAlertCount").textContent = warningCount;
    el("infoAlertCount").textContent = infoCount;
    el("resolvedAlertCount").textContent = resolvedToday;

    el("activeAlertLabel").textContent =
        `${activeAlerts.length} active`;
}


/* ==========================================
   FETCH ACTIVE ALERTS
========================================== */

async function fetchActiveAlerts() {
    try {
        const response = await fetch(ACTIVE_ALERTS_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch active alerts");
        }

        activeAlerts = await response.json();

        updateAlertSummary();
        renderAlerts();

    } catch (error) {
        console.error("Active alerts loading failed:", error);

        el("activeAlertsList").innerHTML = `
            <p class="empty-alert">
                Unable to load active alerts.
            </p>
        `;
    }
}


/* ==========================================
   FETCH ALERT HISTORY
========================================== */

async function fetchAlertHistory() {
    try {
        const response = await fetch(ALERT_HISTORY_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch alert history");
        }

        alertHistory = await response.json();

        alertHistory.sort((a, b) => b.id - a.id);

        updateAlertSummary();
        renderAlerts();

    } catch (error) {
        console.error("Alert history loading failed:", error);

        el("alertHistoryList").innerHTML = `
            <p class="empty-alert">
                Unable to load alert history.
            </p>
        `;
    }
}


/* ==========================================
   SEARCH AND FILTER EVENTS
========================================== */

el("alertSearch").addEventListener("input", event => {
    searchQuery = event.target.value.trim().toLowerCase();
    renderAlerts();
});

el("severityFilter").addEventListener("change", event => {
    severityFilter = event.target.value;
    renderAlerts();
});

el("cardViewBtn").addEventListener("click", () => {
    currentView = "cards";
    renderAlerts();
});

el("tableViewBtn").addEventListener("click", () => {
    currentView = "table";
    renderAlerts();
});


/* ==========================================
   AUTOMATIC ALERT REFRESH
========================================== */

async function alertLoop() {
    await Promise.all([
        fetchActiveAlerts(),
        fetchAlertHistory()
    ]);

    setTimeout(alertLoop, 3000);
}


/* ==========================================
   START NODEPULSE
========================================== */

fetchHistory();
loop();
alertLoop();

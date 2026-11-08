/**
 * StudentHub — Analytics Page Logic
 *
 * Data source : GET /api/students  (all student rows from MySQL)
 * Aggregation : client-side — no backend changes required
 * Charts      : Chart.js 4 (loaded via CDN in analytics.html)
 *
 * No hardcoded data. All values derived from live database rows.
 */

'use strict';

/* ── Constants ───────────────────────────────────────────── */
const API_URL = 'http://localhost:3000/api/students';

/* Palette used for department slices / bars.
   Cycles if there are more departments than colours. */
const PALETTE = [
    '#2563EB', '#0891b2', '#7c3aed', '#059669',
    '#d97706', '#dc2626', '#db2777', '#65a30d',
    '#0284c7', '#9333ea', '#16a34a', '#ea580c'
];

/* ── Chart instances (stored so they can be destroyed on refresh) */
let doughnutChart = null;
let barChart      = null;

/* ══════════════════════════════════════════════════════════
   ENTRY POINT
══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function () {
    initSidebar();
    loadAnalytics();

    document.getElementById('refreshBtn').addEventListener('click', function () {
        loadAnalytics();
    });
});

/* ══════════════════════════════════════════════════════════
   DATA FETCH & ORCHESTRATION
══════════════════════════════════════════════════════════ */
async function loadAnalytics() {
    setRefreshDisabled(true);
    showLoading();

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Server responded with status ' + response.status);
        }

        const students = await response.json();

        if (!Array.isArray(students)) {
            throw new Error('Unexpected response format from server.');
        }

        hideLoading();

        if (students.length === 0) {
            showEmpty();
            renderSummaryCards(0, 0, '—', '—');
            setRefreshDisabled(false);
            return;
        }

        const deptData = aggregateByDepartment(students);
        const yearData = aggregateByYear(students);

        renderSummaryCards(students.length, deptData, yearData);
        renderDoughnutChart(deptData);
        renderBarChart(yearData, students.length);
        renderDeptTable(deptData, students.length);
        renderYearTable(yearData, students.length);
        updateTimestamp();
        showCharts();

    } catch (err) {
        console.error('Analytics load error:', err);
        hideLoading();
        showError(err.message);
    }

    setRefreshDisabled(false);
}

/* ══════════════════════════════════════════════════════════
   AGGREGATION — pure functions, no DOM access
══════════════════════════════════════════════════════════ */

/**
 * Groups students by department (case-insensitive).
 * Returns an array sorted descending by count:
 * [ { name: 'CSE', count: 12 }, ... ]
 */
function aggregateByDepartment(students) {
    const map = {};

    students.forEach(function (s) {
        const key = (s.department || 'Unknown').trim().toUpperCase();
        // Display label preserves original casing of first occurrence
        if (!map[key]) {
            map[key] = { name: s.department.trim(), count: 0 };
        }
        map[key].count++;
    });

    return Object.values(map).sort(function (a, b) { return b.count - a.count; });
}

/**
 * Groups students by year 1–5.
 * Returns an array of 5 objects (all years present, count may be 0):
 * [ { year: 1, count: 5 }, { year: 2, count: 3 }, ... ]
 */
function aggregateByYear(students) {
    const map = { 1:0, 2:0, 3:0, 4:0, 5:0 };

    students.forEach(function (s) {
        const y = parseInt(s.year, 10);
        if (y >= 1 && y <= 5) map[y]++;
    });

    return [1, 2, 3, 4, 5].map(function (y) {
        return { year: y, count: map[y] };
    });
}

/* ══════════════════════════════════════════════════════════
   SUMMARY STAT CARDS
══════════════════════════════════════════════════════════ */
function renderSummaryCards(total, deptData, yearData) {
    document.getElementById('cardTotal').textContent = total;

    if (total === 0) {
        document.getElementById('cardDepts').textContent    = 0;
        document.getElementById('cardTopDept').textContent  = '—';
        document.getElementById('cardTopYear').textContent  = '—';
        return;
    }

    document.getElementById('cardDepts').textContent = deptData.length;

    // Top department
    const topDept = deptData[0];
    document.getElementById('cardTopDept').textContent = topDept.name;
    document.getElementById('cardTopDeptSub').textContent =
        topDept.count + ' students (' + pct(topDept.count, total) + '%)';

    // Most populated year
    const topYear = yearData.reduce(function (a, b) { return b.count > a.count ? b : a; });
    document.getElementById('cardTopYear').textContent = 'Year ' + topYear.year;
    document.getElementById('cardTopYearSub').textContent =
        topYear.count + ' students (' + pct(topYear.count, total) + '%)';
}

/* ══════════════════════════════════════════════════════════
   CHARTS
══════════════════════════════════════════════════════════ */
function renderDoughnutChart(deptData) {
    const ctx = document.getElementById('deptChart').getContext('2d');

    if (doughnutChart) { doughnutChart.destroy(); }

    doughnutChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: deptData.map(function (d) { return d.name; }),
            datasets: [{
                data:            deptData.map(function (d) { return d.count; }),
                backgroundColor: deptData.map(function (_, i) { return PALETTE[i % PALETTE.length]; }),
                borderColor:     '#FFFFFF',
                borderWidth:     3,
                hoverOffset:     8
            }]
        },
        options: {
            responsive:          true,
            maintainAspectRatio: false,
            cutout:              '62%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (ctx) {
                            const total = ctx.dataset.data.reduce(function (a, b) { return a + b; }, 0);
                            return ' ' + ctx.label + ': ' + ctx.parsed + ' (' + pct(ctx.parsed, total) + '%)';
                        }
                    }
                }
            }
        }
    });
}

function renderBarChart(yearData, total) {
    const ctx = document.getElementById('yearChart').getContext('2d');

    if (barChart) { barChart.destroy(); }

    barChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: yearData.map(function (y) { return 'Year ' + y.year; }),
            datasets: [{
                label:           'Students',
                data:            yearData.map(function (y) { return y.count; }),
                backgroundColor: yearData.map(function (_, i) { return PALETTE[i % PALETTE.length]; }),
                borderColor:     yearData.map(function (_, i) { return PALETTE[i % PALETTE.length]; }),
                borderWidth:     0,
                borderRadius:    6,
                borderSkipped:   false
            }]
        },
        options: {
            responsive:          true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (ctx) {
                            return ' ' + ctx.parsed.y + ' students (' + pct(ctx.parsed.y, total) + '%)';
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { font: { size: 13 }, color: '#475569' }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        font: { size: 12 },
                        color: '#94a3b8',
                        callback: function (v) { return Number.isInteger(v) ? v : ''; }
                    },
                    grid: { color: '#f1f5f9' }
                }
            }
        }
    });
}

/* ══════════════════════════════════════════════════════════
   LEGEND / SUMMARY TABLES
══════════════════════════════════════════════════════════ */
function renderDeptTable(deptData, total) {
    const tbody = document.getElementById('deptTableBody');
    tbody.innerHTML = '';

    deptData.forEach(function (d, i) {
        const colour = PALETTE[i % PALETTE.length];
        const share  = pct(d.count, total);

        const tr = document.createElement('tr');
        tr.innerHTML =
            '<td>' +
                '<span class="swatch" style="background:' + colour + '"></span>' +
                escHtml(d.name) +
            '</td>' +
            '<td style="text-align:right; font-weight:600;">' + d.count + '</td>' +
            '<td style="min-width:130px;">' +
                '<div class="pct-bar-wrap">' +
                    '<div class="pct-bar-track">' +
                        '<div class="pct-bar-fill" style="width:' + share + '%; background:' + colour + ';"></div>' +
                    '</div>' +
                    '<span class="pct-label">' + share + '%</span>' +
                '</div>' +
            '</td>';

        tbody.appendChild(tr);
    });
}

function renderYearTable(yearData, total) {
    const tbody = document.getElementById('yearTableBody');
    tbody.innerHTML = '';

    yearData.forEach(function (y, i) {
        const colour = PALETTE[i % PALETTE.length];
        const share  = pct(y.count, total);

        const tr = document.createElement('tr');
        tr.innerHTML =
            '<td style="font-weight:600;">' +
                '<span class="swatch" style="background:' + colour + '"></span>' +
                'Year ' + y.year +
            '</td>' +
            '<td style="text-align:right; font-weight:600;">' + y.count + '</td>' +
            '<td style="min-width:130px;">' +
                '<div class="pct-bar-wrap">' +
                    '<div class="pct-bar-track">' +
                        '<div class="pct-bar-fill" style="width:' + share + '%; background:' + colour + ';"></div>' +
                    '</div>' +
                    '<span class="pct-label">' + share + '%</span>' +
                '</div>' +
            '</td>';

        tbody.appendChild(tr);
    });
}

/* ══════════════════════════════════════════════════════════
   UI STATE HELPERS
══════════════════════════════════════════════════════════ */
function showLoading() {
    document.getElementById('loadingState').style.display  = 'flex';
    document.getElementById('errorState').style.display   = 'none';
    document.getElementById('emptyState').style.display   = 'none';
    document.getElementById('chartsArea').style.display   = 'none';
}

function hideLoading() {
    document.getElementById('loadingState').style.display = 'none';
}

function showError(msg) {
    const el = document.getElementById('errorState');
    el.querySelector('.error-msg').textContent = msg || 'Unable to load student data.';
    el.style.display = 'block';
}

function showEmpty() {
    document.getElementById('emptyState').style.display = 'flex';
}

function showCharts() {
    document.getElementById('chartsArea').style.display = 'flex';
}

function setRefreshDisabled(disabled) {
    document.getElementById('refreshBtn').disabled = disabled;
}

function updateTimestamp() {
    const now = new Date();
    const fmt = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    document.getElementById('lastUpdated').textContent = 'Last updated: ' + fmt;
}

/* ══════════════════════════════════════════════════════════
   SIDEBAR TOGGLE (mirrors dashboard.html inline script)
══════════════════════════════════════════════════════════ */
function initSidebar() {
    var toggle  = document.getElementById('sidebarToggle');
    var sidebar = document.getElementById('dbSidebar');
    var overlay = document.getElementById('sidebarOverlay');

    function openSidebar() {
        sidebar.classList.add('open');
        overlay.classList.add('visible');
        toggle.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
    }

    function closeSidebar() {
        sidebar.classList.remove('open');
        overlay.classList.remove('visible');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
    }

    toggle.addEventListener('click', function () {
        sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
    });

    overlay.addEventListener('click', closeSidebar);

    sidebar.querySelectorAll('.nav-link').forEach(function (link) {
        link.addEventListener('click', function () {
            if (window.innerWidth <= 768) closeSidebar();
        });
    });
}

/* ══════════════════════════════════════════════════════════
   UTILITIES
══════════════════════════════════════════════════════════ */

/** Returns percentage rounded to 1 decimal place. */
function pct(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 1000) / 10;
}

/** Escapes HTML special characters to prevent XSS in innerHTML. */
function escHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

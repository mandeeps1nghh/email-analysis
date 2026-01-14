// State
let selectedFile = null;
let analysisResults = null;
let charts = {
    sentiment: null,
    trend: null,
    domain: null
};


// DOM Elements
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const loadingOverlay = document.getElementById('loadingOverlay');
const resultsSection = document.getElementById('resultsSection');

// Upload Area Interactions
uploadArea.addEventListener('click', () => fileInput.click());

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFileSelect(files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
    }
});

function handleFileSelect(file) {
    if (!file.name.endsWith('.mbox')) {
        alert('Please select a valid MBOX file');
        return;
    }

    selectedFile = file;
    uploadArea.classList.add('has-file');
    uploadArea.querySelector('h3').textContent = file.name;
    uploadArea.querySelector('p').textContent = `${(file.size / 1024).toFixed(2)} KB`;
    analyzeBtn.disabled = false;

    // Reset previous results
    resetResults();
}

function resetResults() {
    analysisResults = null;
    resultsSection.style.display = 'none';

    // Reset header stats
    document.getElementById('totalEmails').textContent = '0';

    // Reset sentiment overview
    document.getElementById('positiveCount').textContent = '0';
    document.getElementById('positivePercent').textContent = '0%';
    document.getElementById('neutralCount').textContent = '0';
    document.getElementById('neutralPercent').textContent = '0%';
    document.getElementById('negativeCount').textContent = '0';
    document.getElementById('negativePercent').textContent = '0%';

    // Clear tables
    document.getElementById('summaryTableBody').innerHTML = '';
    document.getElementById('emailsTableBody').innerHTML = '';
}

// Analyze Button
analyzeBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    loadingOverlay.classList.add('active');

    try {
        // Simulate analysis (in real implementation, this would call Python backend)
        await simulateAnalysis();

        // Display results
        displayResults();

        // Show results section
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        alert('Error analyzing emails: ' + error.message);
    } finally {
        loadingOverlay.classList.remove('active');
    }
});

async function simulateAnalysis() {
    try {
        // Create FormData to send file
        const formData = new FormData();
        formData.append('file', selectedFile);

        // Call Python backend API
        const response = await fetch('http://localhost:5000/api/analyze', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Analysis failed');
        }

        const data = await response.json();
        analysisResults = data;

    } catch (error) {
        console.error('Analysis error:', error);
        throw error;
    }
}

function displayResults() {
    // Calculate totals
    const totalEmails = analysisResults.emails.length;
    const positiveCount = analysisResults.emails.filter(e => e.sentiment === 'positive').length;
    const neutralCount = analysisResults.emails.filter(e => e.sentiment === 'neutral').length;
    const negativeCount = analysisResults.emails.filter(e => e.sentiment === 'negative').length;

    // Update header stats
    document.getElementById('totalEmails').textContent = totalEmails;

    // Update sentiment overview
    document.getElementById('positiveCount').textContent = positiveCount;
    document.getElementById('positivePercent').textContent = `${((positiveCount / totalEmails) * 100).toFixed(1)}%`;

    document.getElementById('neutralCount').textContent = neutralCount;
    document.getElementById('neutralPercent').textContent = `${((neutralCount / totalEmails) * 100).toFixed(1)}%`;

    document.getElementById('negativeCount').textContent = negativeCount;
    document.getElementById('negativePercent').textContent = `${((negativeCount / totalEmails) * 100).toFixed(1)}%`;

    // Populate quarterly summary table
    const summaryTableBody = document.getElementById('summaryTableBody');
    summaryTableBody.innerHTML = '';

    analysisResults.summary.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${row.domain}</td>
            <td>${row.year}</td>
            <td>${row.quarter}</td>
            <td><span class="sentiment-badge positive">${row.positive}</span></td>
            <td><span class="sentiment-badge neutral">${row.neutral}</span></td>
            <td><span class="sentiment-badge negative">${row.negative}</span></td>
            <td><strong>${row.total}</strong></td>
        `;
        summaryTableBody.appendChild(tr);
    });

    // Populate emails table
    const emailsTableBody = document.getElementById('emailsTableBody');
    emailsTableBody.innerHTML = '';

    analysisResults.emails.forEach(email => {
        const tr = document.createElement('tr');
        const date = new Date(email.date);
        const formattedDate = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        tr.innerHTML = `
            <td>${email.id}</td>
            <td>${formattedDate}</td>
            <td>${email.domain}</td>
            <td>${email.subject}</td>
            <td><span class="sentiment-badge ${email.sentiment}">${email.sentiment}</span></td>
            <td><span class="keywords">${email.keywords || '-'}</span></td>
        `;
        emailsTableBody.appendChild(tr);
    });

    // Initialize filters after displaying results
    initializeFilters();

    // Render charts
    renderCharts();
}

// Chart Rendering Functions
function renderCharts() {
    renderSentimentChart();
    renderTrendChart();
    renderDomainChart();
}

function renderSentimentChart() {
    const ctx = document.getElementById('sentimentChart').getContext('2d');

    // Destroy existing chart
    if (charts.sentiment) {
        charts.sentiment.destroy();
    }

    const positiveCount = analysisResults.emails.filter(e => e.sentiment === 'positive').length;
    const neutralCount = analysisResults.emails.filter(e => e.sentiment === 'neutral').length;
    const negativeCount = analysisResults.emails.filter(e => e.sentiment === 'negative').length;

    charts.sentiment = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Positive', 'Neutral', 'Negative'],
            datasets: [{
                data: [positiveCount, neutralCount, negativeCount],
                backgroundColor: [
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(107, 114, 128, 0.8)',
                    'rgba(239, 68, 68, 0.8)'
                ],
                borderColor: [
                    '#10b981',
                    '#6b7280',
                    '#ef4444'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#cbd5e1',
                        padding: 15,
                        font: {
                            size: 12,
                            family: 'Inter'
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: true,
                    callbacks: {
                        label: function (context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function renderTrendChart() {
    const ctx = document.getElementById('trendChart').getContext('2d');

    // Destroy existing chart
    if (charts.trend) {
        charts.trend.destroy();
    }

    // Aggregate data by year and quarter
    const trendData = {};
    analysisResults.emails.forEach(email => {
        const key = `${email.year} ${email.quarter}`;
        if (!trendData[key]) {
            trendData[key] = { positive: 0, neutral: 0, negative: 0, year: email.year, quarter: email.quarter };
        }
        trendData[key][email.sentiment]++;
    });

    // Sort by year and quarter
    const sortedKeys = Object.keys(trendData).sort((a, b) => {
        const [yearA, quarterA] = a.split(' ');
        const [yearB, quarterB] = b.split(' ');
        if (yearA !== yearB) return yearA - yearB;
        return quarterA.localeCompare(quarterB);
    });

    const labels = sortedKeys;
    const positiveData = sortedKeys.map(key => trendData[key].positive);
    const neutralData = sortedKeys.map(key => trendData[key].neutral);
    const negativeData = sortedKeys.map(key => trendData[key].negative);

    charts.trend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Positive',
                    data: positiveData,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: true,
                    borderWidth: 2
                },
                {
                    label: 'Neutral',
                    data: neutralData,
                    borderColor: '#6b7280',
                    backgroundColor: 'rgba(107, 114, 128, 0.1)',
                    tension: 0.4,
                    fill: true,
                    borderWidth: 2
                },
                {
                    label: 'Negative',
                    data: negativeData,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4,
                    fill: true,
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#cbd5e1',
                        padding: 15,
                        font: {
                            size: 12,
                            family: 'Inter'
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#cbd5e1',
                        font: {
                            size: 11,
                            family: 'Inter'
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: '#cbd5e1',
                        font: {
                            size: 11,
                            family: 'Inter'
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                }
            }
        }
    });
}

function renderDomainChart() {
    const ctx = document.getElementById('domainChart').getContext('2d');

    // Destroy existing chart
    if (charts.domain) {
        charts.domain.destroy();
    }

    // Aggregate data by domain
    const domainData = {};
    analysisResults.emails.forEach(email => {
        if (!domainData[email.domain]) {
            domainData[email.domain] = { positive: 0, neutral: 0, negative: 0 };
        }
        domainData[email.domain][email.sentiment]++;
    });

    // Get top 10 domains by total emails
    const sortedDomains = Object.entries(domainData)
        .map(([domain, sentiments]) => ({
            domain,
            total: sentiments.positive + sentiments.neutral + sentiments.negative,
            ...sentiments
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 10);

    const labels = sortedDomains.map(d => d.domain);
    const positiveData = sortedDomains.map(d => d.positive);
    const neutralData = sortedDomains.map(d => d.neutral);
    const negativeData = sortedDomains.map(d => d.negative);

    charts.domain = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Positive',
                    data: positiveData,
                    backgroundColor: 'rgba(16, 185, 129, 0.8)',
                    borderColor: '#10b981',
                    borderWidth: 1
                },
                {
                    label: 'Neutral',
                    data: neutralData,
                    backgroundColor: 'rgba(107, 114, 128, 0.8)',
                    borderColor: '#6b7280',
                    borderWidth: 1
                },
                {
                    label: 'Negative',
                    data: negativeData,
                    backgroundColor: 'rgba(239, 68, 68, 0.8)',
                    borderColor: '#ef4444',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#cbd5e1',
                        padding: 15,
                        font: {
                            size: 12,
                            family: 'Inter'
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    stacked: true,
                    ticks: {
                        color: '#cbd5e1',
                        font: {
                            size: 10,
                            family: 'Inter'
                        },
                        maxRotation: 45,
                        minRotation: 45
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                y: {
                    stacked: true,
                    beginAtZero: true,
                    ticks: {
                        color: '#cbd5e1',
                        font: {
                            size: 11,
                            family: 'Inter'
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                }
            }
        }
    });
}


// Filter State
let currentFilters = {
    sentiment: 'all',
    domain: 'all',
    year: 'all',
    quarter: 'all'
};

function initializeFilters() {
    // Populate domain filter
    const domains = [...new Set(analysisResults.emails.map(e => e.domain))].sort();
    const domainFilter = document.getElementById('domainFilter');
    domainFilter.innerHTML = '<option value="all">All Domains</option>';
    domains.forEach(domain => {
        const option = document.createElement('option');
        option.value = domain;
        option.textContent = domain;
        domainFilter.appendChild(option);
    });

    // Populate year filter
    const years = [...new Set(analysisResults.emails.map(e => e.year))].sort((a, b) => b - a);
    const yearFilter = document.getElementById('yearFilter');
    yearFilter.innerHTML = '<option value="all">All Years</option>';
    years.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearFilter.appendChild(option);
    });

    // Sentiment filter buttons
    const sentimentBtns = document.querySelectorAll('[data-filter="sentiment"]');
    sentimentBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            sentimentBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilters.sentiment = btn.dataset.value;
            applyFilters();
        });
    });

    // Dropdown filters
    domainFilter.addEventListener('change', (e) => {
        currentFilters.domain = e.target.value;
        applyFilters();
    });

    yearFilter.addEventListener('change', (e) => {
        currentFilters.year = e.target.value;
        applyFilters();
    });

    document.getElementById('quarterFilter').addEventListener('change', (e) => {
        currentFilters.quarter = e.target.value;
        applyFilters();
    });

    // Reset filters button
    document.getElementById('resetFilters').addEventListener('click', () => {
        currentFilters = {
            sentiment: 'all',
            domain: 'all',
            year: 'all',
            quarter: 'all'
        };

        // Reset UI
        sentimentBtns.forEach(b => b.classList.remove('active'));
        sentimentBtns[0].classList.add('active');
        domainFilter.value = 'all';
        yearFilter.value = 'all';
        document.getElementById('quarterFilter').value = 'all';

        applyFilters();
    });
}

function applyFilters() {
    const emailRows = document.querySelectorAll('#emailsTableBody tr');

    emailRows.forEach((row, index) => {
        const email = analysisResults.emails[index];
        let show = true;

        // Sentiment filter
        if (currentFilters.sentiment !== 'all' && email.sentiment !== currentFilters.sentiment) {
            show = false;
        }

        // Domain filter
        if (currentFilters.domain !== 'all' && email.domain !== currentFilters.domain) {
            show = false;
        }

        // Year filter
        if (currentFilters.year !== 'all' && email.year.toString() !== currentFilters.year) {
            show = false;
        }

        // Quarter filter
        if (currentFilters.quarter !== 'all' && email.quarter !== currentFilters.quarter) {
            show = false;
        }

        row.classList.toggle('hidden', !show);
    });

    // Update sentiment counts based on visible emails
    updateFilteredCounts();

    // Update charts with filtered data
    updateChartsWithFilteredData();
}

function updateFilteredCounts() {
    const visibleRows = document.querySelectorAll('#emailsTableBody tr:not(.hidden)');
    const visibleEmails = Array.from(visibleRows).map((row, index) => {
        // Find the corresponding email
        const allRows = document.querySelectorAll('#emailsTableBody tr');
        const actualIndex = Array.from(allRows).indexOf(row);
        return analysisResults.emails[actualIndex];
    });

    const totalVisible = visibleEmails.length;
    const positiveCount = visibleEmails.filter(e => e.sentiment === 'positive').length;
    const neutralCount = visibleEmails.filter(e => e.sentiment === 'neutral').length;
    const negativeCount = visibleEmails.filter(e => e.sentiment === 'negative').length;

    // Update header
    document.getElementById('totalEmails').textContent = totalVisible;

    // Update overview cards
    document.getElementById('positiveCount').textContent = positiveCount;
    document.getElementById('positivePercent').textContent = totalVisible > 0 ? `${((positiveCount / totalVisible) * 100).toFixed(1)}%` : '0%';

    document.getElementById('neutralCount').textContent = neutralCount;
    document.getElementById('neutralPercent').textContent = totalVisible > 0 ? `${((neutralCount / totalVisible) * 100).toFixed(1)}%` : '0%';

    document.getElementById('negativeCount').textContent = negativeCount;
    document.getElementById('negativePercent').textContent = totalVisible > 0 ? `${((negativeCount / totalVisible) * 100).toFixed(1)}%` : '0%';

    // Rebuild quarterly summary table based on filtered emails
    updateQuarterlySummary(visibleEmails);
}

function updateQuarterlySummary(emails) {
    const summaryMap = {};

    // Aggregate filtered emails by domain/year/quarter
    emails.forEach(email => {
        const key = `${email.domain}-${email.year}-${email.quarter}`;
        if (!summaryMap[key]) {
            summaryMap[key] = {
                domain: email.domain,
                year: email.year,
                quarter: email.quarter,
                positive: 0,
                neutral: 0,
                negative: 0,
                total: 0
            };
        }
        summaryMap[key][email.sentiment]++;
        summaryMap[key].total++;
    });

    // Convert to array and sort
    const summaryData = Object.values(summaryMap).sort((a, b) => {
        if (a.year !== b.year) return b.year - a.year;
        if (a.quarter !== b.quarter) return b.quarter.localeCompare(a.quarter);
        return a.domain.localeCompare(b.domain);
    });

    // Update the table
    const summaryTableBody = document.getElementById('summaryTableBody');
    summaryTableBody.innerHTML = '';

    if (summaryData.length === 0) {
        // Show "no results" message
        const tr = document.createElement('tr');
        tr.innerHTML = '<td colspan="7" style="text-align: center; color: var(--text-secondary); padding: 2rem;">No results match the current filters</td>';
        summaryTableBody.appendChild(tr);
    } else {
        summaryData.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.domain}</td>
                <td>${row.year}</td>
                <td>${row.quarter}</td>
                <td><span class="sentiment-badge positive">${row.positive}</span></td>
                <td><span class="sentiment-badge neutral">${row.neutral}</span></td>
                <td><span class="sentiment-badge negative">${row.negative}</span></td>
                <td><strong>${row.total}</strong></td>
            `;
            summaryTableBody.appendChild(tr);
        });
    }
}


// Add smooth scroll behavior
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

function updateChartsWithFilteredData() {
    // Get visible emails
    const visibleRows = document.querySelectorAll('#emailsTableBody tr:not(.hidden)');
    const visibleEmails = Array.from(visibleRows).map((row) => {
        const allRows = document.querySelectorAll('#emailsTableBody tr');
        const actualIndex = Array.from(allRows).indexOf(row);
        return analysisResults.emails[actualIndex];
    });

    // Update sentiment chart
    const positiveCount = visibleEmails.filter(e => e.sentiment === 'positive').length;
    const neutralCount = visibleEmails.filter(e => e.sentiment === 'neutral').length;
    const negativeCount = visibleEmails.filter(e => e.sentiment === 'negative').length;

    if (charts.sentiment) {
        charts.sentiment.data.datasets[0].data = [positiveCount, neutralCount, negativeCount];
        charts.sentiment.update();
    }

    // Update trend chart
    const trendData = {};
    visibleEmails.forEach(email => {
        const key = `${email.year} ${email.quarter}`;
        if (!trendData[key]) {
            trendData[key] = { positive: 0, neutral: 0, negative: 0 };
        }
        trendData[key][email.sentiment]++;
    });

    const sortedKeys = Object.keys(trendData).sort((a, b) => {
        const [yearA, quarterA] = a.split(' ');
        const [yearB, quarterB] = b.split(' ');
        if (yearA !== yearB) return yearA - yearB;
        return quarterA.localeCompare(quarterB);
    });

    if (charts.trend) {
        charts.trend.data.labels = sortedKeys;
        charts.trend.data.datasets[0].data = sortedKeys.map(key => trendData[key].positive);
        charts.trend.data.datasets[1].data = sortedKeys.map(key => trendData[key].neutral);
        charts.trend.data.datasets[2].data = sortedKeys.map(key => trendData[key].negative);
        charts.trend.update();
    }

    // Update domain chart
    const domainData = {};
    visibleEmails.forEach(email => {
        if (!domainData[email.domain]) {
            domainData[email.domain] = { positive: 0, neutral: 0, negative: 0 };
        }
        domainData[email.domain][email.sentiment]++;
    });

    const sortedDomains = Object.entries(domainData)
        .map(([domain, sentiments]) => ({
            domain,
            total: sentiments.positive + sentiments.neutral + sentiments.negative,
            ...sentiments
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 10);

    if (charts.domain) {
        charts.domain.data.labels = sortedDomains.map(d => d.domain);
        charts.domain.data.datasets[0].data = sortedDomains.map(d => d.positive);
        charts.domain.data.datasets[1].data = sortedDomains.map(d => d.neutral);
        charts.domain.data.datasets[2].data = sortedDomains.map(d => d.negative);
        charts.domain.update();
    }
}

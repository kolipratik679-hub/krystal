/* ============================================================
   KRYSTAL ATTENDANCE SYSTEM - Frontend Logic
   ============================================================ */

/* --- Credentials Map --- */
var VALID_CREDENTIALS = [
    { username: 'admin@morning', password: 'krystal@first', shift: 'morning', role: 'shift' },
    { username: 'admin@afternoon', password: 'krystal@second', shift: 'afternoon', role: 'shift' },
    { username: 'admin@night', password: 'krystal@third', shift: 'night', role: 'shift' },
    { username: 'admin@krystal', password: 'mainadmin@8989', shift: 'all', role: 'admin' }
];

/* --- Session Helpers --- */
function getSession() {
    var s = sessionStorage.getItem('krystalSession');
    return s ? JSON.parse(s) : null;
}
function setSession(data) {
    sessionStorage.setItem('krystalSession', JSON.stringify(data));
}
function clearSession() {
    sessionStorage.removeItem('krystalSession');
}
function getShiftLabel(shift) {
    if (shift === 'morning') return 'Morning Shift';
    if (shift === 'afternoon') return 'Afternoon Shift';
    if (shift === 'night') return 'Night Shift';
    if (shift === 'all') return 'Main Admin';
    return 'Unknown';
}

/* --- Auth Guard --- */
function requireAuth() {
    var session = getSession();
    if (!session) {
        window.location.replace('index.html');
        return null;
    }
    return session;
}

/* ============================================================
   DOMContentLoaded
   ============================================================ */
document.addEventListener('DOMContentLoaded', function() {
    var datePickers = document.querySelectorAll('input[type="date"]');
    if (datePickers.length > 0) {
        var today = new Date().toISOString().split('T')[0];
        datePickers.forEach(function(picker) {
            if (!picker.value) { picker.value = today; }
        });
    }

    var currentPage = detectPage();

    if (currentPage === 'login') {
        initLogin();
        return;
    }

    // All other pages require auth
    var session = requireAuth();
    if (!session) return;

    // Update shift badge on all protected pages
    updateShiftBadge(session);

    // Bind logout buttons
    var logoutBtns = document.querySelectorAll('.logout-btn');
    logoutBtns.forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            clearSession();
            window.location.replace('index.html');
        });
    });

    if (currentPage === 'dashboard') {
        initDashboard(session);
    } else if (currentPage === 'add-attendance') {
        initAddAttendance(session);
    } else if (currentPage === 'preview') {
        initPreview(session);
    }
});

/* ============================================================
   HELPERS
   ============================================================ */
function detectPage() {
    if (document.getElementById('login-form')) {
        return 'login';
    }
    if (document.getElementById('staff-name') && document.getElementById('staff-id')) {
        return 'add-attendance';
    }
    if (document.querySelector('.preview-stats')) {
        return 'preview';
    }
    var cardHeader = document.querySelector('.card-header h3');
    if (cardHeader && cardHeader.textContent.includes('Saved Attendance Records')) {
        return 'dashboard';
    }
    return 'unknown';
}

function updateShiftBadge(session) {
    var badges = document.querySelectorAll('.shift-badge');
    badges.forEach(function(badge) {
        badge.textContent = getShiftLabel(session.shift);
    });
}

function getAllRecords() {
    var data = localStorage.getItem('krystalRecords');
    return data ? JSON.parse(data) : [];
}

function saveAllRecords(records) {
    localStorage.setItem('krystalRecords', JSON.stringify(records));
}

function formatDate(dateStr) {
    var d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
}

function downloadFile(content, filename, mimeType) {
    var blob = new Blob([content], { type: mimeType });
    var url = window.URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

function generateCsv(employees, date) {
    var csv = 'Serial Number,Name,ID,Post,Status\n';
    employees.forEach(function(staff, i) {
        var post = staff.post.charAt(0).toUpperCase() + staff.post.slice(1);
        var status = staff.status ? (staff.status.charAt(0).toUpperCase() + staff.status.slice(1)) : 'Present';
        csv += (i + 1) + ',"' + staff.name + '",' + staff.id + ',' + post + ',' + status + '\n';
    });
    return csv;
}

function getPostIcon(post) {
    var p = post.toLowerCase();
    if (p === 'guard') return 'fa-user-shield';
    if (p === 'supervisor') return 'fa-clipboard-user';
    if (p === 'bouncer') return 'fa-user-ninja';
    if (p === 'incharge') return 'fa-user-tie';
    if (p === 'driver') return 'fa-car';
    return 'fa-user';
}

function getStatusBadge(status) {
    if (status === 'absent') {
        return '<span class="badge badge-danger">Absent</span>';
    } else if (status === 'halfday') {
        return '<span class="badge badge-warning" style="background: #f59e0b; color: white;">Half Day</span>';
    }
    return '<span class="badge badge-success">Present</span>';
}

function getRecordsForSession(session) {
    var all = getAllRecords();
    if (session.role === 'admin') return all;
    return all.filter(function(r) { return r.shift === session.shift; });
}

/* ============================================================
   0. LOGIN PAGE
   ============================================================ */
function initLogin() {
    // If already logged in, redirect to dashboard
    if (getSession()) {
        window.location.replace('dashboard.html');
        return;
    }

    var loginInput = document.getElementById('username');
    if (loginInput) loginInput.focus();

    var form = document.getElementById('login-form');
    var errorBox = document.getElementById('login-error');
    var errorText = document.getElementById('login-error-text');

    function showError(msg) {
        errorText.textContent = msg;
        errorBox.style.display = 'block';
    }
    function hideError() {
        errorBox.style.display = 'none';
    }

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        hideError();

        var username = document.getElementById('username').value.trim();
        var password = document.getElementById('password').value.trim();

        if (!username || !password) {
            showError('Please enter both username and password.');
            return;
        }

        var match = null;
        for (var i = 0; i < VALID_CREDENTIALS.length; i++) {
            if (VALID_CREDENTIALS[i].username === username && VALID_CREDENTIALS[i].password === password) {
                match = VALID_CREDENTIALS[i];
                break;
            }
        }

        if (!match) {
            showError('Invalid username or password. Please try again.');
            return;
        }

        setSession({ username: match.username, shift: match.shift, role: match.role });
        window.location.href = 'dashboard.html';
    });
}

/* ============================================================
   1. DASHBOARD PAGE
   ============================================================ */
function initDashboard(session) {
    var tbody = document.querySelector('.table-responsive tbody');
    var dateFilter = document.querySelector('.action-bar-left input[type="date"]');
    var shiftFilter = document.getElementById('shift-filter');

    // Show shift filter only for admin
    if (shiftFilter && session.role === 'admin') {
        shiftFilter.style.display = '';
    }

    function renderDashboard() {
        var records = getAllRecords();
        var filterDate = dateFilter ? dateFilter.value : '';
        var filterShift = (shiftFilter && session.role === 'admin') ? shiftFilter.value : '';
        tbody.innerHTML = '';

        // Shift isolation
        var filtered = records;
        if (session.role !== 'admin') {
            filtered = filtered.filter(function(r) { return r.shift === session.shift; });
        } else if (filterShift) {
            filtered = filtered.filter(function(r) { return r.shift === filterShift; });
        }

        // Date filter
        if (filterDate) {
            filtered = filtered.filter(function(r) { return r.date === filterDate; });
        }

        if (filtered.length === 0) {
            var emptyTr = document.createElement('tr');
            emptyTr.innerHTML = '<td colspan="2" style="text-align: center; color: var(--text-muted); padding: 2rem;">No attendance records found.</td>';
            tbody.appendChild(emptyTr);
            return;
        }

        filtered.forEach(function(record) {
            var origIndex = records.indexOf(record);
            var shiftLabel = getShiftLabel(record.shift);
            var tr = document.createElement('tr');
            tr.innerHTML =
                '<td>' +
                    '<strong>' + formatDate(record.date) + '</strong>' +
                    '<div style="font-size: 0.85rem; color: var(--text-muted);"><i class="fa-solid fa-users"></i> ' + record.employees.length + ' Staff &middot; ' + shiftLabel + '</div>' +
                '</td>' +
                '<td style="text-align: right;">' +
                    '<div class="flex justify-end gap-2">' +
                        '<button class="btn btn-outline btn-icon dash-edit-btn" data-index="' + origIndex + '" title="Edit">' +
                            '<i class="fa-solid fa-pen"></i>' +
                        '</button>' +
                        '<button class="btn btn-outline btn-icon dash-csv-btn" data-index="' + origIndex + '" title="Download CSV">' +
                            '<i class="fa-solid fa-file-csv"></i>' +
                        '</button>' +
                        '<button class="btn btn-danger btn-icon dash-delete-btn" data-index="' + origIndex + '" title="Delete">' +
                            '<i class="fa-regular fa-trash-can"></i>' +
                        '</button>' +
                    '</div>' +
                '</td>';
            tbody.appendChild(tr);
        });

        // Edit buttons
        tbody.querySelectorAll('.dash-edit-btn').forEach(function(btn) {
            btn.addEventListener('click', function() {
                var i = parseInt(btn.getAttribute('data-index'));
                localStorage.setItem('editRecordIndex', i);
                window.location.href = 'add-attendance.html';
            });
        });
        // CSV buttons
        tbody.querySelectorAll('.dash-csv-btn').forEach(function(btn) {
            btn.addEventListener('click', function() {
                var i = parseInt(btn.getAttribute('data-index'));
                var rec = getAllRecords()[i];
                if (rec) {
                    var csv = generateCsv(rec.employees, rec.date);
                    downloadFile(csv, 'attendance_' + rec.date + '.csv', 'text/csv');
                }
            });
        });
        // Delete buttons
        tbody.querySelectorAll('.dash-delete-btn').forEach(function(btn) {
            btn.addEventListener('click', function() {
                if (!confirm('Are you sure you want to delete this attendance record?')) return;
                var i = parseInt(btn.getAttribute('data-index'));
                var recs = getAllRecords();
                recs.splice(i, 1);
                saveAllRecords(recs);
                renderDashboard();
            });
        });
    }

    if (dateFilter) {
        dateFilter.value = '';
        dateFilter.addEventListener('change', renderDashboard);
    }
    if (shiftFilter) {
        shiftFilter.addEventListener('change', renderDashboard);
    }

    renderDashboard();
}

/* ============================================================
   2. ADD ATTENDANCE PAGE
   ============================================================ */
function initAddAttendance(session) {
    var form = document.querySelector('form.form-grid');
    var nameInput = document.getElementById('staff-name');
    var idInput = document.getElementById('staff-id');
    var postSelect = document.getElementById('staff-post');
    var statusSelect = document.getElementById('staff-status');
    var submitBtn = form.querySelector('button[type="submit"]');
    var tbody = document.querySelector('.table-responsive tbody');
    var searchInput = document.querySelector('.action-bar-left input[type="text"]');
    var dateInput = document.getElementById('attendance-date');

    var previewBtn = document.querySelector('a[href="preview.html"]');
    var finalSaveBtn = document.querySelector('a[href="dashboard.html"].btn-success');

    var allOutlineBtns = Array.from(document.querySelectorAll('button.btn-outline'));
    var exportCsvBtn = allOutlineBtns.find(function(b) { return b.textContent.includes('Export CSV'); });
    var downloadPdfBtn = allOutlineBtns.find(function(b) { return b.textContent.includes('Download PDF'); });

    var attendanceData = [];
    var editIndex = -1;

    // Check if editing existing record from dashboard
    var editRecordIndex = localStorage.getItem('editRecordIndex');
    if (editRecordIndex !== null) {
        var records = getAllRecords();
        var idx = parseInt(editRecordIndex);
        if (records[idx]) {
            attendanceData = records[idx].employees.slice();
            if (dateInput) { dateInput.value = records[idx].date; }
        }
        localStorage.removeItem('editRecordIndex');
    }

    function renderTable() {
        var searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
        tbody.innerHTML = '';
        var serial = 1;

        attendanceData.forEach(function(staff, index) {
            var matchesSearch = staff.name.toLowerCase().includes(searchTerm) ||
                                staff.id.toString().toLowerCase().includes(searchTerm);
            if (!matchesSearch) return;

            var iconClass = getPostIcon(staff.post);
            var displayPost = staff.post.charAt(0).toUpperCase() + staff.post.slice(1);
            var statusBadge = getStatusBadge(staff.status);

            var tr = document.createElement('tr');
            tr.innerHTML =
                '<td>' + (serial++) + '</td>' +
                '<td><i class="fa-solid ' + iconClass + '" style="color: var(--text-muted); margin-right: 8px;"></i> ' + staff.name + '</td>' +
                '<td>' + staff.id + '</td>' +
                '<td>' + displayPost + '</td>' +
                '<td>' + statusBadge + '</td>' +
                '<td style="text-align: right;">' +
                    '<div class="flex justify-end gap-2">' +
                        '<button type="button" class="btn btn-outline btn-icon edit-btn" data-index="' + index + '" title="Edit">' +
                            '<i class="fa-solid fa-pen"></i>' +
                        '</button>' +
                        '<button type="button" class="btn btn-danger btn-icon delete-btn" data-index="' + index + '" title="Delete">' +
                            '<i class="fa-regular fa-trash-can"></i>' +
                        '</button>' +
                    '</div>' +
                '</td>';
            tbody.appendChild(tr);
        });

        tbody.querySelectorAll('.edit-btn').forEach(function(btn) {
            btn.addEventListener('click', function() {
                editStaff(parseInt(btn.getAttribute('data-index')));
            });
        });
        tbody.querySelectorAll('.delete-btn').forEach(function(btn) {
            btn.addEventListener('click', function() {
                deleteStaff(parseInt(btn.getAttribute('data-index')));
            });
        });
    }

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        var name = nameInput.value.trim();
        var id = idInput.value.trim();
        var post = postSelect.value;
        var status = statusSelect.value;

        if (!name) { alert('Please enter a name.'); return; }
        if (!id || isNaN(id)) { alert('Please enter a valid numeric ID.'); return; }
        if (!post) { alert('Please select a post.'); return; }
        if (!status) { alert('Please select a status.'); return; }

        if (editIndex > -1) {
            attendanceData[editIndex] = { name: name, id: id, post: post, status: status };
            editIndex = -1;
            submitBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add';
        } else {
            attendanceData.push({ name: name, id: id, post: post, status: status });
        }

        nameInput.value = '';
        idInput.value = '';
        postSelect.value = '';
        statusSelect.value = 'present';
        renderTable();
    });

    function editStaff(index) {
        var staff = attendanceData[index];
        nameInput.value = staff.name;
        idInput.value = staff.id;
        postSelect.value = staff.post.toLowerCase();
        statusSelect.value = staff.status || 'present';
        editIndex = index;
        submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Update';
        nameInput.focus();
    }

    function deleteStaff(index) {
        if (!confirm('Are you sure you want to delete this employee?')) return;
        attendanceData.splice(index, 1);
        if (editIndex === index) {
            editIndex = -1;
            nameInput.value = '';
            idInput.value = '';
            postSelect.value = '';
            statusSelect.value = 'present';
            submitBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add';
        } else if (editIndex > index) {
            editIndex--;
        }
        renderTable();
    }

    if (searchInput) {
        searchInput.addEventListener('input', renderTable);
    }

    if (previewBtn) {
        previewBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (attendanceData.length === 0) {
                alert('No attendance data available to preview.');
                return;
            }
            localStorage.setItem('previewData', JSON.stringify({
                date: dateInput ? dateInput.value : new Date().toISOString().split('T')[0],
                shift: session.shift,
                employees: attendanceData
            }));
            window.location.href = 'preview.html';
        });
    }

    if (finalSaveBtn) {
        finalSaveBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (attendanceData.length === 0) {
                alert('No attendance data to save. Please add employees first.');
                return;
            }
            var date = dateInput ? dateInput.value : new Date().toISOString().split('T')[0];
            var currentShift = session.shift === 'all' ? 'morning' : session.shift;
            var records = getAllRecords();

            // Check existing record for same date + shift
            var existingIdx = records.findIndex(function(r) {
                return r.date === date && r.shift === currentShift;
            });
            var newRecord = {
                date: date,
                shift: currentShift,
                employees: attendanceData
            };

            if (existingIdx > -1) {
                records[existingIdx] = newRecord;
            } else {
                records.unshift(newRecord);
            }

            saveAllRecords(records);
            window.location.href = 'dashboard.html';
        });
    }

    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', function() {
            if (attendanceData.length === 0) {
                alert('No data available to export.');
                return;
            }
            var date = dateInput ? dateInput.value : new Date().toISOString().split('T')[0];
            var csv = generateCsv(attendanceData, date);
            downloadFile(csv, 'attendance_' + date + '.csv', 'text/csv');
        });
    }

    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', function() {
            if (attendanceData.length === 0) {
                alert('No data available to download.');
                return;
            }
            localStorage.setItem('previewData', JSON.stringify({
                date: dateInput ? dateInput.value : new Date().toISOString().split('T')[0],
                shift: session.shift,
                employees: attendanceData
            }));
            var printWin = window.open('preview.html', '_blank');
            if (printWin) {
                printWin.addEventListener('load', function() {
                    setTimeout(function() { printWin.print(); }, 600);
                });
            }
        });
    }

    renderTable();
}

/* ============================================================
   3. PREVIEW PAGE
   ============================================================ */
function initPreview(session) {
    var dataStr = localStorage.getItem('previewData');
    var previewPayload = dataStr ? JSON.parse(dataStr) : null;

    var attendanceData = previewPayload ? (previewPayload.employees || []) : [];
    var previewDate = previewPayload ? (previewPayload.date || '') : '';
    var previewShift = previewPayload ? (previewPayload.shift || '') : '';

    // Update date badge
    var dateBadge = document.querySelector('.header-content .badge');
    if (dateBadge && previewDate) {
        dateBadge.textContent = formatDate(previewDate);
    }

    // Update shift badge to match preview data shift
    if (previewShift) {
        var badges = document.querySelectorAll('.shift-badge');
        badges.forEach(function(b) { b.textContent = getShiftLabel(previewShift); });
    }

    // Update print header
    var printHeader = document.querySelector('.print-header p');
    if (printHeader && previewDate) {
        var shiftName = previewShift ? getShiftLabel(previewShift) : 'Morning Shift';
        printHeader.textContent = 'Daily Attendance Report - ' + shiftName + ' (' + formatDate(previewDate) + ')';
    }

    // Group by Post
    var groupedData = { incharge: [], supervisor: [], bouncer: [], guard: [], driver: [] };
    attendanceData.forEach(function(staff) {
        var post = staff.post.toLowerCase();
        if (groupedData[post]) { groupedData[post].push(staff); }
    });

    var totalStaff = 0, totalPresent = 0, totalAbsent = 0;

    function renderSection(postKey) {
        var sections = Array.from(document.querySelectorAll('section.card'));
        var section = sections.find(function(sec) {
            var h3 = sec.querySelector('h3');
            return h3 && h3.textContent.toLowerCase().includes(postKey);
        });
        if (!section) return;

        var group = groupedData[postKey] || [];
        var total = group.length;
        var presentCount = 0, absentCount = 0;
        group.forEach(function(staff) {
            if (staff.status === 'absent') absentCount++;
            else presentCount++;
        });

        totalStaff += total;
        totalPresent += presentCount;
        totalAbsent += absentCount;

        var statValues = section.querySelectorAll('.stat-value');
        if (statValues.length >= 3) {
            statValues[0].textContent = total;
            statValues[1].textContent = presentCount;
            statValues[2].textContent = absentCount;
        }

        var stbody = section.querySelector('tbody');
        if (stbody) {
            stbody.innerHTML = '';
            if (group.length === 0) {
                var emptyTr = document.createElement('tr');
                emptyTr.innerHTML = '<td colspan="3" style="text-align: center; color: var(--text-muted);">No data available</td>';
                stbody.appendChild(emptyTr);
            } else {
                group.forEach(function(staff) {
                    var tr = document.createElement('tr');
                    tr.innerHTML =
                        '<td>' + staff.id + '</td>' +
                        '<td>' + staff.name + '</td>' +
                        '<td style="text-align: right;">' + getStatusBadge(staff.status) + '</td>';
                    stbody.appendChild(tr);
                });
            }
        }
    }

    renderSection('incharge');
    renderSection('supervisor');
    renderSection('bouncer');
    renderSection('guard');
    renderSection('driver');

    var summaryCard = document.querySelector('.summary-card');
    if (summaryCard) {
        var sv = summaryCard.querySelectorAll('.stat-value');
        if (sv.length >= 3) {
            sv[0].textContent = totalStaff;
            sv[1].textContent = totalPresent;
            sv[2].textContent = totalAbsent;
        }
    }

    // CSV Export button
    var actionBarRight = document.querySelector('.action-bar.print-hide .action-bar-right');
    if (actionBarRight && attendanceData.length > 0) {
        var csvBtn = document.createElement('button');
        csvBtn.className = 'btn btn-outline';
        csvBtn.innerHTML = '<i class="fa-solid fa-file-csv"></i> Export CSV';
        var printBtn = actionBarRight.querySelector('button');
        if (printBtn) {
            actionBarRight.insertBefore(csvBtn, printBtn);
        } else {
            actionBarRight.appendChild(csvBtn);
        }
        csvBtn.addEventListener('click', function() {
            var csv = generateCsv(attendanceData, previewDate);
            downloadFile(csv, 'attendance_' + previewDate + '.csv', 'text/csv');
        });
    }
}

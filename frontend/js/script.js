const API_URL   = 'http://localhost:3000/api/students';
const STATS_URL = 'http://localhost:3000/api/stats';

const studentForm   = document.getElementById('studentForm');
const studentTable  = document.getElementById('studentTable');
const formHeading   = document.getElementById('formHeading');
const submitBtn     = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const formSection   = document.querySelector('.student-form');

// Tracks the ID of the student currently being edited (null = add mode)
let editingStudentId = null;

// Cache of all students from the last fetch — used by the search filter
let allStudents = [];

// ─── Load dashboard statistics ────────────────────────────────────────────────
async function loadStats() {
    try {
        const response = await fetch(STATS_URL);

        if (!response.ok) {
            throw new Error('Failed to load statistics');
        }

        const stats = await response.json();

        document.getElementById('statTotal').textContent = stats.total_students;
        document.getElementById('statCSE').textContent   = stats.cse_students;
        document.getElementById('statOther').textContent = stats.other_students;
        document.getElementById('statFinal').textContent = stats.final_year_students;

    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// ─── Load all students from the API ──────────────────────────────────────────
async function loadStudents() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Failed to load students');
        }

        const students = await response.json();

        // Store full list, clear search box, and render
        allStudents = students;
        document.getElementById('searchInput').value = '';
        renderStudents(allStudents);

    } catch (error) {
        console.error('Error loading students:', error);
    }
}

// ─── Render a given list of students into the table ───────────────────────────
function renderStudents(students) {
    studentTable.replaceChildren();

    if (students.length === 0) {
        const row  = document.createElement('tr');
        row.className = 'no-results';
        const cell = document.createElement('td');
        cell.colSpan    = 7;
        cell.textContent = 'No students found.';
        row.appendChild(cell);
        studentTable.appendChild(row);
        return;
    }

    students.forEach(student => {
        const row = document.createElement('tr');

        const values = [
            student.student_id,
            `${student.first_name} ${student.last_name}`,
            student.email,
            student.phone,
            student.department,
            student.year
        ];

        values.forEach(value => {
            const cell = document.createElement('td');
            cell.textContent = value ?? '';
            row.appendChild(cell);
        });

        // Action cell with Edit + Delete buttons
        const actionCell = document.createElement('td');

        const editButton = document.createElement('button');
        editButton.textContent = 'Edit';
        editButton.className   = 'btn-edit';
        editButton.addEventListener('click', () => startEdit(student));

        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Delete';
        deleteButton.className   = 'btn-delete';
        deleteButton.addEventListener('click', () => deleteStudent(student.student_id));

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        studentTable.appendChild(row);
    });
}

// ─── Filter allStudents by search term and re-render ─────────────────────────
function filterStudents() {
    const term = document.getElementById('searchInput').value.trim().toLowerCase();

    if (!term) {
        renderStudents(allStudents);
        return;
    }

    const filtered = allStudents.filter(student =>
        student.first_name.toLowerCase().includes(term)  ||
        student.last_name.toLowerCase().includes(term)   ||
        student.email.toLowerCase().includes(term)       ||
        student.department.toLowerCase().includes(term)
    );

    renderStudents(filtered);
}

// Wire up the search input
document.getElementById('searchInput').addEventListener('input', filterStudents);

// ─── Start editing a student ──────────────────────────────────────────────────
function startEdit(student) {
    editingStudentId = student.student_id;

    document.getElementById('firstName').value  = student.first_name;
    document.getElementById('lastName').value   = student.last_name;
    document.getElementById('email').value      = student.email;
    document.getElementById('phone').value      = student.phone;
    document.getElementById('department').value = student.department;
    document.getElementById('year').value       = student.year;

    formHeading.textContent     = 'Edit Student';
    submitBtn.textContent       = 'Update Student';
    cancelEditBtn.style.display = 'block';
    formSection.classList.add('edit-mode');

    formSection.scrollIntoView({ behavior: 'smooth' });
}

// ─── Reset form to add mode ───────────────────────────────────────────────────
function resetForm() {
    editingStudentId = null;

    studentForm.reset();

    formHeading.textContent     = 'Add New Student';
    submitBtn.textContent       = 'Add Student';
    cancelEditBtn.style.display = 'none';
    formSection.classList.remove('edit-mode');
}

cancelEditBtn.addEventListener('click', resetForm);

// ─── Form submit — branches between Add (POST) and Update (PUT) ───────────────
studentForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const student = {
        first_name: document.getElementById('firstName').value.trim(),
        last_name:  document.getElementById('lastName').value.trim(),
        email:      document.getElementById('email').value.trim(),
        phone:      document.getElementById('phone').value.trim(),
        department: document.getElementById('department').value.trim(),
        year:       Number(document.getElementById('year').value)
    };

    // ── Email validation ──────────────────────────────────────
    // Rules enforced:
    //  • Local part must not start/end with a dot or contain consecutive dots
    //  • Domain must contain at least one dot with a valid TLD (2+ letters)
    //  • Rejects: "test@", "@gmail.com", "test@gmail", "test..user@gmail.com"
    //  • Accepts: "student@gmail.com", "test.student@example.com"
    const EMAIL_RE = /^[a-zA-Z0-9]([a-zA-Z0-9._%+\-]*[a-zA-Z0-9])?@[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
    if (!EMAIL_RE.test(student.email)) {
        alert('Please enter a valid email address.\n\nExamples of valid emails:\n  student@gmail.com\n  vishal.k@example.in');
        document.getElementById('email').focus();
        return;
    }

    if (editingStudentId !== null) {
        // ── UPDATE existing student ──
        try {
            const response = await fetch(`${API_URL}/${editingStudentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(student)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Unable to update student');
            }

            alert('Student updated successfully!');
            resetForm();
            loadStats();
            loadStudents();

        } catch (error) {
            alert(error.message);
            console.error(error);
        }

    } else {
        // ── ADD new student ──
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(student)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Unable to add student');
            }

            alert('Student added successfully!');
            studentForm.reset();
            loadStats();
            loadStudents();

        } catch (error) {
            alert(error.message);
            console.error(error);
        }
    }
});

// ─── Delete a student ─────────────────────────────────────────────────────────
async function deleteStudent(id) {
    if (!confirm('Are you sure you want to delete this student?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Unable to delete student');
        }

        alert('Student deleted successfully!');

        if (editingStudentId === id) {
            resetForm();
        }

        loadStats();
        loadStudents();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}

// ─── Initial load ─────────────────────────────────────────────────────────────
loadStats();
loadStudents();

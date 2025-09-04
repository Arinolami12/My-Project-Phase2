/* Shared helpers */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

/* Attach per-page logic after DOM ready */
document.addEventListener('DOMContentLoaded', () => {
    // Mark active link in sidebar if present
    const path = location.pathname.split('/').pop();
    $$('.sidebar a').forEach(a => { if (a.getAttribute('href') === path) a.classList.add('active'); });

    // Page routers
    if ($('#loginEmail')) initLogin();
    if ($('#signupEmail')) initSignup();
    if ($('#forgotEmail')) initForgot();

    if ($('#dashCoursesKpi')) initDashboard();
    if ($('#coursesList')) loadCourses();
    if ($('#assignmentsList')) loadAssignments();
    if ($('#profileCard')) loadProfile();
});

/* AUTH  */

function initLogin() {
    $('#loginBtn').addEventListener('click', async() => {
        const email = $('#loginEmail').value.trim();
        const password = $('#loginPassword').value.trim();
        if (!email || !password) return alert('Enter email and password.');

        try {
            const res = await fetch('https://reqres.in/api/users/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': 'reqres-free-v1'
                },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Login failed');

            localStorage.setItem('token', data.token);
            localStorage.setItem('userEmail', email);
            location.href = 'dashboard.html';
        } catch (e) {
            alert(e.message);
            console.error(e);
        }
    });
}



function initSignup() {
    $('#signupBtn').addEventListener('click', async() => {
        const name = $('#fullName').value.trim();
        const email = $('#signupEmail').value.trim();
        const pass = $('#signupPassword').value;
        const confirm = $('#confirmPassword').value;
        if (!name || !email || !pass || !confirm) return alert('Fill all fields.');
        if (pass !== confirm) return alert('Passwords do not match.');

        try {
            const res = await fetch('https://reqres.in/api/users/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': 'reqres-free-v1'
                },
                body: JSON.stringify({ email, password: pass })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Signup failed');

            alert('Account created! Please login.');
            location.href = 'dashboard.html';
        } catch (e) {
            alert(e.message);
            console.error(e);
        }
    });
}

function initForgot() {
    $('#forgotBtn').addEventListener('click', async() => {
        const email = $('#forgotEmail').value.trim();
        if (!email) return alert('Enter your email.');
        // Mocked success (ReqRes has no real reset)
        alert('Password reset link sent to: ' + email + ' (mock)');
        location.href = 'login.html';
    });
}

/*  DASHBOARD  */
async function initDashboard() {
    // Show user email if available
    setText('userEmail', localStorage.getItem('userEmail') || 'Guest');

    try {
        const [productsRes, todosRes] = await Promise.all([
            fetch('https://fakestoreapi.com/products'),
            fetch('https://jsonplaceholder.typicode.com/todos?_limit=20')
        ]);
        const products = await productsRes.json();
        const todos = await todosRes.json();

        // KPIs
        setText('dashCoursesKpi', products.length);
        const completed = todos.filter(t => t.completed).length;
        setText('dashDoneKpi', completed);
        setText('dashPendingKpi', todos.length - completed);
        setText('dashProgressKpi', ((completed / todos.length) * 100).toFixed(0) + '%');
        setText(dashGradeKpi, (completed >= 15 ? 'A' : completed >= 10 ? 'B' : completed >= 5 ? 'C' : 'D'));
        setText('dashNewKpi', todos.filter(t => !t.completed).length);
    } catch (e) {
        console.error(e);

    }


    // logout
    $('#logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userEmail');
        location.href = 'login.html';
    });
}

/* COURSES */
async function loadCourses() {
    const grid = $('#coursesList');
    grid.innerHTML = '<div class="card">Loading…</div>';
    try {
        const res = await fetch('https://fakestoreapi.com/products?limit=12');
        const data = await res.json();
        grid.innerHTML = '';
        data.forEach(p => {
            const card = document.createElement('div');
            card.className = 'card product';
            card.innerHTML = `
        <img src="${p.image}" alt="${p.title}">
        <h3>${escapeHtml(p.title)}</h3>
        <p class="help">${escapeHtml(p.category)} · $${p.price}</p>
        <button class="btn btn-sm">Enroll</button>
      `;
            grid.appendChild(card);
        });
    } catch (e) {
        grid.innerHTML = '<div class="card">Failed to load courses.</div>';
    }
}

/* ASSIGNMENTS  */
async function loadAssignments() {
    const list = $('#assignmentsList');
    list.innerHTML = '<li>Loading…</li>';
    try {
        const res = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=15');
        const todos = await res.json();
        list.innerHTML = '';
        todos.forEach(t => {
            const li = document.createElement('li');
            li.innerHTML = `
        <span>${escapeHtml(t.title)}</span>
        <span>${t.completed ? '✅ Completed' : '⌛ Pending'}</span>
      `;
            list.appendChild(li);
        });
    } catch (e) {
        list.innerHTML = '<li>Failed to load assignments.</li>';
    }
}

/*  PROFILE  */
async function loadProfile() {
    const card = $('#profileCard');
    card.innerHTML = '<p class="help">Loading…</p>';
    try {
        const res = await fetch('https://randomuser.me/api/');
        const data = await res.json();
        const u = data.results[0];
        card.innerHTML = `
      <div class="profile">
        <img src="${u.picture.large}" alt="avatar">
        <div>
          <h2>${u.name.first} ${u.name.last}</h2>
          <p class="help">${u.email}</p>
          <p class="help">${u.location.city}, ${u.location.country}</p>
        </div>
      </div>
    `;
    } catch (e) {
        card.innerHTML = '<p class="help">Failed to load profile.</p>';
    }
}

/* Utility: basic HTML escaping to avoid layout issues */
function escapeHtml(str = '') {
    return String(str)
        .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}
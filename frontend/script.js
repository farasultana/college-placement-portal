
// STUDENT REGISTRATION
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const student = {
            name: document.getElementById("name").value,
            roll_number: document.getElementById("rollNumber").value,
            email: document.getElementById("email").value,
            password: document.getElementById("password").value
        };

        const confirmPassword = document.getElementById("confirmPassword").value;

        if (student.password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        try {
            const response = await fetch("http://127.0.0.1:8000/students/register", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(student)
            });

            const data = await response.json();

            if (response.ok) {
                alert("Registration successful!");
                window.location.href = "index.html";
            } else {
                alert(data.detail || "Registration failed!");
            }

        } catch (error) {
            console.error(error);
            alert("Unable to connect to server!");
        }
    });
}


// STUDENT LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const student = {
            email: document.getElementById("email").value,
            password: document.getElementById("password").value
        };

        try {
            const response = await fetch("http://127.0.0.1:8000/students/login", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(student)
            });

            const data = await response.json();

            if (response.ok) {
                alert("Login successful! Welcome " + data.name);
                localStorage.setItem("student", JSON.stringify(data));
                window.location.href = "dashboard.html";
            } else {
                alert(data.detail || "Login failed!");
            }

        } catch (error) {
            console.error(error);
            alert("Unable to connect to server!");
        }
    });
}


// AVAILABLE JOBS
const jobsList = document.getElementById("jobsList");

if (jobsList) {
    const student = JSON.parse(localStorage.getItem("student"));

    async function loadJobs() {
        try {
            const response = await fetch("http://127.0.0.1:8000/students/jobs");
            const jobs = await response.json();

            jobsList.innerHTML = "";

            if (jobs.length === 0) {
                jobsList.textContent = "No jobs available.";
                return;
            }

            jobs.forEach(job => {
                const card = document.createElement("div");

                card.innerHTML = `
                    <h2>${job.title}</h2>
                    <p>Company: ${job.company}</p>
                    <p>Type: ${job.job_type}</p>
                    <p>Location: ${job.location}</p>
                    <p>Deadline: ${job.deadline}</p>
                    <button class="apply-btn">Apply Now</button>
                    <hr>
                `;

                const applyButton = card.querySelector(".apply-btn");

                applyButton.addEventListener("click", async () => {
                    if (!student) {
                        window.location.href = "index.html";
                        return;
                    }

                    try {
                        const applyResponse = await fetch(
                            `http://127.0.0.1:8000/students/jobs/${job.id}/apply?student_id=${student.student_id}`,
                            { method: "POST" }
                        );

                        const result = await applyResponse.json();

                        if (applyResponse.ok) {
                            alert("Application submitted successfully!");
                            applyButton.disabled = true;
                            applyButton.textContent = "Applied";
                        } else {
                            alert(result.detail || "Unable to apply.");
                        }
                    } catch (error) {
                        alert("Unable to connect to server.");
                        console.error(error);
                    }
                });

                jobsList.appendChild(card);
            });

        } catch (error) {
            jobsList.textContent = "Unable to load jobs.";
            console.error(error);
        }
    }

    loadJobs();
}



// MY APPLICATIONS
const applicationsList = document.getElementById("applicationsList");

if (applicationsList) {
    const student = JSON.parse(localStorage.getItem("student"));

    if (!student) {
        window.location.href = "index.html";
    } else {
        async function loadApplications() {
            try {
                const response = await fetch(
                    `http://127.0.0.1:8000/students/my-applications/${student.student_id}`
                );

                const applications = await response.json();

                applicationsList.innerHTML = `
                    <h2>Total Applications: ${applications.length}</h2>
                `;

                if (applications.length === 0) {
                    applicationsList.innerHTML +=
                        "<p>You haven't applied for any jobs yet.</p>";
                    return;
                }

                applications.forEach(app => {
                    const card = document.createElement("div");

                    card.innerHTML = `
                        <h3>${app.title}</h3>
                        <p>Company: ${app.company}</p>
                        <p>Type: ${app.job_type}</p>
                        <hr>
                    `;

                    applicationsList.appendChild(card);
                });

            } catch (error) {
                applicationsList.textContent = "Unable to load applications.";
                console.error(error);
            }
        }

        loadApplications();
    }
}


// PLACED STUDENTS - TABLE FORMAT
const placedStudentsList = document.getElementById("placedStudentsList");

if (placedStudentsList) {
    async function loadPlacedStudents() {
        try {
            const response = await fetch(
                "http://127.0.0.1:8000/students/placed-students"
            );

            const students = await response.json();

            placedStudentsList.innerHTML = "";

            if (students.length === 0) {
                placedStudentsList.textContent =
                    "No placed students available.";
                return;
            }

            const table = document.createElement("table");
            table.border = "1";
            table.width = "100%";

            table.innerHTML = `
                <thead>
                    <tr>
                        <th>S.No</th>
                        <th>Student Name</th>
                        <th>Roll Number</th>
                        <th>Company</th>
                        <th>Package</th>
                        <th>Placement Year</th>
                    </tr>
                </thead>
                <tbody></tbody>
            `;

            const tbody = table.querySelector("tbody");

            students.forEach((student, index) => {
                const row = tbody.insertRow();

                [
                    index + 1,
                    student.student_name,
                    student.roll_number,
                    student.company,
                    student.package || "N/A",
                    student.placement_year
                ].forEach(value => {
                    const cell = row.insertCell();
                    cell.textContent = value ?? "";
                });
            });

            placedStudentsList.appendChild(table);

        } catch (error) {
            placedStudentsList.textContent =
                "Unable to load placed students.";
            console.error(error);
        }
    }

    loadPlacedStudents();
}




// ADMIN LOGIN
const adminLoginForm = document.getElementById("adminLoginForm");

if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const admin = {
            email: document.getElementById("adminEmail").value,
            password: document.getElementById("adminPassword").value
        };

        try {
            const response = await fetch(
                "http://127.0.0.1:8000/admin/login",
                {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(admin)
                }
            );

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem("admin", JSON.stringify(data));
                alert("Admin login successful!");
                window.location.href = "admin-dashboard.html";
            } else {
                alert(data.detail || "Login failed!");
            }

        } catch (error) {
            alert("Unable to connect to server!");
            console.error(error);
        }
    });
}


// ADD JOB
const addJobForm = document.getElementById("addJobForm");

if (addJobForm) {
    addJobForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const job = {
            title: document.getElementById("jobTitle").value,
            company: document.getElementById("company").value,
            description: document.getElementById("description").value,
            job_type: document.getElementById("jobType").value,
            location: document.getElementById("location").value,
            deadline: document.getElementById("deadline").value
        };

        try {
            const response = await fetch(
                "http://127.0.0.1:8000/admin/jobs",
                {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(job)
                }
            );

            const data = await response.json();

            if (response.ok) {
                alert("Job posted successfully!");
                addJobForm.reset();
            } else {
                alert(data.detail || "Unable to post job.");
            }

        } catch (error) {
            alert("Unable to connect to server.");
            console.error(error);
        }
    });
}



 // VIEW APPLICANTS - COMPANY WISE TABLES
const applicantsList = document.getElementById("applicantsList");

if (applicantsList) {
    async function loadApplicants() {
        try {
            const response = await fetch(
                "http://127.0.0.1:8000/admin/applicants"
            );

            const applicants = await response.json();

            applicantsList.innerHTML = "";

            if (applicants.length === 0) {
                applicantsList.textContent = "No jobs available.";
                return;
            }

            // Group applicants by job
            const jobs = {};

            applicants.forEach(app => {
                if (!jobs[app.job_id]) {
                   jobs[app.job_id] = {
    job_id: app.job_id,
    title: app.title,
    company: app.company,
    job_type: app.job_type,
    applicants: []
};
                }

                if (app.name) {
                    jobs[app.job_id].applicants.push(app);
                }
            });

            // Create separate table for each job
            Object.values(jobs).forEach(job => {
                const section = document.createElement("div");

                section.innerHTML = `
    <h2>${job.title}</h2>
    <h3>${job.company}</h3>
    <p>Type: ${job.job_type}</p>
    <p>Total Applicants: ${job.applicants.length}</p>
    <button onclick="downloadExcel(${job.job_id})">
        Download Excel
    </button>
`;

                const table = document.createElement("table");
                table.border = "1";
                table.width = "100%";

                table.innerHTML = `
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Roll Number</th>
                            <th>Email</th>
                            <th>Applied Date</th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                `;

                const tbody = table.querySelector("tbody");

                job.applicants.forEach(app => {
                    const row = tbody.insertRow();

                    [app.name, app.roll_number, app.email, app.applied_at]
                        .forEach(value => {
                            const cell = row.insertCell();
                            cell.textContent = value ?? "";
                        });
                });

                section.appendChild(table);
                section.appendChild(document.createElement("br"));
                applicantsList.appendChild(section);
            });

        } catch (error) {
            applicantsList.textContent = "Unable to load applicants.";
            console.error(error);
        }
    }

    loadApplicants();
}

async function downloadExcel(jobId) {
    try {
        const response = await fetch(
            `http://127.0.0.1:8000/admin/jobs/${jobId}/applicants/excel`
        );

        if (!response.ok) {
            alert("Unable to download Excel.");
            return;
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = `applicants_job_${jobId}.xlsx`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        window.URL.revokeObjectURL(url);

    } catch (error) {
        alert("Download failed.");
        console.error(error);
    }
}


// ADD PLACED STUDENT
const placedStudentForm = document.getElementById("placedStudentForm");

if (placedStudentForm) {
    placedStudentForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const student = {
            student_name: document.getElementById("studentName").value,
            roll_number: document.getElementById("rollNumber").value,
            company: document.getElementById("placedCompany").value,
            package: document.getElementById("package").value,
            placement_year: Number(document.getElementById("placementYear").value)
        };

        try {
            const response = await fetch(
                "http://127.0.0.1:8000/admin/placed-students",
                {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(student)
                }
            );

            const data = await response.json();

            if (response.ok) {
                alert("Placed student added successfully!");
                placedStudentForm.reset();
            } else {
                alert(data.detail || "Unable to add student.");
            }

        } catch (error) {
            alert("Unable to connect to server.");
            console.error(error);
        }
    });
}
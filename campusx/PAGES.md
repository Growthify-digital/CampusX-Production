# CampusX page files

VS Code mein is file ko kholo aur **Ctrl+Shift+V** dabao. Table mein HTML, CSS ya JS link par click karke us page ki file kholo. Mac par **Cmd+Shift+V** use karo.

- HTML se page ka text, buttons aur form fields badlo.
- CSS se sirf us page ka design badlo. Common colours aur buttons ke liye [style.css](public/style.css) dekho.
- JavaScript se page ka data aur form actions badlo. Common navigation aur login ka code [app.js](public/app.js) mein hai.
- Browser mein pages dekhne ke liye **Run CampusX** start karo. Login ke baad [local homepage](http://localhost:8789/) tumhare role ka dashboard kholta hai. Registration success screen form submit karne par dikhti hai.

Students aur parents ke liye attendance, assignments aur marks ke pages shared hain. Parent access read-only hai. Staff ke liye alag management pages hain. Teachers records save karte hain aur college admins unhe dekh sakte hain.

## Home, login and registration

| Page | Folder / URL | HTML | CSS | JavaScript |
| --- | --- | --- | --- | --- |
| Smart Campus Platform | `/` | [HTML](public/index.html) | [CSS](public/home.css) | [JS](public/home.js) |
| Login | `/login/` | [HTML](public/login/index.html) | [CSS](public/login/login.css) | [JS](public/login/login.js) |
| SMS verification and first password | `/verify/` | [HTML](public/verify/index.html) | [CSS](public/verify/verify.css) | [JS](public/verify/verify.js) |
| Student registration | `/register-student/` | [HTML](public/register-student/index.html) | [CSS](public/register-student/register-student.css) | [JS](public/register-student/register-student.js) |
| Student account created | `/registration-success/` | [HTML](public/registration-success/index.html) | [CSS](public/registration-success/registration-success.css) | [JS](public/registration-success/registration-success.js) |
| College registration | `/register-college/` | [HTML](public/register-college/index.html) | [CSS](public/register-college/register-college.css) | [JS](public/register-college/register-college.js) |
| Application submitted | `/application-success/` | [HTML](public/application-success/index.html) | [CSS](public/application-success/application-success.css) | [JS](public/application-success/application-success.js) |

## Dashboards and profile

| Page | Folder / URL | HTML | CSS | JavaScript |
| --- | --- | --- | --- | --- |
| Student dashboard | `/student-dashboard/` | [HTML](public/student-dashboard/index.html) | [CSS](public/student-dashboard/student-dashboard.css) | [JS](public/student-dashboard/student-dashboard.js) |
| Parent dashboard | `/parent-dashboard/` | [HTML](public/parent-dashboard/index.html) | [CSS](public/parent-dashboard/parent-dashboard.css) | [JS](public/parent-dashboard/parent-dashboard.js) |
| Teacher dashboard | `/teacher-dashboard/` | [HTML](public/teacher-dashboard/index.html) | [CSS](public/teacher-dashboard/teacher-dashboard.css) | [JS](public/teacher-dashboard/teacher-dashboard.js) |
| College Admin dashboard | `/admin-dashboard/` | [HTML](public/admin-dashboard/index.html) | [CSS](public/admin-dashboard/admin-dashboard.css) | [JS](public/admin-dashboard/admin-dashboard.js) |
| Super Admin dashboard | `/super-admin-dashboard/` | [HTML](public/super-admin-dashboard/index.html) | [CSS](public/super-admin-dashboard/super-admin-dashboard.css) | [JS](public/super-admin-dashboard/super-admin-dashboard.js) |
| My profile | `/profile/` | [HTML](public/profile/index.html) | [CSS](public/profile/profile.css) | [JS](public/profile/profile.js) |

## Students and parents

| Page | Folder / URL | HTML | CSS | JavaScript |
| --- | --- | --- | --- | --- |
| Attendance | `/attendance/` | [HTML](public/attendance/index.html) | [CSS](public/attendance/attendance.css) | [JS](public/attendance/attendance.js) |
| Assignments | `/assignments/` | [HTML](public/assignments/index.html) | [CSS](public/assignments/assignments.css) | [JS](public/assignments/assignments.js) |
| Marks | `/marks/` | [HTML](public/marks/index.html) | [CSS](public/marks/marks.css) | [JS](public/marks/marks.js) |

## Teachers and college admins

| Page | Folder / URL | HTML | CSS | JavaScript |
| --- | --- | --- | --- | --- |
| Attendance management | `/manage-attendance/` | [HTML](public/manage-attendance/index.html) | [CSS](public/manage-attendance/manage-attendance.css) | [JS](public/manage-attendance/manage-attendance.js) |
| Manage assignments | `/manage-assignments/` | [HTML](public/manage-assignments/index.html) | [CSS](public/manage-assignments/manage-assignments.css) | [JS](public/manage-assignments/manage-assignments.js) |
| Create assignment | `/add-assignment/` | [HTML](public/add-assignment/index.html) | [CSS](public/add-assignment/add-assignment.css) | [JS](public/add-assignment/add-assignment.js) |
| Marks management | `/manage-marks/` | [HTML](public/manage-marks/index.html) | [CSS](public/manage-marks/manage-marks.css) | [JS](public/manage-marks/manage-marks.js) |
| Enter marks | `/add-marks/` | [HTML](public/add-marks/index.html) | [CSS](public/add-marks/add-marks.css) | [JS](public/add-marks/add-marks.js) |
| Subjects | `/subjects/` | [HTML](public/subjects/index.html) | [CSS](public/subjects/subjects.css) | [JS](public/subjects/subjects.js) |
| Add subject | `/add-subject/` | [HTML](public/add-subject/index.html) | [CSS](public/add-subject/add-subject.css) | [JS](public/add-subject/add-subject.js) |
| Notices | `/notices/` | [HTML](public/notices/index.html) | [CSS](public/notices/notices.css) | [JS](public/notices/notices.js) |
| Publish notice | `/add-notice/` | [HTML](public/add-notice/index.html) | [CSS](public/add-notice/add-notice.css) | [JS](public/add-notice/add-notice.js) |

## Account and college management

| Page | Folder / URL | HTML | CSS | JavaScript |
| --- | --- | --- | --- | --- |
| Users | `/users/` | [HTML](public/users/index.html) | [CSS](public/users/users.css) | [JS](public/users/users.js) |
| Students | `/students/` | [HTML](public/students/index.html) | [CSS](public/students/students.css) | [JS](public/students/students.js) |
| Teachers | `/teachers/` | [HTML](public/teachers/index.html) | [CSS](public/teachers/teachers.css) | [JS](public/teachers/teachers.js) |
| Create account | `/add-user/` | [HTML](public/add-user/index.html) | [CSS](public/add-user/add-user.css) | [JS](public/add-user/add-user.js) |
| College applications | `/applications/` | [HTML](public/applications/index.html) | [CSS](public/applications/applications.css) | [JS](public/applications/applications.js) |
| Colleges | `/colleges/` | [HTML](public/colleges/index.html) | [CSS](public/colleges/colleges.css) | [JS](public/colleges/colleges.js) |
| SMS logs | `/sms/` | [HTML](public/sms/index.html) | [CSS](public/sms/sms.css) | [JS](public/sms/sms.js) |

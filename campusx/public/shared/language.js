const LANG_KEY = 'campusx_lang';
const THEME_KEY = 'campusx_theme';

// ===== Bilingual i18n Dictionary (English / Marathi) =====
const i18n = {
  en: {
    tagline: 'SMART CAMPUS · ONE PLATFORM',
    heroTitle: 'Every campus.<br>One connected experience.',
    heroDesc:
      'Manage attendance, assignments, marks, parent tracking, and academic operations with a secure multi-college platform built for students, teachers, parents, and administrators.',
    registerCollege: 'Register your college',
    studentSignUp: 'Student Self-Register',
    login: 'Login',
    signIn: 'Sign in',
    logout: 'Logout',
    signOut: 'Sign out',
    workspace: 'Workspace',
    account: 'Account',
    overview: 'Overview',
    applications: 'College applications',
    colleges: 'Colleges',
    users: 'Users',
    students: 'Students',
    teachers: 'Teachers',
    subjects: 'Subjects',
    mySubjects: 'My subjects',
    attendance: 'Attendance',
    assignments: 'Assignments',
    marks: 'Marks',
    notices: 'Notices',
    smsLogs: 'SMS logs',
    profile: 'Profile',
    myProfile: 'My profile',
    welcomeBack: 'Welcome back',
    signInSub: 'Sign in to your campus workspace.',
    email: 'Email',
    password: 'Password',
    newStudentQ: 'New student?',
    newCollegeQ: 'New college?',
    createAccount: 'Student Self-Register',
    applyToCampusX: 'Apply to CampusX',
    backToSite: '← Back to website',
    studentRegTitle: 'Student Self-Registration',
    studentRegSub: 'Create your account. Your Roll Number will be auto-allocated.',
    fullName: 'Full name',
    collegeLabel: 'Select college',
    classLabel: 'Class / Division',
    parentAccessTitle: 'Parent Login Access (Direct Allocation)',
    parentMobile: 'Parent mobile number',
    parentEmail: 'Parent Email',
    parentPassword: 'Parent Password',
    parentHint:
      'Enter parent email & password to automatically create a read-only Parent portal linked strictly to this student.',
    createStudentBtn: 'Create Student Account',
    regSuccessTitle: 'Student Account Created ✓',
    allocatedRoll: 'Allocated Roll Number',
    goToLogin: 'Proceed to Login',
    hello: 'Hello',
    studentPortal: 'Student portal',
    snapshot: 'Here is your academic snapshot.',
    rollNumber: 'Roll Number',
    status: 'Status',
    quickAccess: 'Quick access',
    recentNotices: 'Recent notices',
    allNotices: 'All notices',
    averageMarks: 'Average marks',
    attendanceRecords: 'Attendance records',
    teachingTools: 'Teaching tools',
    takeAttendance: 'Take attendance',
    createAssignment: 'Create assignment',
    enterMarks: 'Enter marks',
    parentRole: 'Parent',
    parentPortal: 'Parent portal',
    viewingChild: 'Viewing child',
    linkedChild: 'Linked child',
    readOnly: 'Read-only access',
    childAttendance: "Child's attendance",
    childMarks: "Child's marks",
    childAssignments: "Child's assignments",
    present: 'Present',
    absent: 'Absent',
    submitted: 'Submitted',
    pending: 'Pending',
    noLinkedChild: 'No child account is linked to this parent profile yet.',
    featuresHeading: 'Everything your campus needs',
    rolesHeading: 'Built for every role',
  },
  mr: {
    tagline: 'स्मार्ट कॅम्पस · एकच प्लॅटफॉर्म',
    heroTitle: 'प्रत्येक कॅम्पस.<br>एक जोडलेला अनुभव.',
    heroDesc:
      'विद्यार्थी, शिक्षक, पालक आणि प्रशासकांसाठी हजेरी, असाइनमेंट्स, गुण आणि शैक्षणिक कामकाजाचे व्यवस्थापन एकाच सुरक्षित प्लॅटफॉर्मवर करा.',
    registerCollege: 'कॉलेज नोंदणी',
    studentSignUp: 'विद्यार्थी नोंदणी',
    login: 'लॉगिन',
    signIn: 'साइन इन करा',
    logout: 'लॉगआउट',
    signOut: 'साइन आउट',
    workspace: 'कार्यक्षेत्र',
    account: 'खाते',
    overview: 'आढावा',
    applications: 'कॉलेज अर्ज',
    colleges: 'कॉलेजेस',
    users: 'वापरकर्ते',
    students: 'विद्यार्थी',
    teachers: 'शिक्षक',
    subjects: 'विषय',
    mySubjects: 'माझे विषय',
    attendance: 'हजेरी',
    assignments: 'असाइनमेंट्स',
    marks: 'गुण',
    notices: 'सूचना',
    smsLogs: 'SMS नोंदी',
    profile: 'प्रोफाइल',
    myProfile: 'माझे प्रोफाइल',
    welcomeBack: 'पुन्हा स्वागत आहे',
    signInSub: 'तुमच्या कॅम्पस कार्यक्षेत्रात साइन इन करा.',
    email: 'ईमेल',
    password: 'पासवर्ड',
    newStudentQ: 'नवीन विद्यार्थी आहात?',
    newCollegeQ: 'नवीन कॉलेज आहे?',
    createAccount: 'विद्यार्थी नोंदणी करा',
    applyToCampusX: 'CampusX साठी अर्ज करा',
    backToSite: '← वेबसाइटवर परत जा',
    studentRegTitle: 'विद्यार्थी स्वयं-नोंदणी',
    studentRegSub: 'तुमचे खाते तयार करा. रोल नंबर आपोआप दिला जाईल.',
    fullName: 'पूर्ण नाव',
    collegeLabel: 'कॉलेज निवडा',
    classLabel: 'वर्ग / तुकडी',
    parentAccessTitle: 'पालक लॉगिन प्रवेश (थेट नोंदणी)',
    parentMobile: 'पालकांचा मोबाईल नंबर',
    parentEmail: 'पालकांचा ईमेल',
    parentPassword: 'पालकांचा पासवर्ड',
    parentHint:
      'पालकांचा ईमेल आणि पासवर्ड दिल्यास त्यांच्यासाठी फक्त या विद्यार्थ्याचा डेटा पाहणारे खाते आपोआप तयार होईल.',
    createStudentBtn: 'विद्यार्थी खाते तयार करा',
    regSuccessTitle: 'विद्यार्थी खाते तयार झाले ✓',
    allocatedRoll: 'मिळालेला रोल नंबर',
    goToLogin: 'लॉगिन पेजवर जा',
    hello: 'नमस्कार',
    studentPortal: 'विद्यार्थी पोर्टल',
    snapshot: 'येथे तुमचा शैक्षणिक आढावा आहे.',
    rollNumber: 'रोल नंबर',
    status: 'स्थिती',
    quickAccess: 'त्वरित प्रवेश',
    recentNotices: 'ताज्या सूचना',
    allNotices: 'सर्व सूचना',
    averageMarks: 'सरासरी गुण',
    attendanceRecords: 'हजेरी नोंदी',
    teachingTools: 'शिक्षण साधने',
    takeAttendance: 'हजेरी घ्या',
    createAssignment: 'असाइनमेंट तयार करा',
    enterMarks: 'गुण नोंदवा',
    parentRole: 'पालक',
    parentPortal: 'पालक पोर्टल',
    viewingChild: 'विद्यार्थ्याची माहिती',
    linkedChild: 'जोडलेला विद्यार्थी',
    readOnly: 'फक्त पाहण्यासाठी (Read-only)',
    childAttendance: 'विद्यार्थ्याची हजेरी',
    childMarks: 'विद्यार्थ्याचे गुण',
    childAssignments: 'विद्यार्थ्याचे असाइनमेंट्स',
    present: 'हजर',
    absent: 'गैरहजर',
    submitted: 'सादर केले',
    pending: 'प्रलंबित',
    noLinkedChild: 'या पालक खात्याशी कोणताही विद्यार्थी जोडलेला नाही.',
    featuresHeading: 'तुमच्या कॅम्पससाठी सर्व काही',
    rolesHeading: 'प्रत्येक भूमिकेसाठी तयार',
  },
};

const lang = localStorage.getItem(LANG_KEY) === 'mr' ? 'mr' : 'en';
document.documentElement.lang = lang;
document.documentElement.dataset.theme = localStorage.getItem(THEME_KEY) || 'light';

export function t(key) {
  return i18n[lang][key] || i18n.en[key] || key;
}

export function setUpLanguageAndTheme() {
  // English labels live in the HTML. Only replace them for the Marathi view.
  if (lang === 'mr') {
    for (const label of document.querySelectorAll('[data-i18n]')) {
      label.innerHTML = t(label.dataset.i18n);
    }
  }
  const controls = document.querySelector('#controls');
  if (!controls) return;
  controls.innerHTML = `
    <button class="icon-toggle" type="button" title="Switch language">${lang === 'en' ? 'मराठी' : 'EN'}</button>
    <button class="icon-toggle" type="button" title="Toggle light/dark mode"></button>`;
  const [language, theme] = controls.querySelectorAll('button');
  const root = document.documentElement;
  language.onclick = () => {
    localStorage.setItem(LANG_KEY, lang === 'en' ? 'mr' : 'en');
    location.reload();
  };
  function updateIcon() {
    theme.textContent = root.dataset.theme === 'light' ? '🌙' : '☀️';
  }
  updateIcon();
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, root.dataset.theme);
    updateIcon();
  };
}

function updateDateTime() {
    const now = new Date();
    const options = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    };
    document.getElementById("dateTime").textContent = 
     now.toLocaleString('en-US', options);
  }

  // Run once immediately
  updateDateTime();

  // Keep updating every second
  setInterval(updateDateTime, 1000);
    // ===== Storage Helpers =====
    const LS_STUDENTS = 'att_students_v1';
const LS_ATTEND   = 'att_records_v1'; // map of date -> { studentId: status }
const LS_SETTINGS = 'att_settings_v1'; // new storage key

const $  = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

const todayISO = () => new Date().toISOString().slice(0,10);

const store = {
  // Students
  getStudents(){ 
    return JSON.parse(localStorage.getItem(LS_STUDENTS) || '[]'); 
  },
  setStudents(list){ 
    localStorage.setItem(LS_STUDENTS, JSON.stringify(list)); 
  },

  // Attendance
  getRecords(){ 
    return JSON.parse(localStorage.getItem(LS_ATTEND) || '{}'); 
  },
  setRecords(map){ 
    localStorage.setItem(LS_ATTEND, JSON.stringify(map)); 
  },

  // Settings (example: theme, schoolName, etc.)
  getSettings(){ 
    return JSON.parse(localStorage.getItem(LS_SETTINGS) || '{}'); 
  },
  setSettings(obj){ 
    localStorage.setItem(LS_SETTINGS, JSON.stringify(obj)); 
  },

  // Backup
  export(){ 
    return JSON.stringify({
      students: this.getStudents(),
      records: this.getRecords(),
      settings: this.getSettings()
    }, null, 2); 
  },

  import(json){ 
    try{ 
      const data = JSON.parse(json); 
      if(data.students && data.records){ 
        this.setStudents(data.students); 
        this.setRecords(data.records); 
        if(data.settings) this.setSettings(data.settings); 
        return true; 
      } 
    }catch(e){ 
      console.error(e); 
    } 
    return false; 
  },

  // Reset all
  clear(){ 
    localStorage.removeItem(LS_STUDENTS); 
    localStorage.removeItem(LS_ATTEND); 
    localStorage.removeItem(LS_SETTINGS);
  }
};


    // ===== App State =====
    const state = {
      date: todayISO(),
      filter: '',
    };

    // ===== UI Elements =====
    const dateInput = document.getElementById('date');
    const searchInput = document.getElementById('search');
    const grid = document.getElementById('studentsGrid');
    const countPresent = document.getElementById('countPresent');
    const countLate = document.getElementById('countLate');
    const countAbsent = document.getElementById('countAbsent');
    const countTotal = document.getElementById('countTotal');

    const sName = document.getElementById('sName');
    const sId = document.getElementById('sId');
    const sPhoto = document.getElementById('sPhoto');
    const addStudentBtn = document.getElementById('addStudentBtn');
    const saveStudentBtn = document.getElementById('saveStudent');
    const clearAllBtn = document.getElementById('clearAll');

    const exportCsvBtn = document.getElementById('exportCsv');
    const exportJsonBtn = document.getElementById('exportJson');
    const importJsonInput = document.getElementById('importJson');

    // Camera elements
    const cameraModal = document.getElementById('cameraModal');
    const openCameraBtn = document.getElementById('openCamera');
    const closeCameraBtn = document.getElementById('closeCamera');
    const snapBtn = document.getElementById('snap');
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    let mediaStream;
    let capturedDataUrl = null; // holds last camera capture

    // ===== Initialization =====
   function init(){
  // If no data exists yet, initialize empty storage
  if(!localStorage.getItem(LS_STUDENTS)){
    store.setStudents([]);   // empty student list
  }
  if(!localStorage.getItem(LS_ATTEND)){
    store.setRecords({});    // empty attendance records
  }

  // always set date & render on load
  dateInput.value = state.date;
  render();
}


    // Generate a simple letter avatar as dataURL
    function placeholderAvatar(letter='?'){
      const c=document.createElement('canvas'); c.width=256; c.height=256; const ctx=c.getContext('2d');
      const g=ctx.createLinearGradient(0,0,256,256); g.addColorStop(0,'#fff3b0'); g.addColorStop(1,'#ffb703'); ctx.fillStyle=g; ctx.fillRect(0,0,256,256);
      ctx.fillStyle='#111827'; ctx.font='bold 160px Inter, Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(letter.toUpperCase(), 128, 138);
      return c.toDataURL('image/png');
    }

    // ===== Rendering =====
    function render(){
      const students = store.getStudents();
      const recs = store.getRecords();
      const day = recs[state.date] || {};

      const filtered = students.filter(s => s.name.toLowerCase().includes(state.filter) || (s.sid||'').toLowerCase().includes(state.filter));

      grid.innerHTML = '';
      filtered.forEach(stu => {
        const status = day[stu.id] || 'none';
        const card = document.createElement('div');
        card.className = 'card student-card';
        card.innerHTML = `
          <div class="student-top">
            <div class="avatar-wrap">
              <img class="avatar" data-id="${stu.id}" src="${stu.photo}" alt="${stu.name}" title="Click to change status" />
              <div class="avatar-hint">tap to toggle</div>
            </div>
            <div>
              <div class="student-name">${stu.name}</div>
              <div class="student-id">${stu.sid || ''}</div>
              <div class="pill ${status}">${label(status)}</div>
            </div>
          </div>
          <div class="student-actions">
            <button class="btn" data-action="present" data-id="${stu.id}">Present</button>
            <button class="btn secondary" data-action="late" data-id="${stu.id}">Late</button>
            <button class="btn warn" data-action="absent" data-id="${stu.id}">Absent</button>
          </div>
        `;
        grid.appendChild(card);
      });

      // counts
      const counts = { present:0, late:0, absent:0 };
      Object.values(day).forEach(v=>{ if(v==='present') counts.present++; else if(v==='late') counts.late++; else if(v==='absent') counts.absent++; });
      countPresent.textContent = counts.present;
      countLate.textContent = counts.late;
      countAbsent.textContent = counts.absent;
      countTotal.textContent = store.getStudents().length;
    }

    const order = ['none','present','late','absent'];
    function label(status){
      return status==='present'?'Present': status==='late'?'Late': status==='absent'?'Absent':'Not set';
    }

    function setStatus(studentId, status){
      const recs = store.getRecords();
      recs[state.date] = recs[state.date] || {};
      recs[state.date][studentId] = status;
      store.setRecords(recs);
      render();
    }

    function cycleStatus(studentId){
      const recs = store.getRecords();
      recs[state.date] = recs[state.date] || {};
      const cur = recs[state.date][studentId] || 'none';
      const idx = (order.indexOf(cur) + 1) % order.length;
      recs[state.date][studentId] = order[idx];
      store.setRecords(recs);
      render();
    }

    // ===== Events =====
    dateInput.addEventListener('change', e=>{ state.date = e.target.value; render(); });
    searchInput.addEventListener('input', e=>{ state.filter = e.target.value.trim().toLowerCase(); render(); });

    grid.addEventListener('click', e=>{
      const btn = e.target.closest('button');
      if(btn && btn.dataset.action){ return setStatus(btn.dataset.id, btn.dataset.action); }
      const img = e.target.closest('img.avatar');
      if(img){ cycleStatus(img.dataset.id); }
    });

    addStudentBtn.addEventListener('click', ()=>{
      document.querySelector('details').open = true; sName.focus();
    });

    saveStudentBtn.addEventListener('click', async ()=>{
      const name = sName.value.trim(); if(!name) return alert('Please enter a name');
      const sid = sId.value.trim();
      let photoData;
      if(capturedDataUrl){ photoData = capturedDataUrl; }
      else if(sPhoto.files && sPhoto.files[0]){ photoData = await fileToDataUrl(sPhoto.files[0]); }
      else { photoData = placeholderAvatar(name[0]||'?'); }

      const students = store.getStudents();
      students.push({ id: crypto.randomUUID(), name, sid, photo: photoData });
      store.setStudents(students);
      sName.value=''; sId.value=''; sPhoto.value=''; capturedDataUrl=null;
      render();
      alert('Student added!');
    });

    clearAllBtn.addEventListener('click', ()=>{
      if(confirm('This will delete ALL students and attendance records in this browser. Continue?')){
        store.clear(); init();
      }
    });

    exportCsvBtn.addEventListener('click', ()=>{
      const csv = toCSV(state.date);
      downloadFile(`attendance_${state.date}.csv`, csv, 'text/csv');
    });

    exportJsonBtn.addEventListener('click', ()=>{
      const blob = new Blob([store.export()], { type:'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'attendance_backup.json'; a.click(); URL.revokeObjectURL(url);
    });

    importJsonInput.addEventListener('change', async (e)=>{
      const file = e.target.files[0]; if(!file) return;
      const text = await file.text();
      const ok = store.import(text);
      if(!ok) alert('Invalid backup file.');
      render();
      importJsonInput.value='';
    });

    // ===== CSV Export (as is) =====
function toCSV(date){
  const students = store.getStudents();
  const recs = store.getRecords()[date] || {};
  const rows = [['Student ID','Name','Status','Date']];
  students.forEach(s=>{
    const status = label(recs[s.id]||'none');
    rows.push([s.sid||'', s.name, status, date]);
  });
  return rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
}

function downloadFile(filename, content, type){
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); 
  a.href = url; 
  a.download = filename; 
  a.click(); 
  URL.revokeObjectURL(url);
}

// ===== Excel Export (XLSX) =====
function exportExcel(date){
  const students = store.getStudents();
  const recs = store.getRecords()[date] || {};
  
  // Data rows
  const rows = [['Student ID','Name','Status','Date']];
  students.forEach(s=>{
    const status = label(recs[s.id]||'none');
    rows.push([s.sid||'', s.name, status, date]);
  });

  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Optional formatting: make header bold & auto column width
  const wscols = [
    { wch: 15 }, // Student ID
    { wch: 25 }, // Name
    { wch: 12 }, // Status
    { wch: 15 }  // Date
  ];
  ws['!cols'] = wscols;

  // Create workbook and append sheet
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Attendance");

  // Download Excel file
  XLSX.writeFile(wb, `attendance_${date}.xlsx`);
}
// ===== STUDENT LIST (temporary before saving) =====
  let students = [];

  // ===== ADD STUDENT BUTTON =====
  document.getElementById("addStudentBtn").addEventListener("click", () => {
    const id = document.getElementById("studentId").value.trim();
    const name = document.getElementById("studentName").value.trim();
    const course = document.getElementById("studentCourse").value.trim();

    if (!id || !name || !course) {
      alert("⚠️ Please fill in all fields.");
      return;
    }

    students.push({ id, name, course, enrollments: [] });
    alert(`✅ Student ${name} added (not yet saved).`);

    // Clear inputs
    document.getElementById("studentId").value = "";
    document.getElementById("studentName").value = "";
    document.getElementById("studentCourse").value = "";
  });

  // ===== SAVE TO STORAGE BUTTON =====
  document.getElementById("saveStorageBtn").addEventListener("click", () => {
    if (students.length === 0) {
      alert("⚠️ No students to save. Please add some first.");
      return;
    }

    students.forEach(student => {
      const folderKey = `student_${student.id}`;
      const studentData = {
        id: student.id,
        name: student.name,
        course: student.course,
        enrolledOn: new Date().toLocaleString(),
        enrollments: student.enrollments || []
      };
      localStorage.setItem(folderKey, JSON.stringify(studentData));
    });

    alert("✅ Students saved in storage (each with their own folder).");
    students = []; // clear temp list
  });

  // ===== LOAD STUDENT FOLDERS =====
  function loadStudentFolders() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith("student_"));
    return keys.map(k => JSON.parse(localStorage.getItem(k)));
  }

  // ===== DELETE STUDENT =====
  function deleteStudent(id) {
    localStorage.removeItem(`student_${id}`);
    document.getElementById("viewStorageBtn").click(); // refresh
  }

  // ===== ADD SUBJECT TO STUDENT =====
  function addSubject(id) {
    const subject = prompt("Enter subject to enroll:");
    if (!subject) return;

    const folderKey = `student_${id}`;
    let student = JSON.parse(localStorage.getItem(folderKey));

    student.enrollments.push(subject);
    localStorage.setItem(folderKey, JSON.stringify(student));

    document.getElementById("viewStorageBtn").click(); // refresh
  }

  // ===== DELETE SUBJECT FROM STUDENT =====
  function deleteSubject(id, subjectIndex) {
    const folderKey = `student_${id}`;
    let student = JSON.parse(localStorage.getItem(folderKey));

    student.enrollments.splice(subjectIndex, 1);
    localStorage.setItem(folderKey, JSON.stringify(student));

    document.getElementById("viewStorageBtn").click(); // refresh
  }

  // ===== VIEW STORAGE BUTTON =====
  document.getElementById("viewStorageBtn").addEventListener("click", () => {
    const studentFolders = loadStudentFolders();
    const display = document.getElementById("storageDisplay");

    if (studentFolders.length === 0) {
      display.innerHTML = "<p>No students saved in storage.</p>";
      return;
    }

    let html = `<h3>📂 Saved Students</h3><ul style="list-style:none; padding:0;">`;
    studentFolders.forEach(s => {
      html += `
        <li style="margin:8px; padding:10px; border:1px solid #ccc; border-radius:8px; text-align:left;">
          <strong>ID:</strong> ${s.id}<br>
          <strong>Name:</strong> ${s.name}<br>
          <strong>Course:</strong> ${s.course}<br>
          <em>Enrolled on:</em> ${s.enrolledOn}<br><br>

          <strong>📘 Enrollments:</strong>
          <ul style="margin:5px 0 10px 15px; padding:0;">`;

      if (s.enrollments && s.enrollments.length > 0) {
        s.enrollments.forEach((subj, i) => {
          html += `
            <li style="margin:3px 0;">
              ${subj}
              <button onclick="deleteSubject('${s.id}', ${i})" style="margin-left:10px; padding:2px 6px; background:#e67e22; color:white; border:none; border-radius:3px; cursor:pointer;">
                ❌ Remove
              </button>
            </li>`;
        });
      } else {
        html += `<li><em>No subjects enrolled.</em></li>`;
      }

      html += `</ul>
          <button onclick="addSubject('${s.id}')" style="padding:5px 10px; background:#3498db; color:white; border:none; border-radius:5px; cursor:pointer;">➕ Add Subject</button>
          <button onclick="deleteStudent('${s.id}')" style="margin-left:5px; padding:5px 10px; background:#e74c3c; color:white; border:none; border-radius:5px; cursor:pointer;">🗑 Delete Student</button>
        </li>`;
    });
    html += `</ul>`;

    display.innerHTML = html;
  });

// Load saved notes
  window.addEventListener("load", () => {
    const saved = JSON.parse(localStorage.getItem("attendanceNotes") || "[]");
    if(saved.length > 0){
      saved.forEach(note => createNoteCard(note));
      document.getElementById("notesPanel").style.display = "block";
    }
  });

  // Add new note
  document.getElementById("addNoteBtn").addEventListener("click", () => {
    const text = document.getElementById("notepadInput").value.trim();
    if(!text){ 
      document.getElementById("noteStatus").innerText = "⚠ Please type something first!";
      return; 
    }
    createNoteCard(text);
    saveNotes();
    document.getElementById("notepadInput").value = "";
    document.getElementById("noteStatus").innerText = "✅ Note added!";
    document.getElementById("notesPanel").style.display = "block";
  });

  // Clear all notes
  document.getElementById("clearAllNotesBtn").addEventListener("click", () => {
    document.getElementById("notesList").innerHTML = "";
    localStorage.removeItem("attendanceNotes");
    document.getElementById("notesPanel").style.display = "none";
    document.getElementById("noteStatus").innerText = "🗑 All notes cleared";
  });

  // Create note card in the panel
  function createNoteCard(text){
    const notesList = document.getElementById("notesList");
    const card = document.createElement("div");
    card.style = "background:#fffbe6; border:1px solid #ccc; border-radius:8px; padding:8px; margin-bottom:8px; position:relative;";

    const delBtn = document.createElement("button");
    delBtn.innerText = "❌";
    delBtn.style = "position:absolute; top:4px; right:6px; background:none; border:none; cursor:pointer;";
    delBtn.onclick = () => {
      card.remove();
      saveNotes();
      if(document.querySelectorAll("#notesList div").length === 0){
        document.getElementById("notesPanel").style.display = "none";
      }
    };

    const p = document.createElement("div");
    p.innerText = text;
    p.style = "white-space:pre-wrap; font-size:14px; line-height:1.4;";

    card.appendChild(delBtn);
    card.appendChild(p);
    notesList.appendChild(card);
  }

  // Save all notes to localStorage
  function saveNotes(){
    const notes = [];
    document.querySelectorAll("#notesList div").forEach(card => {
      notes.push(card.innerText.replace("❌","").trim());
    });
    localStorage.setItem("attendanceNotes", JSON.stringify(notes));
  }
  
  // Make panel draggable
(function() {
  const panel = document.getElementById("notesPanel");
  const handle = document.getElementById("dragHandle");
  let offsetX = 0, offsetY = 0, isDragging = false;

  handle.addEventListener("mousedown", (e) => {
    isDragging = true;
    offsetX = e.clientX - panel.getBoundingClientRect().left;
    offsetY = e.clientY - panel.getBoundingClientRect().top;
    panel.style.cursor = "grabbing";
    document.body.style.userSelect = "none"; // prevent text selection
  });

  document.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    panel.style.left = (e.clientX - offsetX) + "px";
    panel.style.top = (e.clientY - offsetY) + "px";
    panel.style.right = "auto"; // disable sticking to right side
  });

  document.addEventListener("mouseup", () => {
    isDragging = false;
    panel.style.cursor = "grab";
    document.body.style.userSelect = "auto";
  });
})();
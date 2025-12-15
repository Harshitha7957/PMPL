// App logic for Option A Dashboard UI

const defaultCards = [{id:1,name:'CLZS'},{id:2,name:'MEL'},{id:3,name:'MPGL'},{id:4,name:'STPP'},{id:5,name:'TSPL'}];

if(!localStorage.getItem('cards')) localStorage.setItem('cards', JSON.stringify(defaultCards));
if(!localStorage.getItem('folders')) localStorage.setItem('folders', JSON.stringify([]));

// State for Delete Card
let cardToDeleteId = null;

// LOGIN
function login(){
  const u = document.getElementById('username').value;
  const p = document.getElementById('password').value;
  if(u==='ADMIN' && p==='ADMIN'){ window.location = 'home.html'; }
  else alert('Invalid credentials');
}
function logout(){ localStorage.removeItem('currentCard'); window.location = 'index.html'; }

// --- SHARED NAVIGATION FUNCTION ---

// Function to render all card links in the sidebar
function renderCardNavList() {
    const cardId = localStorage.getItem('currentCard');
    const cards = JSON.parse(localStorage.getItem('cards'));
    const navList = document.getElementById('cardNavList');
    if (!navList) return;

    navList.innerHTML = '';
    cards.forEach(card => {
        const a = document.createElement('a');
        a.className = 'nav-item';
        
        // Logic to mark the currently viewed card as active on card.html
        if (window.location.pathname.includes('card.html') && card.id == cardId) {
            a.classList.add('active');
            // Ensure Dashboard link is NOT active when on a specific card page
            const dashboardLink = document.getElementById('dashboardLink');
            if (dashboardLink) dashboardLink.classList.remove('active');
        }
        
        a.innerText = card.name;
        a.onclick = () => { goTo('card.html', card.id); };
        navList.appendChild(a);
    });
}


// --- HOME PAGE FUNCTIONS ---

function goTo(url, cardId){
  if(cardId) localStorage.setItem('currentCard', cardId);
  window.location = url;
}

function openCreateCard(){ document.getElementById('modal').classList.remove('hidden'); }
function closeModal(){ document.getElementById('modal').classList.add('hidden'); }

function createCard(){
  const name = document.getElementById('newCardName').value.trim();
  if(!name) return alert('Enter name');
  const cards = JSON.parse(localStorage.getItem('cards'));
  const id = Date.now();
  cards.unshift({id, name});
  localStorage.setItem('cards', JSON.stringify(cards));
  closeModal(); 
  renderCards(); 
  renderCardNavList(); // Update Nav List after creating card
}

// NEW: Card Deletion Logic
function openConfirmDeleteCard(cardId) {
    cardToDeleteId = cardId;
    document.getElementById('confirmCardDeleteModal').classList.remove('hidden');
}

function closeConfirmCardDeleteModal() {
    cardToDeleteId = null;
    document.getElementById('confirmCardDeleteModal').classList.add('hidden');
}

function deleteCard() {
    if (!cardToDeleteId) return;

    // 1. Delete the card itself
    let cards = JSON.parse(localStorage.getItem('cards'));
    cards = cards.filter(c => c.id != cardToDeleteId);
    localStorage.setItem('cards', JSON.stringify(cards));

    // 2. Delete all folders associated with that card
    let folders = JSON.parse(localStorage.getItem('folders'));
    folders = folders.filter(f => f.cardId != cardToDeleteId);
    localStorage.setItem('folders', JSON.stringify(folders));

    closeConfirmCardDeleteModal();
    renderCards();
    renderCardNavList();
}


function renderCards(filter){
  const cards = JSON.parse(localStorage.getItem('cards'));
  const grid = document.getElementById('cardsGrid');
  if(!grid) return;
  const q = (filter||'').toLowerCase();
  grid.innerHTML = '';
  cards.filter(c=>c.name.toLowerCase().includes(q)).forEach(c=>{
    const el = document.createElement('div');
    el.className = 'card-ui';
    // Updated card structure to include delete button
    el.innerHTML = `
      <div class="card-header">
        <div class="card-icon">${c.name.charAt(0)}</div>
        <div>
          <div class="card-title">${c.name}</div>
          <div class="card-sub">Click to open</div>
        </div>
      </div>
      <div style="position: absolute; top: 10px; right: 10px;">
        <button class="btn ghost small" onclick="event.stopPropagation(); openConfirmDeleteCard(${c.id});">Delete</button>
      </div>
    `;
    el.onclick = ()=>{ goTo('card.html', c.id); };
    el.style.position = 'relative'; // Enable absolute positioning for the button
    grid.appendChild(el);
  });
}

function filterCards(){ const q=document.getElementById('search').value||''; renderCards(q); }

if(window.location.pathname.includes('home.html')){ 
  renderCards(); 
  renderCardNavList(); // Render Card list on Home page
}

// --- CARD PAGE FUNCTIONS ---

function goHome(){ 
  localStorage.removeItem('currentCard'); // Clear current card when going back to dashboard
  window.location='home.html'; 
}

// --- FILE UPLOAD MODAL LOGIC (kept for header button) ---

function populateFolderSelect() {
  const cardId = localStorage.getItem('currentCard');
  const folders = JSON.parse(localStorage.getItem('folders')).filter(f=>f.cardId==cardId);
  const select = document.getElementById('folderSelect');
  select.innerHTML = '';
  
  if (folders.length === 0) {
    select.innerHTML = '<option value="">No folders found. Create one first!</option>';
    document.querySelector('#fileModal .btn.primary').disabled = true;
  } else {
    select.innerHTML = '<option value="">-- Select a Folder --</option>';
    folders.forEach(f => {
      const option = document.createElement('option');
      option.value = f.id;
      option.innerText = f.name;
      select.appendChild(option);
    });
    document.querySelector('#fileModal .btn.primary').disabled = false;
  }
}

function showNewFile() {
  populateFolderSelect();
  document.getElementById('fileModal').classList.remove('hidden');
}

function closeFileModal() { 
  document.getElementById('fileModal').classList.add('hidden');
  document.getElementById('fileInput').value = ''; // Reset file input
}

function uploadFileFromModal() {
  const fileInput = document.getElementById('fileInput');
  const folderSelect = document.getElementById('folderSelect');
  const file = fileInput.files[0];
  const folderId = folderSelect.value;

  if (!file) return alert('Please select a file.');
  if (!folderId) return alert('Please select a target folder.');

  uploadFile(parseInt(folderId), file);
  closeFileModal();
}

// --- FOLDER/FILE DELETION MODAL LOGIC ---

function openConfirmDelete(type, id, folderId = null) {
    const title = document.getElementById('deleteConfirmTitle');
    const message = document.getElementById('deleteConfirmMessage');
    const button = document.getElementById('confirmDeleteButton');

    if (type === 'folder') {
        title.innerText = 'Confirm Folder Deletion';
        message.innerText = 'Are you sure you want to delete this folder and all its contents? This action cannot be undone.';
        button.onclick = deleteFolder;
        button.setAttribute('data-id', id);
        button.removeAttribute('data-folder-id');
    } else if (type === 'file') {
        title.innerText = 'Confirm File Deletion';
        message.innerText = 'Are you sure you want to delete this file? This action cannot be undone.';
        button.onclick = deleteFile;
        button.setAttribute('data-id', id);
        button.setAttribute('data-folder-id', folderId);
    }
    document.getElementById('confirmDeleteModal').classList.remove('hidden');
}

function closeConfirmDeleteModal() {
    document.getElementById('confirmDeleteModal').classList.add('hidden');
}

// NEW: Folder Deletion Function
function deleteFolder() {
    const folderId = document.getElementById('confirmDeleteButton').getAttribute('data-id');
    let folders = JSON.parse(localStorage.getItem('folders'));
    folders = folders.filter(f => f.id != folderId);
    localStorage.setItem('folders', JSON.stringify(folders));
    closeConfirmDeleteModal();
    renderFolders();
}

// NEW: File Deletion Function
function deleteFile() {
    const fileName = document.getElementById('confirmDeleteButton').getAttribute('data-id');
    const folderId = document.getElementById('confirmDeleteButton').getAttribute('data-folder-id');

    const folders = JSON.parse(localStorage.getItem('folders'));
    const folder = folders.find(f => f.id == folderId);

    if (folder) {
        folder.files = folder.files.filter(file => file.name !== fileName);
        localStorage.setItem('folders', JSON.stringify(folders));
    }
    closeConfirmDeleteModal();
    renderFolders();
}

// --- FOLDER LOGIC ---

if(window.location.pathname.includes('card.html')){
  const cardId = localStorage.getItem('currentCard');
  const cards = JSON.parse(localStorage.getItem('cards'));
  const card = cards.find(c=>c.id==cardId) || {name:'Untitled'};
  document.getElementById('cardTitle').innerText = card.name;
  
  renderCardNavList(); // Render Card list on Card page
  renderFolders();
}

function showNewFolder(){ document.getElementById('folderModal').classList.remove('hidden'); }
function closeFolderModal(){ document.getElementById('folderModal').classList.add('hidden'); }

function createFolder(){
  const name = document.getElementById('folderInput').value.trim();
  if(!name) return alert('Enter folder name');
  const folders = JSON.parse(localStorage.getItem('folders'));
  const id = Date.now();
  const cardId = localStorage.getItem('currentCard');
  folders.unshift({id, cardId, name, files: []});
  localStorage.setItem('folders', JSON.stringify(folders));
  closeFolderModal();
  renderFolders();
}

function renderFolders(){
  const cardId = localStorage.getItem('currentCard');
  const folders = JSON.parse(localStorage.getItem('folders')).filter(f=>f.cardId==cardId);
  const area = document.getElementById('foldersArea');
  if(!area) return;
  area.innerHTML = '';
  folders.forEach(f=>{
    const node = document.createElement('div');
    node.className = 'folder';
    // Restored file input and added Delete Folder button
    node.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4>${f.name}</h4>
          <button class="btn ghost small" onclick="openConfirmDelete('folder', ${f.id})">Delete</button>
        </div>
        <div class="muted small">Upload files to this folder</div>
        <input type="file" onchange="uploadFile(${f.id}, this.files[0])" />
        <div class="files" id="files-${f.id}"></div>
    `;
    area.appendChild(node);
    renderFiles(f);
  });
}

function renderFiles(folder){
  const el = document.getElementById('files-'+folder.id);
  if(!el) return;
  el.innerHTML = '';
  folder.files.forEach(file=>{
    const fileNode = document.createElement('div');
    fileNode.style.display = 'flex';
    fileNode.style.justifyContent = 'space-between';
    fileNode.style.alignItems = 'center';
    
    const a = document.createElement('a');
    a.href = file.data;
    a.download = file.name;
    a.className = 'file-link';
    a.innerText = file.name;
    
    // Added Delete File button next to the file link
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn ghost small';
    deleteBtn.innerText = 'X';
    deleteBtn.style.padding = '4px 8px';
    deleteBtn.onclick = (e) => {
        e.stopPropagation();
        openConfirmDelete('file', file.name, folder.id);
    };

    fileNode.appendChild(a);
    fileNode.appendChild(deleteBtn);
    el.appendChild(fileNode);
  });
}

function uploadFile(folderId, file){
  if(!file) return;
  const reader = new FileReader();
  reader.onload = e=>{
    const folders = JSON.parse(localStorage.getItem('folders'));
    const f = folders.find(x=>x.id==folderId);
    if(!f.files) f.files = [];
    f.files.unshift({name:file.name, data:e.target.result});
    localStorage.setItem('folders', JSON.stringify(folders));
    renderFolders();
  };
  reader.readAsDataURL(file);
}
/**
 * Library Pro - Smart Edition
 * Master Client-Side Database & Interface Controller
 */

// Initialize Database Storage Key
const DB_STORAGE_KEY = 'promptLibraryProSmartDB';

// Application State
let state = {
  categories: [],
  folders: {},
  prompts: {}
};

// Selections for Bulk Actions
let selectedPrompts = new Set();

// Active Filters
let activeView = 'home'; // 'home' or 'library'
let filters = {
  category: null,      // active category name, or null for all
  folderId: null,      // active folder ID, or null for all
  searchQuery: '',     // header search content
  favoriteOnly: false, // overall favorite toggle
  sortBy: 'default'    // sorting mechanism
};

// Modal Tracking
let activeEditPromptId = null;

// Initial Database Seeding if not present
const SEED_DATA = {
  categories: ["Coding Assistant", "Creative Writing", "Marketing & Copy", "UI/UX Design"],
  folders: {
    "folder1": {
      id: "folder1",
      name: "JavaScript Scripts",
      category: "Coding Assistant",
      creationDate: "2026-05-20T10:00:00Z"
    },
    "folder2": {
      id: "folder2",
      name: "SEO Blog Posts",
      category: "Marketing & Copy",
      creationDate: "2026-05-22T11:00:00Z"
    },
    "folder3": {
      id: "folder3",
      name: "World Building",
      category: "Creative Writing",
      creationDate: "2026-05-25T14:00:00Z"
    }
  },
  prompts: {
    "prompt1": {
      id: "prompt1",
      title: "Refactor JavaScript Function",
      text: "Please review and refactor the following [language] function to improve its readability, performance, and memory usage. Here is the code:\n\n```js\n[code]\n```\n\nProvide the refactored code and list the specific optimizations applied using [style] guidelines.",
      keywords: ["refactor", "clean-code", "javascript"],
      category: "Coding Assistant",
      folderId: "folder1",
      favorite: true,
      usageCount: 42,
      imageBase64: "", // Will render category placeholder automatically
      creationDate: "2026-05-21T10:15:00Z"
    },
    "prompt2": {
      id: "prompt2",
      title: "High-Converting Hero Section Copy",
      text: "Write an engaging and high-converting copywriting draft for the hero section of a SaaS startup addressing [target_audience]. The startup name is [product_name] and its core value proposition is [value_prop]. Make the headline bold and persuasive, followed by an elegant supporting sub-headline and a clear, action-oriented call to action (CTA) button, written in a [tone] tone.",
      keywords: ["copywriting", "saas", "hero"],
      category: "Marketing & Copy",
      folderId: "folder2",
      favorite: true,
      usageCount: 68,
      imageBase64: "",
      creationDate: "2026-05-23T11:32:00Z"
    },
    "prompt3": {
      id: "prompt3",
      title: "Character Backstory Creator",
      text: "Create a rich, multi-dimensional character backstory for a [genre] story. The character is a [archetype] named [name], who struggles with [flaw] and is motivated by [motivation]. Include key defining events from their childhood, their rise to prominence, and their current primary conflict.",
      keywords: ["fantasy", "fiction", "character"],
      category: "Creative Writing",
      folderId: "folder3",
      favorite: false,
      usageCount: 15,
      imageBase64: "",
      creationDate: "2026-05-26T14:20:00Z"
    },
    "prompt4": {
      id: "prompt4",
      title: "Tailwind Component Builder",
      text: "Design a fully responsive client-side [component_name] component using HTML and Tailwind CSS utility classes. The design should utilize a [theme] style with [accent_color] secondary accent highlights. Ensure all states like hover, active, and focus are clearly styled. Output the clean code directly in a single code block.",
      keywords: ["tailwind", "css", "component"],
      category: "Coding Assistant",
      folderId: "folder1",
      favorite: false,
      usageCount: 29,
      imageBase64: "",
      creationDate: "2026-05-24T09:25:00Z"
    },
    "prompt5": {
      id: "prompt5",
      title: "AIDA Email Marketing Campaign",
      text: "Draft a high-converting 3-part marketing email series utilizing the AIDA (Attention, Interest, Desire, Action) framework. The campaign goals are to explain the [problem] and introduce the [offer] to our readers. Keep the tone [tone_style] and target an outstanding click-through rate with powerful subject lines.",
      keywords: ["email", "marketing", "aida"],
      category: "Marketing & Copy",
      folderId: "folder2",
      favorite: false,
      usageCount: 31,
      imageBase64: "",
      creationDate: "2026-05-25T16:50:00Z"
    },
    "prompt6": {
      id: "prompt6",
      title: "UI Mockup Generator Instruction",
      text: "Describe a detailed visual user interface layout mockup for a [app_type] mobile application. The main dashboard should support a [layout_style] format, utilizing a modern, eye-friendly [color_palette] system. List out all major elements and content modules to help a generative image model render this interface exactly.",
      keywords: ["prompt-engineering", "midjourney", "ui-ux"],
      category: "UI/UX Design",
      folderId: "",
      favorite: true,
      usageCount: 54,
      imageBase64: "",
      creationDate: "2026-05-27T08:15:00Z"
    }
  }
};

// Map of categories to beautiful CSS background gradients (fallback images)
const CATEGORY_GRADIENTS = {
  "Coding Assistant": "from-blue-600 to-indigo-900",
  "Creative Writing": "from-purple-600 to-pink-900",
  "Marketing & Copy": "from-emerald-600 to-teal-900",
  "UI/UX Design": "from-rose-600 to-violet-900",
  "Default": "from-slate-700 to-slate-900"
};

// Map of categories to Lucide-compatible HTML snippets (for dynamic rendering)
const CATEGORY_ICONS = {
  "Coding Assistant": '<i data-lucide="code" class="w-4 h-4"></i>',
  "Creative Writing": '<i data-lucide="pen-tool" class="w-4 h-4"></i>',
  "Marketing & Copy": '<i data-lucide="megaphone" class="w-4 h-4"></i>',
  "UI/UX Design": '<i data-lucide="palette" class="w-4 h-4"></i>',
  "Default": '<i data-lucide="hash" class="w-4 h-4"></i>'
};

// UTILITIES
function sanitizeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function generateUID() {
  return 'id_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now();
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  
  const bgClass = type === 'success' ? 'bg-indigo-600 border-indigo-400' : 'bg-rose-900 border-rose-500';
  toast.className = `${bgClass} text-white px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2 text-sm font-medium transition-all duration-300 transform translate-y-4 opacity-0 animate-fade-in`;
  
  const icon = type === 'success' ? 
    '<i data-lucide="check-circle" class="w-4 h-4 text-indigo-200"></i>' : 
    '<i data-lucide="alert-triangle" class="w-4 h-4 text-rose-300"></i>';
    
  toast.innerHTML = `${icon}<span>${message}</span>`;
  container.appendChild(toast);
  lucide.createIcons();
  
  // Animate Entrance
  setTimeout(() => {
    toast.classList.remove('translate-y-4', 'opacity-0');
  }, 10);
  
  // Removal
  setTimeout(() => {
    toast.classList.add('translate-y-[-4px]', 'opacity-0');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

// STORAGE ENGINE
function loadDB() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      state = JSON.parse(raw);
      // Validate schema properties
      if (!state.categories || !Array.isArray(state.categories)) {
        state.categories = [];
      } else {
        state.categories = state.categories.filter(c => typeof c === 'string' && c.trim() !== '');
      }
      if (!state.folders || typeof state.folders !== 'object') {
        state.folders = {};
      }
      if (!state.prompts || typeof state.prompts !== 'object') {
        state.prompts = {};
      }
      
      // Migrate and normalize all prompts
      let needsSave = false;
      Object.keys(state.prompts).forEach(pid => {
        const p = state.prompts[pid];
        if (p) {
          if (!p.keywords || !Array.isArray(p.keywords)) {
            p.keywords = [];
            needsSave = true;
          } else {
            const cleanKw = p.keywords.filter(kw => typeof kw === 'string' && kw.trim() !== '');
            if (cleanKw.length !== p.keywords.length) {
              p.keywords = cleanKw;
              needsSave = true;
            }
          }
          if (p.title === undefined || p.title === null) { p.title = ''; needsSave = true; }
          if (p.text === undefined || p.text === null) { p.text = ''; needsSave = true; }
          if (p.category === undefined || p.category === null) { p.category = 'General'; needsSave = true; }
          if (p.folderId === undefined || p.folderId === null) { p.folderId = ''; needsSave = true; }
          if (p.usageCount === undefined || p.usageCount === null) { p.usageCount = 0; needsSave = true; }
        }
      });
      if (needsSave) {
        saveDB();
      }
    } else {
      // Seed Database
      state = JSON.parse(JSON.stringify(SEED_DATA));
      saveDB();
    }
  } catch (err) {
    console.error("Failed to load prompt database:", err);
    state = JSON.parse(JSON.stringify(SEED_DATA));
  }
}

function saveDB() {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(state));
  recalculateAppStats();
}

// BACKUP / RESTORE
function exportDatabase() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `library_pro_smart_backup_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  showToast("Database exported successfully!");
}

function setupImportListener() {
  const importFile = document.getElementById('importFile');
  importFile.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(evt) {
      try {
        const importedData = JSON.parse(evt.target.result);
        if (importedData.categories && importedData.folders && importedData.prompts) {
          state = importedData;
          saveDB();
          selectedPrompts.clear();
          renderSidebar();
          renderMain();
          showToast("Database imported and restored successfully!");
        } else {
          showToast("Invalid file structure. Must contain categories, folders, and prompts.", "error");
        }
      } catch (err) {
        showToast("Error parsing raw JSON backup.", "error");
      }
      importFile.value = ''; // Reset input
    };
    reader.readAsText(file);
  });
}

// STATS CALCULATION
let globalStats = {
  totalPrompts: 0,
  totalFolders: 0,
  totalCategories: 0,
  totalCopies: 0
};

function recalculateAppStats() {
  const promptsArray = Object.values(state.prompts);
  globalStats.totalPrompts = promptsArray.length;
  globalStats.totalFolders = Object.keys(state.folders).length;
  globalStats.totalCategories = state.categories.length;
  globalStats.totalCopies = promptsArray.reduce((acc, prompt) => acc + (prompt.usageCount || 0), 0);
  
  // Updates sidebar indicators
  document.getElementById('sidebar-count-prompts').innerText = globalStats.totalPrompts;
  document.getElementById('sidebar-count-folders').innerText = globalStats.totalFolders;
}

// INTERACTIVE COMPILATION LOGIC
function extractPromptVariables(text) {
  if (!text) return [];
  const matches = [...text.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]);
  return Array.from(new Set(matches)); // unique variables
}

function compileHTMLPreview(text, valMap) {
  let output = sanitizeHTML(text);
  for (const [vName, value] of Object.entries(valMap)) {
    const targetToken = `\\[${escapeRegExp(vName)}\\]`;
    const replaceValue = value.trim() !== '' ? 
      `<span class="compiled-var-highlight animate-fade-in">${sanitizeHTML(value)}</span>` : 
      `<span class="text-indigo-400 bg-indigo-950/45 px-1.5 py-0.5 rounded border border-indigo-800/60 font-mono text-[11px] font-bold">[${sanitizeHTML(vName)}]</span>`;
    
    output = output.replace(new RegExp(targetToken, 'g'), replaceValue);
  }
  return output.replace(/\n/g, '<br>');
}

function compilePlainCopy(text, valMap) {
  let output = text;
  for (const [vName, value] of Object.entries(valMap)) {
    const targetToken = `[${vName}]`;
    const replaceValue = value.trim() !== '' ? value : `[${vName}]`;
    output = output.replace(new RegExp(escapeRegExp(targetToken), 'g'), replaceValue);
  }
  return output;
}

// DOM RENDERING ENGINE
function changeView(newView) {
  activeView = newView;
  selectedPrompts.clear();
  updateBulkToolbar();
  
  // Render updates
  renderSidebar();
  renderMain();
}

function clearFilters() {
  filters.category = null;
  filters.folderId = null;
  filters.favoriteOnly = false;
  selectedPrompts.clear();
  updateBulkToolbar();
  
  renderSidebar();
  renderMain();
}

function renderSidebar() {
  // Navigation active classes toggling
  const navHome = document.getElementById('nav-home');
  const navFavs = document.getElementById('nav-favorites');
  
  if (activeView === 'home') {
    navHome.className = "flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800 text-indigo-400 font-medium transition-all group pointer-events-none";
    navFavs.className = "flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-all cursor-pointer group";
  } else if (filters.favoriteOnly) {
    navHome.className = "flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-all cursor-pointer group";
    navFavs.className = "flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800 text-indigo-400 font-medium transition-all group pointer-events-none";
  } else {
    navHome.className = "flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-all cursor-pointer group";
    navFavs.className = "flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-all cursor-pointer group";
  }
  
  // Render Dynamic Category List in Sidebar
  const categoriesList = document.getElementById('sidebar-categories-list');
  categoriesList.innerHTML = '';
  
  state.categories.forEach(categoryName => {
    // Count prompts in this category
    const count = Object.values(state.prompts).filter(p => p.category === categoryName).length;
    const isSelected = (activeView === 'library' && filters.category === categoryName && !filters.folderId && !filters.favoriteOnly);
    
    const li = document.createElement('li');
    li.className = "relative group-item";
    
    const activeSidebarClass = isSelected 
      ? 'bg-indigo-950/60 border border-indigo-800 text-slate-100 font-medium' 
      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent';
      
    const iconSVG = CATEGORY_ICONS[categoryName] || CATEGORY_ICONS["Default"];
    
    li.innerHTML = `
      <div class="flex items-center justify-between w-full px-3 py-2 rounded-xl text-sm transition-all cursor-pointer ${activeSidebarClass}">
        <div class="flex items-center gap-2.5 min-w-0" onclick="selectCategoryFilter('${categoryName}')">
          <span class="text-indigo-400">${iconSVG}</span>
          <span class="truncate block">${categoryName}</span>
        </div>
        <div class="flex items-center gap-1.5 ml-2">
          <span class="text-[11px] bg-slate-800 text-slate-500 font-bold px-1.5 py-0.5 rounded-full group-hover:bg-slate-700">${count}</span>
          <button onclick="deleteCategory(event, '${categoryName}')" class="text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded cursor-pointer" title="Delete Category">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>
    `;
    
    // Add dynamic hovering class trigger
    li.classList.add('group');
    categoriesList.appendChild(li);
  });
  
  // Refresh Lucide Icons in sidebar
  lucide.createIcons();
}

function deleteCategory(event, categoryName) {
  event.stopPropagation();
  if (confirm(`Are you sure you want to delete the category "${categoryName}"? All folders and prompts belonging to this category will be reset to General.`)) {
    // Remove category
    state.categories = state.categories.filter(c => c !== categoryName);
    
    // Reset affected folders
    Object.keys(state.folders).forEach(fid => {
      if (state.folders[fid].category === categoryName) {
        state.folders[fid].category = "General";
      }
    });
    
    // Reset affected prompts
    Object.keys(state.prompts).forEach(pid => {
      if (state.prompts[pid].category === categoryName) {
        state.prompts[pid].category = "General";
      }
    });
    
    // Ensure "General" category exists
    if (!state.categories.includes("General")) {
      state.categories.push("General");
    }
    
    if (filters.category === categoryName) {
      filters.category = null;
      filters.folderId = null;
    }
    
    saveDB();
    renderSidebar();
    renderMain();
    showToast(`Category "${categoryName}" deleted.`);
  }
}

function selectCategoryFilter(catName) {
  filters.category = catName;
  filters.folderId = null;
  filters.favoriteOnly = false;
  activeView = 'library';
  selectedPrompts.clear();
  updateBulkToolbar();
  
  renderSidebar();
  renderMain();
}

function selectFolderFilter(folderId) {
  const folder = state.folders[folderId];
  if (!folder) return;
  filters.category = folder.category;
  filters.folderId = folderId;
  filters.favoriteOnly = false;
  activeView = 'library';
  selectedPrompts.clear();
  updateBulkToolbar();
  
  renderSidebar();
  renderMain();
}

function selectFavoriteShortcut() {
  filters.favoriteOnly = true;
  filters.category = null;
  filters.folderId = null;
  activeView = 'library';
  selectedPrompts.clear();
  updateBulkToolbar();
  
  renderSidebar();
  renderMain();
}

function handleSidebarAddNewCategory(e) {
  e.preventDefault();
  const input = document.getElementById('new-category-input');
  const catName = input.value.trim();
  
  if (catName === '') return;
  
  if (state.categories.some(c => typeof c === 'string' && c.toLowerCase() === catName.toLowerCase())) {
    showToast("Category name already exists!", "error");
    return;
  }
  
  state.categories.push(catName);
  input.value = '';
  saveDB();
  renderSidebar();
  renderMain();
  showToast(`Category "${catName}" added successfully.`);
}

// BREADCRUMBS WRITER
function updateBreadcrumbs() {
  const container = document.getElementById('breadcrumbs-container');
  container.innerHTML = '';
  
  // Home Breadcrumb node
  const homeNode = document.createElement('span');
  homeNode.className = "hover:text-slate-100 cursor-pointer transition-colors";
  homeNode.innerText = "Library Pro";
  homeNode.onclick = () => changeView('home');
  container.appendChild(homeNode);
  
  if (activeView === 'home') {
    const activeLabel = document.createElement('span');
    activeLabel.className = "text-slate-500 select-none ml-2 flex items-center gap-2";
    activeLabel.innerHTML = '<i data-lucide="chevron-right" class="w-3.5 h-3.5"></i> Dashboard';
    container.appendChild(activeLabel);
  } else if (filters.favoriteOnly) {
    const activeLabel = document.createElement('span');
    activeLabel.className = "text-slate-500 select-none ml-2 flex items-center gap-2";
    activeLabel.innerHTML = '<i data-lucide="chevron-right" class="w-3.5 h-3.5"></i> Favorites Library';
    container.appendChild(activeLabel);
  } else {
    // Category Breadcrumb
    if (filters.category) {
      const catSeparator = document.createElement('span');
      catSeparator.className = "text-slate-600 select-none ml-2 flex items-center gap-2";
      catSeparator.innerHTML = '<i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>';
      container.appendChild(catSeparator);
      
      const catNode = document.createElement('span');
      catNode.className = "hover:text-slate-100 cursor-pointer transition-colors ml-2";
      catNode.innerText = filters.category;
      catNode.onclick = () => {
        filters.folderId = null;
        selectedPrompts.clear();
        updateBulkToolbar();
        renderMain();
      };
      container.appendChild(catNode);
    }
    
    // Folder Breadcrumb
    if (filters.folderId) {
      const folder = state.folders[filters.folderId];
      if (folder) {
        const foldSeparator = document.createElement('span');
        foldSeparator.className = "text-slate-600 select-none ml-2 flex items-center gap-2";
        foldSeparator.innerHTML = '<i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>';
        container.appendChild(foldSeparator);
        
        const foldNode = document.createElement('span');
        foldNode.className = "text-indigo-400 font-medium truncate max-w-[150px] ml-2";
        foldNode.innerText = folder.name;
        container.appendChild(foldNode);
      }
    }
  }
  lucide.createIcons();
}

// MAIN CONTENT ROUTER
function renderMain() {
  updateBreadcrumbs();
  
  const dashboardViewEl = document.getElementById('view-home-dashboard');
  const libraryViewEl = document.getElementById('view-library-grid');
  
  if (activeView === 'home') {
    dashboardViewEl.classList.remove('hidden');
    libraryViewEl.classList.add('hidden');
    renderHomeDashboard();
  } else {
    dashboardViewEl.classList.add('hidden');
    libraryViewEl.classList.remove('hidden');
    renderLibraryGrid();
  }
}

// 1. HOME DASHBOARD VIEW
function renderHomeDashboard() {
  // Stat Counters
  document.getElementById('stat-total-prompts').innerText = globalStats.totalPrompts;
  document.getElementById('stat-total-folders').innerText = globalStats.totalFolders;
  document.getElementById('stat-total-categories').innerText = globalStats.totalCategories;
  document.getElementById('stat-total-interactions').innerText = globalStats.totalCopies;
  
  // Render Top 6 Used Prompts
  const topPromptsContainer = document.getElementById('dashboard-top-prompts-grid');
  topPromptsContainer.innerHTML = '';
  
  // Sort by usageCount descending
  const sortedByPopularity = Object.values(state.prompts)
    .sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0))
    .slice(0, 6);
    
  if (sortedByPopularity.length === 0) {
    topPromptsContainer.className = "flex flex-col items-center justify-center p-8 bg-slate-800/20 rounded-2xl border border-slate-800/60 text-center";
    topPromptsContainer.innerHTML = `
      <div class="p-3 bg-slate-800/70 border border-slate-700/60 rounded-xl mb-3 text-slate-400">
        <i data-lucide="bookmark-x" class="w-6 h-6"></i>
      </div>
      <p class="text-sm text-slate-400">No prompts in your library yet. Create your first prompt to get started!</p>
    `;
  } else {
    topPromptsContainer.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4.5 animate-slide-up";
    
    sortedByPopularity.forEach((prompt, idx) => {
      const gradient = CATEGORY_GRADIENTS[prompt.category] || CATEGORY_GRADIENTS["Default"];
      const keywordsHTML = (prompt.keywords || []).map(kw => `
        <span class="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md bg-slate-850 border border-slate-850 text-slate-450">${sanitizeHTML(kw)}</span>
      `).join('');
      
      const snippet = prompt.text.length > 90 ? prompt.text.substring(0, 90) + '...' : prompt.text;
      
      const card = document.createElement('div');
      card.className = "relative group flex flex-col justify-between p-4.5 rounded-xl bg-slate-900 border border-slate-800/80 hover:border-slate-700/80 hover:bg-slate-900/90 shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer";
      card.setAttribute('id', `top-used-${prompt.id}`);
      card.onclick = () => openDetailModal(prompt.id);
      
      card.innerHTML = `
        <div>
          <!-- Visual Header -->
          <div class="mb-3.5 relative h-24 rounded-lg overflow-hidden bg-gradient-to-br ${gradient} flex items-center justify-center border border-slate-800/60 shadow-inner">
            ${prompt.imageBase64 ? 
              `<img src="${prompt.imageBase64}" class="w-full h-full object-cover max-w-full" alt="Prompt Hero" referrerPolicy="no-referrer">` :
              `<div class="opacity-15 absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]"></div>
               <span class="text-white drop-shadow-md scale-125">${CATEGORY_ICONS[prompt.category] || CATEGORY_ICONS["Default"]}</span>`
            }
            <!-- Rank Badge -->
            <div class="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/90 border border-slate-800 text-slate-200 text-[10px] font-bold tracking-wide flex items-center gap-1">
              <span class="text-indigo-400">#${idx + 1}</span> Popular
            </div>
          </div>
          
          <div class="flex items-center gap-2 mb-1 min-w-0">
            <span class="text-indigo-400 shrink-0 text-xs">${CATEGORY_ICONS[prompt.category] || CATEGORY_ICONS["Default"]}</span>
            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">${prompt.category}</span>
          </div>
          <h4 class="text-sm font-bold text-slate-100 group-hover:text-indigo-400 transition-colors mb-1.5 font-display leading-tight">${sanitizeHTML(prompt.title)}</h4>
          <p class="text-[11px] text-slate-400 leading-relaxed mb-3.5 line-clamp-2 italic font-sans">${sanitizeHTML(snippet)}</p>
        </div>
        
        <div class="flex items-center justify-between pt-3 border-t border-slate-850 mt-auto">
          <div class="flex flex-wrap gap-1 items-center min-w-0">
            ${keywordsHTML}
          </div>
          <div class="flex items-center gap-1.5 text-slate-400 font-bold text-[11px] bg-slate-950 px-2 py-0.5 rounded-md shrink-0 border border-slate-850">
            <i data-lucide="copy" class="w-3 h-3 text-indigo-400"></i>
            <span>${prompt.usageCount || 0}</span>
          </div>
        </div>
      `;
      topPromptsContainer.appendChild(card);
    });
  }
  
  // Render Categories Overview
  const categoriesOverviewContainer = document.getElementById('dashboard-categories-overview-grid');
  categoriesOverviewContainer.innerHTML = '';
  
  if (state.categories.length === 0) {
    categoriesOverviewContainer.innerHTML = '<p class="text-sm text-slate-400 text-center col-span-full py-4">No categories configured.</p>';
  } else {
    categoriesOverviewContainer.className = "flex flex-col gap-3.5 animate-slide-up duration-500";
    
    state.categories.forEach(catName => {
      // Find matching folders
      const folderCount = Object.values(state.folders).filter(f => f.category === catName).length;
      // Find matching prompts
      const promptCount = Object.values(state.prompts).filter(p => p.category === catName).length;
      const gradient = CATEGORY_GRADIENTS[catName] || CATEGORY_GRADIENTS["Default"];
      
      const totalPrompts = Object.values(state.prompts).length;
      const percentage = totalPrompts > 0 ? Math.round((promptCount / totalPrompts) * 100) : 0;
      
      const progressColors = {
        "Coding Assistant": "from-blue-500 to-indigo-500",
        "Creative Writing": "from-purple-500 to-pink-550",
        "Marketing & Copy": "from-emerald-500 to-teal-500",
        "UI/UX Design": "from-rose-500 to-violet-500"
      };
      const barGradient = progressColors[catName] || "from-slate-500 to-slate-400";
      
      const card = document.createElement('div');
      card.className = "group relative overflow-hidden flex flex-col items-start p-4 rounded-xl bg-slate-900 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/90 cursor-pointer transition-all duration-300 shadow-sm";
      card.onclick = () => selectCategoryFilter(catName);
      
      card.innerHTML = `
        <!-- Background category watermark logo -->
        <div class="absolute -right-2 -top-2 opacity-5 group-hover:opacity-10 transition-all duration-500 scale-[2.5] text-white">
          ${CATEGORY_ICONS[catName] || CATEGORY_ICONS["Default"]}
        </div>
        
        <div class="flex items-center justify-between w-full mb-3.5">
          <div class="flex items-center gap-3 min-w-0">
            <div class="p-2.5 rounded-lg bg-gradient-to-br ${gradient} text-white shrink-0 border border-white/5 shadow-md">
              ${CATEGORY_ICONS[catName] || CATEGORY_ICONS["Default"]}
            </div>
            <div class="min-w-0">
              <h5 class="text-sm font-bold text-slate-100 truncate group-hover:text-indigo-400 font-display transition-colors">${catName}</h5>
              <span class="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mt-0.5">${promptCount} prompts • ${folderCount} folders</span>
            </div>
          </div>
          <div class="p-1 rounded-lg border border-slate-800 text-slate-500 group-hover:text-slate-300 group-hover:bg-slate-800 transition-all">
            <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
          </div>
        </div>
        
        <!-- Bento Style Density Sharing Bar -->
        <div class="w-full mt-1 border-t border-slate-850/40 pt-3">
          <div class="flex justify-between items-center text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-widest font-mono">
            <span>Density Share</span>
            <span class="text-indigo-400">${percentage}%</span>
          </div>
          <div class="w-full h-1.5 bg-slate-950 border border-slate-850 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r ${barGradient} rounded-full" style="width: ${percentage}%"></div>
          </div>
        </div>
      `;
      categoriesOverviewContainer.appendChild(card);
    });
  }
  
  lucide.createIcons();
}

// 2. LIBRARY GRID VIEW (FOLDERS & PROMPT CARDS)
function renderLibraryGrid() {
  const container = document.getElementById('library-contents');
  container.innerHTML = '';
  
  // Folders Rendering Box Header
  const foldersWrapper = document.createElement('div');
  foldersWrapper.className = "mb-8";
  
  // Filter state indicators
  const matchingFolders = Object.values(state.folders).filter(f => {
    // If we have selected a category, only show folders in that category.
    if (filters.category && f.category !== filters.category) return false;
    // Do not show folders in favorite view unless there is explicitly a selection mismatch
    if (filters.favoriteOnly) return false;
    return true;
  });
  
  // Draw folders if we aren't viewing inside a folder or looking ONLY at favorites
  if (!filters.folderId && !filters.favoriteOnly) {
    if (matchingFolders.length > 0) {
      foldersWrapper.innerHTML = `
        <h3 class="text-xs font-bold text-slate-550 uppercase tracking-widest mb-4 flex items-center gap-2">
          <i data-lucide="folders" class="w-4 h-4 text-slate-500 animate-pulse"></i> Folders (${matchingFolders.length})
        </h3>
        <div id="folders-inline-grid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-slide-up"></div>
      `;
      container.appendChild(foldersWrapper);
      
      const foldersGrid = document.getElementById('folders-inline-grid');
      matchingFolders.forEach(folder => {
        // Count how many prompts inside this folder
        const count = Object.values(state.prompts).filter(p => p.folderId === folder.id).length;
        
        const card = document.createElement('div');
        card.className = "group flex items-center justify-between p-4 rounded-xl bg-slate-800/30 hover:bg-slate-800/70 border border-slate-800/80 hover:border-slate-700 cursor-pointer transition-all duration-200 shadow-sm";
        card.onclick = () => selectFolderFilter(folder.id);
        
        card.innerHTML = `
          <div class="flex items-center gap-3.5 min-w-0">
            <div class="p-3 rounded-lg bg-indigo-950/60 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white shrink-0 border border-indigo-900/40 group-hover:border-indigo-500 transition-all">
              <i data-lucide="folder" class="w-5 h-5"></i>
            </div>
            <div class="min-w-0">
              <h4 class="text-sm font-semibold text-slate-200 group-hover:text-indigo-400 transition-colors truncate">${sanitizeHTML(folder.name)}</h4>
              <span class="text-xs text-slate-550 block mt-0.5 font-medium">${count} prompts</span>
            </div>
          </div>
          <button onclick="deleteFolder(event, '${folder.id}')" class="text-slate-500 hover:text-rose-450 p-1 rounded hover:bg-slate-700/50 opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0" title="Delete Folder">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        `;
        foldersGrid.appendChild(card);
      });
    }
  }
  
  // Filter Prompts Array
  let promptsList = Object.values(state.prompts);
  
  // A. Category Filter
  if (filters.category) {
    promptsList = promptsList.filter(p => p.category === filters.category);
  }
  // B. Folder Filter
  if (filters.folderId) {
    promptsList = promptsList.filter(p => p.folderId === filters.folderId);
  }
  // C. Favorites Toggle
  if (filters.favoriteOnly) {
    promptsList = promptsList.filter(p => p.favorite);
  }
  // D. Search Box Query
  if (filters.searchQuery.trim() !== '') {
    const q = filters.searchQuery.toLowerCase();
    promptsList = promptsList.filter(p => 
      (p.title || '').toLowerCase().includes(q) || 
      (p.text || '').toLowerCase().includes(q) || 
      (p.keywords || []).some(kw => typeof kw === 'string' && kw.toLowerCase().includes(q))
    );
  }
  
  // E. Dynamic Sorting
  if (filters.sortBy === 'popular') {
    promptsList.sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
  } else if (filters.sortBy === 'newest' || filters.sortBy === 'recently_added') {
    promptsList.sort((a, b) => new Date(b.creationDate || 0) - new Date(a.creationDate || 0));
  } else if (filters.sortBy === 'oldest') {
    promptsList.sort((a, b) => new Date(a.creationDate || 0) - new Date(b.creationDate || 0));
  } else {
    // default: alphabetical title sort
    promptsList.sort((a, b) => a.title.localeCompare(b.title));
  }
  
  // Prompts Header Label
  const promptsWrapper = document.createElement('div');
  promptsWrapper.innerHTML = `
    <h3 class="text-xs font-bold text-slate-550 uppercase tracking-widest mb-4 flex items-center gap-2">
      <i data-lucide="terminal" class="w-4 h-4 text-slate-500 animate-pulse"></i> Prompts (${promptsList.length})
    </h3>
    <div id="prompts-inline-grid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-slide-up duration-400"></div>
  `;
  container.appendChild(promptsWrapper);
  
  const promptsGrid = document.getElementById('prompts-inline-grid');
  
  if (promptsList.length === 0) {
    promptsGrid.className = "flex flex-col items-center justify-center py-16 px-4 bg-slate-800/10 rounded-2xl border border-slate-800/50 text-center";
    promptsGrid.innerHTML = `
      <div class="p-4 bg-slate-800/40 rounded-full text-slate-400 border border-slate-700/30 mb-4 animate-bounce">
        <i data-lucide="search-code" class="w-7 h-7 text-indigo-400"></i>
      </div>
      <h4 class="text-sm font-semibold text-slate-300">No prompts found matching your selections</h4>
      <p class="text-xs text-slate-500 mt-1 max-w-sm">Try widening your search keywords, clear category filters, or write a brand new prompt inside this container.</p>
    `;
  } else {
    promptsGrid.className = "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-slide-up";
    
    promptsList.forEach(prompt => {
      const gradient = CATEGORY_GRADIENTS[prompt.category] || CATEGORY_GRADIENTS["Default"];
      const isStarred = prompt.favorite;
      const isSelected = selectedPrompts.has(prompt.id);
      
      const keywordsHTML = (prompt.keywords || []).map(kw => `
        <span class="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md bg-slate-850 border border-slate-850 text-slate-450">${sanitizeHTML(kw)}</span>
      `).join('');
      
      const snippet = prompt.text.length > 90 ? prompt.text.substring(0, 90) + '...' : prompt.text;
      
      const card = document.createElement('div');
      card.className = `group relative flex flex-col justify-between p-4.5 rounded-xl transition-all duration-300 transform select-none cursor-pointer ${
        isSelected ? 'bg-slate-900 border-indigo-500 shadow-lg shadow-indigo-500/5 -translate-y-0.5 scale-[1.01]' : 'bg-slate-900 border border-slate-800/80 hover:border-slate-700/80 hover:bg-slate-900/95 hover:shadow-md hover:-translate-y-0.5'
      }`;
      card.setAttribute('id', `prompt-card-${prompt.id}`);
      
      // Let individual card handle click nicely, but ignore if clicks are precise buttons
      card.onclick = (e) => {
        // Stop detail pop if checking the checkbox, star, or copy utility
        if (e.target.closest('.card-checkbox') || e.target.closest('.star-btn') || e.target.closest('.copy-now-btn')) {
          e.stopPropagation();
          return;
        }
        openDetailModal(prompt.id);
      };
      
      card.innerHTML = `
        <div>
          <!-- Visual Overlay Content Area -->
          <div class="mb-3.5 relative h-24 rounded-lg overflow-hidden bg-gradient-to-br ${gradient} flex items-center justify-center border border-slate-800/60 shadow-inner">
            ${prompt.imageBase64 ? 
              `<img src="${prompt.imageBase64}" class="w-full h-full object-cover max-w-full" alt="Prompt Graphic" referrerPolicy="no-referrer">` :
              `<div class="opacity-15 absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]"></div>
               <span class="text-white drop-shadow-md scale-125">${CATEGORY_ICONS[prompt.category] || CATEGORY_ICONS["Default"]}</span>`
            }
            
            <!-- Bulk Action Checkbox Top Left -->
            <div class="absolute top-2 left-2 p-1 rounded z-10 bg-slate-950/90 hover:bg-slate-900 border border-slate-800 shadow-md card-checkbox">
              <input type="checkbox" class="w-3.5 h-3.5 accent-indigo-500 cursor-pointer rounded bg-slate-950" ${isSelected ? 'checked' : ''} onclick="toggleSelectPrompt('${prompt.id}')">
            </div>
            
            <!-- Favorite Selector Top Right -->
            <button onclick="togglePromptFavorite('${prompt.id}')" class="star-btn absolute top-2 right-2 p-1 rounded bg-slate-950/90 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-indigo-400 z-10 cursor-pointer shadow-md" title="${isStarred ? 'Unfavorite' : 'Favorite'}">
              <i data-lucide="star" class="w-3.5 h-3.5 ${isStarred ? 'fill-indigo-500 text-indigo-400' : 'text-slate-400'}"></i>
            </button>
          </div>
          
          <div class="flex items-center gap-2 mb-1 min-w-0">
            <span class="text-indigo-400 shrink-0 text-xs">${CATEGORY_ICONS[prompt.category] || CATEGORY_ICONS["Default"]}</span>
            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">${prompt.category}</span>
          </div>
          <h4 class="text-sm font-bold text-slate-100 group-hover:text-indigo-400 transition-colors mb-1.5 font-display leading-tight truncate-2-lines">${sanitizeHTML(prompt.title)}</h4>
          <p class="text-[11px] text-slate-400 leading-relaxed mb-3.5 line-clamp-2 italic font-sans">${sanitizeHTML(snippet)}</p>
        </div>
        
        <div class="flex items-center justify-between pt-3 border-t border-slate-850 mt-auto">
          <div class="flex flex-wrap gap-1 items-center min-w-0">
            ${keywordsHTML}
          </div>
          <div class="flex items-center gap-2 shrink-0 ml-2">
            <!-- Fast direct copy button -->
            <button onclick="copyRawPromptDirect(event, '${prompt.id}')" class="copy-now-btn p-1 rounded border border-slate-800 bg-slate-950 text-slate-400 hover:text-indigo-400 hover:bg-slate-900 transition-all cursor-pointer" title="Copy Raw Prompt">
              <i data-lucide="copy" class="w-3 h-3"></i>
            </button>
            <div class="flex items-center gap-1 text-slate-400 font-bold text-[11px] bg-slate-950 px-2 py-0.5 rounded-md border border-slate-850">
              <span>${prompt.usageCount || 0}</span>
            </div>
          </div>
        </div>
      `;
      
      promptsGrid.appendChild(card);
    });
  }
  
  lucide.createIcons();
}

function deleteFolder(event, folderId) {
  event.stopPropagation();
  const folder = state.folders[folderId];
  if (!folder) return;
  
  if (confirm(`Are you sure you want to delete the folder "${folder.name}"? The prompts inside this folder will not be deleted, they will simply be uncategorized/unfolderized.`)) {
    // Ungroup folder prompts
    Object.keys(state.prompts).forEach(pid => {
      if (state.prompts[pid].folderId === folderId) {
        state.prompts[pid].folderId = '';
      }
    });
    
    // Remote folder object
    delete state.folders[folderId];
    
    if (filters.folderId === folderId) {
      filters.folderId = null;
    }
    
    saveDB();
    renderSidebar();
    renderMain();
    showToast(`Folder "${folder.name}" deleted.`);
  }
}

// BULK ACTIONS MANAGER
function toggleSelectPrompt(promptId) {
  if (selectedPrompts.has(promptId)) {
    selectedPrompts.delete(promptId);
    document.getElementById(`prompt-card-${promptId}`)?.classList.remove('border-indigo-500', 'bg-slate-800');
  } else {
    selectedPrompts.add(promptId);
    document.getElementById(`prompt-card-${promptId}`)?.classList.add('border-indigo-500', 'bg-slate-800');
  }
  updateBulkToolbar();
}

function updateBulkToolbar() {
  const toolbar = document.getElementById('bulk-actions-toolbar');
  const countSpan = document.getElementById('bulk-selected-count');
  const bulkMoveSelector = document.getElementById('bulk-dest-selector');
  
  if (selectedPrompts.size > 0) {
    countSpan.innerText = `${selectedPrompts.size} items selected`;
    toolbar.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
    
    // Re-render choices in destinations inside bulk move selector dropdown
    bulkMoveSelector.innerHTML = '<option value="" disabled selected>Move selected to...</option>';
    
    // Add categories
    const optGroupCat = document.createElement('optgroup');
    optGroupCat.label = "Categories";
    state.categories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = `cat:${cat}`;
      opt.innerText = `Cat: ${cat}`;
      optGroupCat.appendChild(opt);
    });
    bulkMoveSelector.appendChild(optGroupCat);
    
    // Add folders
    const optGroupFold = document.createElement('optgroup');
    optGroupFold.label = "Folders";
    Object.values(state.folders).forEach(f => {
      const opt = document.createElement('option');
      opt.value = `folder:${f.id}`;
      opt.innerText = `Folder: ${f.name} (${f.category})`;
      optGroupFold.appendChild(opt);
    });
    bulkMoveSelector.appendChild(optGroupFold);
  } else {
    toolbar.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
  }
}

function bulkClearSelections() {
  selectedPrompts.clear();
  updateBulkToolbar();
  renderMain();
}

function executeBulkMove() {
  const selector = document.getElementById('bulk-dest-selector');
  const target = selector.value;
  if (!target) return;
  
  const [type, value] = target.split(':');
  
  selectedPrompts.forEach(pid => {
    const prompt = state.prompts[pid];
    if (prompt) {
      if (type === 'cat') {
        prompt.category = value;
        prompt.folderId = ''; // reset folder to avoid folder-category mismatch
      } else if (type === 'folder') {
        const folderObj = state.folders[value];
        if (folderObj) {
          prompt.folderId = value;
          prompt.category = folderObj.category; // match folder's category
        }
      }
    }
  });
  
  saveDB();
  selectedPrompts.clear();
  updateBulkToolbar();
  renderSidebar();
  renderMain();
  showToast(`Moved prompts successfully!`);
}

function executeBulkDelete() {
  if (confirm(`Are you sure you want to delete all ${selectedPrompts.size} selected prompts? This action is irreversible.`)) {
    selectedPrompts.forEach(pid => {
      delete state.prompts[pid];
    });
    
    saveDB();
    selectedPrompts.clear();
    updateBulkToolbar();
    renderSidebar();
    renderMain();
    showToast(`Deleted selected prompts.`, "warning");
  }
}

// FAST ACTION UTILITY
function togglePromptFavorite(id) {
  const prompt = state.prompts[id];
  if (prompt) {
    prompt.favorite = !prompt.favorite;
    saveDB();
    renderSidebar();
    renderMain();
    showToast(prompt.favorite ? "Added to Favorites!" : "Removed from Favorites.");
  }
}

function copyRawPromptDirect(event, id) {
  event.stopPropagation();
  const prompt = state.prompts[id];
  if (prompt) {
    navigator.clipboard.writeText(prompt.text).then(() => {
      prompt.usageCount = (prompt.usageCount || 0) + 1;
      saveDB();
      renderSidebar();
      renderMain();
      showToast("Copied raw prompt text to clipboard!");
    }).catch(err => {
      showToast("Failed to write to clipboard.", "error");
    });
  }
}

// FOLDER ADDITION MODAL
function openAddFolderModal() {
  const modal = document.getElementById('folder-modal');
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  
  // Build category list dropdown selectors matching index
  const select = document.getElementById('folderCategorySelect');
  select.innerHTML = '';
  state.categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.innerText = cat;
    if (filters.category === cat) {
      opt.selected = true;
    }
    select.appendChild(opt);
  });
}

function closeFolderModal() {
  const modal = document.getElementById('folder-modal');
  modal.classList.add('hidden');
  document.body.style.overflow = '';
  document.getElementById('folder_name_input').value = '';
}

function handleFolderFormSubmit(e) {
  e.preventDefault();
  const nameInput = document.getElementById('folder_name_input');
  const catInput = document.getElementById('folderCategorySelect');
  
  const folderName = nameInput.value.trim();
  const categorySelected = catInput.value;
  
  if (folderName === '') return;
  
  // Check if folder name exists under this category to prevent duplicate folders
  const exists = Object.values(state.folders).some(f => f.name.toLowerCase() === folderName.toLowerCase() && f.category === categorySelected);
  if (exists) {
    showToast("Folder already exists under this category!", "error");
    return;
  }
  
  const id = generateUID();
  state.folders[id] = {
    id: id,
    name: folderName,
    category: categorySelected,
    creationDate: new Date().toISOString()
  };
  
  saveDB();
  closeFolderModal();
  renderSidebar();
  renderMain();
  showToast(`Folder "${folderName}" created successfully.`);
}

// IMAGE CANVAS COMPRESSION UTILITIES
let activeBase64String = '';

function setupCanvasImageDragDrop() {
  const dropZone = document.getElementById('image-upload-wrapper');
  const fileInput = document.getElementById('prompt_image_file');
  const previewContainer = document.getElementById('image-preview-thumbnail-area');
  
  // Drag Enter & Over Event
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add('dragover');
    }, false);
  });
  
  // Drag Leave Event
  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove('dragover');
    }, false);
  });
  
  // Drop File Event
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      processPromptImageFile(files[0]);
    }
  });
  
  // Manual Selector Event
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      processPromptImageFile(e.target.files[0]);
    }
  });
}

function processPromptImageFile(file) {
  if (!file.type.startsWith('image/')) {
    showToast("Invalid file type. Only image files accepted.", "error");
    return;
  }
  
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = function(event) {
    const img = new Image();
    img.src = event.target.result;
    img.onload = function() {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      const maxSize = 800; // Match 800px spec ceiling requirement
      
      if (width > height) {
        if (width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        }
      } else {
        if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      
      // Compress with jpeg output at comfortable metadata thresholds
      activeBase64String = canvas.toDataURL('image/jpeg', 0.82);
      
      // Update Thumbnail Display
      const previewArea = document.getElementById('image-preview-thumbnail-area');
      previewArea.innerHTML = `
        <div class="relative w-28 h-20 rounded-lg overflow-hidden border border-slate-700">
          <img src="${activeBase64String}" class="w-full h-full object-cover" alt="Compresses Thumbnail Preview" referrerPolicy="no-referrer">
          <button type="button" onclick="clearImagePreview()" class="absolute top-1 right-1 p-0.5 rounded-md bg-slate-900/90 text-rose-400 hover:text-rose-200 cursor-pointer">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
          </button>
        </div>
        <span class="text-xs text-indigo-400 font-bold">Image compressed: ${(activeBase64String.length / 1024).toFixed(1)} KB</span>
      `;
      lucide.createIcons();
    };
  };
}

function clearImagePreview() {
  activeBase64String = '';
  const fileInput = document.getElementById('prompt_image_file');
  fileInput.value = '';
  const previewArea = document.getElementById('image-preview-thumbnail-area');
  previewArea.innerHTML = `
    <div class="p-2 bg-slate-900 border border-slate-700/80 rounded-xl mb-1 text-slate-500">
      <i data-lucide="image-off" class="w-5 h-5"></i>
    </div>
    <span class="text-xs text-slate-500 font-medium select-none">No custom reference image uploaded.</span>
  `;
  lucide.createIcons();
}

// ADD & EDIT PROMPT DIALOG
function openPromptModal(promptId = null) {
  const modal = document.getElementById('prompt-modal');
  const titleHeader = document.getElementById('prompt-modal-title');
  const submitButton = document.getElementById('prompt-submit-text');
  
  // Setup selectors
  rebuildPromptModalDestinationsSelectors();
  
  if (promptId) {
    activeEditPromptId = promptId;
    titleHeader.innerText = "Edit Storefront Prompt";
    submitButton.innerText = "Save Prompt Changes";
    
    // Fill values
    const prompt = state.prompts[promptId];
    if (prompt) {
      document.getElementById('prompt_title_input').value = prompt.title || '';
      document.getElementById('prompt_text_area').value = prompt.text || '';
      document.getElementById('prompt_keywords_input').value = (prompt.keywords || []).join(', ');
      
      // Handle selectors
      const destSelector = document.getElementById('prompt_destination_select');
      if (prompt.folderId) {
        destSelector.value = `folder:${prompt.folderId}`;
      } else {
        destSelector.value = `cat:${prompt.category}`;
      }
      
      // Set image base64 if available
      activeBase64String = prompt.imageBase64 || '';
      if (activeBase64String) {
        const previewArea = document.getElementById('image-preview-thumbnail-area');
        previewArea.innerHTML = `
          <div class="relative w-28 h-20 rounded-lg overflow-hidden border border-slate-700">
            <img src="${activeBase64String}" class="w-full h-full object-cover" alt="Uploaded Compressed Reference" referrerPolicy="no-referrer">
            <button type="button" onclick="clearImagePreview()" class="absolute top-1 right-1 p-0.5 rounded-md bg-slate-900/90 text-rose-400 hover:text-rose-200 cursor-pointer">
              <i data-lucide="x" class="w-3.5 h-3.5"></i>
            </button>
          </div>
          <span class="text-xs text-indigo-400 font-bold">Image loaded: ${(activeBase64String.length / 1024).toFixed(1)} KB</span>
        `;
      } else {
        clearImagePreview();
      }
    }
  } else {
    activeEditPromptId = null;
    titleHeader.innerText = "Create New Prompt Asset";
    submitButton.innerText = "Add Custom Prompt";
    
    // Clear everything
    document.getElementById('prompt_title_input').value = '';
    document.getElementById('prompt_text_area').value = '';
    document.getElementById('prompt_keywords_input').value = '';
    
    // Set default destination selection if viewing standard folder or category
    const destSelector = document.getElementById('prompt_destination_select');
    if (filters.folderId) {
      destSelector.value = `folder:${filters.folderId}`;
    } else if (filters.category) {
      destSelector.value = `cat:${filters.category}`;
    } else if (state.categories.length > 0) {
      destSelector.value = `cat:${state.categories[0]}`;
    }
    
    clearImagePreview();
  }
  
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  lucide.createIcons();
}

function closePromptModal() {
  const modal = document.getElementById('prompt-modal');
  modal.classList.add('hidden');
  document.body.style.overflow = '';
  activeEditPromptId = null;
}

function rebuildPromptModalDestinationsSelectors() {
  const select = document.getElementById('prompt_destination_select');
  select.innerHTML = '';
  
  // Dynamic Option Setup
  const optGroupCats = document.createElement('optgroup');
  optGroupCats.label = "Categories (Creates Unfolderized Prompt)";
  state.categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = `cat:${cat}`;
    opt.innerText = `Category: ${cat}`;
    optGroupCats.appendChild(opt);
  });
  select.appendChild(optGroupCats);
  
  const optGroupFolds = document.createElement('optgroup');
  optGroupFolds.label = "Folders (Places inside designated Folder & Category)";
  Object.values(state.folders).forEach(f => {
    const opt = document.createElement('option');
    opt.value = `folder:${f.id}`;
    opt.innerText = `Folder: ${f.name} (${f.category})`;
    optGroupFolds.appendChild(opt);
  });
  select.appendChild(optGroupFolds);
}

function handlePromptFormSubmit(e) {
  e.preventDefault();
  
  const title = document.getElementById('prompt_title_input').value.trim();
  const text = document.getElementById('prompt_text_area').value.trim();
  const kwInput = document.getElementById('prompt_keywords_input').value;
  const destination = document.getElementById('prompt_destination_select').value;
  
  if (title === '' || text === '') {
    showToast("Please fully write the title and prompt content blocks.", "error");
    return;
  }
  
  // Parse dynamic Destination selectors
  const [type, destValue] = destination.split(':');
  let finalCategory = "General";
  let finalFolderId = "";
  
  if (type === 'cat') {
    finalCategory = destValue;
    finalFolderId = '';
  } else if (type === 'folder') {
    const folderObj = state.folders[destValue];
    if (folderObj) {
      finalCategory = folderObj.category;
      finalFolderId = destValue;
    }
  }
  
  // Clean Keywords
  const keywords = kwInput
    .split(',')
    .map(k => k.trim())
    .filter(k => k !== '')
    .slice(0, 5); // Ceiling limit of 5 keys
    
  if (activeEditPromptId) {
    // Edit existing
    const existing = state.prompts[activeEditPromptId];
    if (existing) {
      existing.title = title;
      existing.text = text;
      existing.keywords = keywords;
      existing.category = finalCategory;
      existing.folderId = finalFolderId;
      existing.imageBase64 = activeBase64String;
      // Do not reset usageCount or historical creation details
    }
    showToast(`Prompt "${title}" updated successfully.`);
  } else {
    // Make new
    const id = generateUID();
    state.prompts[id] = {
      id: id,
      title: title,
      text: text,
      keywords: keywords,
      category: finalCategory,
      folderId: finalFolderId,
      favorite: false,
      usageCount: 0,
      imageBase64: activeBase64String,
      creationDate: new Date().toISOString()
    };
    showToast(`Prompt "${title}" added to library.`);
  }
  
  saveDB();
  closePromptModal();
  renderSidebar();
  renderMain();
}

// DETAIL TEMPLATE COMPILE DRAWER DIALOG
let detailActivePromptId = null;
let detailInputValuesState = {};

function openDetailModal(promptId) {
  const prompt = state.prompts[promptId];
  if (!prompt) return;
  
  detailActivePromptId = promptId;
  detailInputValuesState = {}; // reset
  
  const modal = document.getElementById('detail-modal');
  
  // Setup detailed parameters
  document.getElementById('detail-prompt-title').innerText = prompt.title;
  document.getElementById('detail-prompt-category').innerText = prompt.category;
  document.getElementById('detail-category-badge').className = `text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white bg-gradient-to-r ${CATEGORY_GRADIENTS[prompt.category] || CATEGORY_GRADIENTS["Default"]}`;
  document.getElementById('detail-prompt-use-count').innerText = `${prompt.usageCount || 0}`;
  
  // Extract square bracket dynamic tokens
  const variables = extractPromptVariables(prompt.text);
  const inputsContainer = document.getElementById('template-inputs-collector');
  
  if (variables.length === 0) {
    inputsContainer.innerHTML = `
      <div class="p-4 bg-slate-900 border border-slate-800 rounded-xl text-center">
        <p class="text-xs text-slate-500 font-medium">No dynamic variables detected inside this prompt asset. To make an interactive template, enclose words inside square brackets like <span class="text-indigo-400 font-mono font-bold font-xs">[subject]</span> inside the text area.</p>
      </div>
    `;
  } else {
    inputsContainer.innerHTML = '';
    variables.forEach(vName => {
      detailInputValuesState[vName] = ''; // Init entry
      
      const div = document.createElement('div');
      div.className = "flex flex-col gap-1 w-full animate-fade-in";
      
      const label = document.createElement('label');
      label.className = "text-xs font-bold text-slate-400 capitalize flex items-center gap-1.5";
      label.innerHTML = `<i data-lucide="hash" class="w-3.5 h-3.5 text-indigo-400"></i> ${vName}`;
      
      const input = document.createElement('input');
      input.className = "w-full text-sm bg-slate-950/75 text-white px-3 py-2.5 rounded-xl border border-slate-800 focus:border-indigo-500 hover:border-slate-700 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-sans";
      input.type = "text";
      input.placeholder = `Enter replacement for [${vName}]...`;
      input.id = `interactive-var-input-${vName}`;
      
      // Wire real-time variable input typing update event
      input.addEventListener('input', (e) => {
        detailInputValuesState[vName] = e.target.value;
        updateDetailCompiledPreview();
      });
      
      div.appendChild(label);
      div.appendChild(input);
      inputsContainer.appendChild(div);
    });
    lucide.createIcons();
  }
  
  // Core Preview Rendering
  updateDetailCompiledPreview();
  
  // Open modal
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeDetailModal() {
  const modal = document.getElementById('detail-modal');
  modal.classList.add('hidden');
  document.body.style.overflow = '';
  detailActivePromptId = null;
  detailInputValuesState = {};
}

function updateDetailCompiledPreview() {
  if (!detailActivePromptId) return;
  const prompt = state.prompts[detailActivePromptId];
  if (!prompt) return;
  
  const previewDiv = document.getElementById('template-live-compiled-preview');
  const compiledHTML = compileHTMLPreview(prompt.text, detailInputValuesState);
  previewDiv.innerHTML = compiledHTML;
}

function handleEditInsideDetailModal() {
  if (!detailActivePromptId) return;
  const idToEdit = detailActivePromptId;
  closeDetailModal();
  openPromptModal(idToEdit);
}

function handleDeleteInsideDetailModal() {
  if (!detailActivePromptId) return;
  const idToDelete = detailActivePromptId;
  const prompt = state.prompts[idToDelete];
  if (!prompt) return;
  
  if (confirm(`Are you sure you want to delete the prompt "${prompt.title}"? This action cannot be undone.`)) {
    delete state.prompts[idToDelete];
    saveDB();
    closeDetailModal();
    selectedPrompts.clear();
    updateBulkToolbar();
    renderSidebar();
    renderMain();
    showToast(`Deleted prompt "${prompt.title}".`, "warning");
  }
}

function handleCopyCompiledOutput() {
  if (!detailActivePromptId) return;
  const prompt = state.prompts[detailActivePromptId];
  if (!prompt) return;
  
  const finalPlainString = compilePlainCopy(prompt.text, detailInputValuesState);
  
  navigator.clipboard.writeText(finalPlainString).then(() => {
    // Increment usageCount locally
    prompt.usageCount = (prompt.usageCount || 0) + 1;
    saveDB();
    
    // Refresh counter inside modal
    document.getElementById('detail-prompt-use-count').innerText = `${prompt.usageCount}`;
    
    // Updates backend metrics lists
    renderSidebar();
    renderMain();
    showToast("Smart Compiled prompt copied successfully!");
  }).catch(err => {
    showToast("Error writing copy payload to clipboard.", "error");
  });
}

// CONTROL PANELS WIRING
function setupGeneralInterfaceListeners() {
  // Sidebar Toggling Hide/Show Setup
  const toggleBtn = document.getElementById('sidebar-toggle-trigger');
  const sidebar = document.getElementById('sidebar');
  
  toggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('sidebar-collapsed');
  });
  
  // Global Shortcut Binding (Ctrl + F)
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
      e.preventDefault();
      const searchBox = document.getElementById('overall-search-raw-input');
      searchBox.focus();
      searchBox.select();
      showToast("Search system activated. Enter keywords...", "success");
    }
  });
  
  // Header Real-time Search Integration
  const searchBar = document.getElementById('overall-search-raw-input');
  searchBar.addEventListener('input', (e) => {
    filters.searchQuery = e.target.value;
    
    // Switch to library view if searching
    if (activeView !== 'library') {
      activeView = 'library';
    }
    renderSidebar();
    renderMain();
  });
  
  // Dynamic sorting dropdown selection change listener
  const sorter = document.getElementById('overall-sorting-select');
  sorter.addEventListener('change', (e) => {
    filters.sortBy = e.target.value;
    renderMain();
  });
}

// APP INITIALIZATION
function bootstrapApplication() {
  // Load local state from container
  loadDB();
  
  // Default collapse state on mobile viewports
  if (window.innerWidth < 768) {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.add('sidebar-collapsed');
  }
  
  // Setup interface listening events
  setupGeneralInterfaceListeners();
  
  // Setup file-drag and compress features
  setupCanvasImageDragDrop();
  
  // Setup export database link
  document.getElementById('btn-export-db').addEventListener('click', exportDatabase);
  
  // Setup dynamic Restore
  setupImportListener();
  
  // First Render
  renderSidebar();
  renderMain();
  
  console.log("Library Pro - Smart Edition fully initialized cleanly.");
}

// Run immediately upon standard content loads
window.addEventListener('DOMContentLoaded', bootstrapApplication);

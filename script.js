// Which extensions go into which folder. 
const CATEGORIES = {
  Images:    { color: "#2e9e6b", ext: ["jpg","jpeg","png","gif","webp","svg","bmp","ico"] },
  Documents: { color: "#1d5fd1", ext: ["pdf","doc","docx","txt","rtf","odt","ppt","pptx","xls","xlsx","csv"] },
  Videos:    { color: "#c0502d", ext: ["mp4","mkv","mov","avi","webm"] },
  Audio:     { color: "#8a4fc7", ext: ["mp3","wav","ogg","flac","m4a"] },
  Archives:  { color: "#a8801a", ext: ["zip","rar","7z","tar","gz"] },
  Code:      { color: "#2b7a8c", ext: ["html","css","js","json","py","java","c","cpp","php","sql","md"] },
  Other:     { color: "#6b7785", ext: [] }
};

let files = [];  // every file the user has addeddd

const $ = id => document.getElementById(id);
const drop = $("drop"), foldersEl = $("folders");

// Find the folder for a file name here
function categoryOf(name) {
  const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  for (const [cat, info] of Object.entries(CATEGORIES)) {
    if (info.ext.includes(ext)) return cat;
  }
  return "Other";
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 ** 3) return (bytes / 1024 ** 2).toFixed(1) + " MB";
  return (bytes / 1024 ** 3).toFixed(2) + " GB";
}

function addFiles(list) {
  for (const f of list) {
    // Skip duplicates (same name, size and modified time).
    const dupe = files.some(x => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified);
    if (!dupe) files.push({ name: f.name, size: f.size, lastModified: f.lastModified, category: categoryOf(f.name) });
  }
  render();
}

function render() {
  const query = $("search").value.trim().toLowerCase();
  const sortBy = $("sort").value;

  const sorters = {
    name: (a, b) => a.name.localeCompare(b.name),
    size: (a, b) => b.size - a.size,
    date: (a, b) => b.lastModified - a.lastModified
  };

  const visible = files.filter(f => f.name.toLowerCase().includes(query)).sort(sorters[sortBy]);

  // Remember which folders the user closed.
  const closed = new Set([...foldersEl.querySelectorAll("details:not([open])")].map(d => d.dataset.cat));

  foldersEl.textContent = "";

  if (visible.length === 0) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = files.length ? "No files match your search." : "No files yet. Add some to see them sorted.";
    foldersEl.append(p);
  }

  for (const [cat, info] of Object.entries(CATEGORIES)) {
    const group = visible.filter(f => f.category === cat);
    if (!group.length) continue;

    const details = document.createElement("details");
    details.className = "folder";
    details.dataset.cat = cat;
    details.open = !closed.has(cat);
    details.style.setProperty("--tab", info.color);

    const total = group.reduce((sum, f) => sum + f.size, 0);
    const summary = document.createElement("summary");
    summary.innerHTML = `<span>${cat}</span><span class="count"></span>`;
    summary.querySelector(".count").textContent =
      `${group.length} file${group.length > 1 ? "s" : ""} · ${formatSize(total)}`;
    details.append(summary);

    const ul = document.createElement("ul");
    ul.className = "files";
    for (const f of group) {
      const li = document.createElement("li");
      li.innerHTML = `<span class="name"></span><span class="meta"></span><button class="x" type="button"></button>`;
      li.querySelector(".name").textContent = f.name;
      li.querySelector(".meta").textContent = formatSize(f.size) + "  ·  " + new Date(f.lastModified).toLocaleDateString();
      const x = li.querySelector(".x");
      x.textContent = "×";
      x.setAttribute("aria-label", "Remove " + f.name);
      x.addEventListener("click", () => { files = files.filter(item => item !== f); render(); });
      ul.append(li);
    }
    details.append(ul);
    foldersEl.append(details);
  }

  const totalSize = files.reduce((sum, f) => sum + f.size, 0);
  $("stats").textContent = files.length ? `${files.length} files · ${formatSize(totalSize)}` : "";
}

// Buttons
$("pickFiles").addEventListener("click", () => $("fileInput").click());
$("pickFolder").addEventListener("click", () => $("folderInput").click());
$("fileInput").addEventListener("change", e => { addFiles(e.target.files); e.target.value = ""; });
$("folderInput").addEventListener("change", e => { addFiles(e.target.files); e.target.value = ""; });
$("clear").addEventListener("click", () => { files = []; render(); });
$("search").addEventListener("input", render);
$("sort").addEventListener("change", render);

// Drag and drop
["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => addFiles(e.dataTransfer.files));

render();

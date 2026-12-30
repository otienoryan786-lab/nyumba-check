const $ = (id) => document.getElementById(id);
const fields = ["house", "date", "tenant", "landlord"];
const conditions = ["Good", "Worn", "Damaged"];
const rank = { Good: 0, Worn: 1, Damaged: 2 };
const storageKey = "nyumba-check";
const demoImage = "";

let view = "in";
let demoMode = false;
let toastTimer;
let saveTimer;

const emptyRecord = () => ({ house: "", date: "", tenant: "", landlord: "", items: [] });

function showToast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").classList.add("show");
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2800);
}

function setSaveStatus(text, error = false) {
  const status = $("save-status");
  status.lastElementChild.textContent = text;
  status.querySelector(".status-dot").style.background = error ? "var(--damaged)" : "var(--good)";
}

function loadRecord() {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey));
    if (!parsed || typeof parsed !== "object") return emptyRecord();
    return {
      house: typeof parsed.house === "string" ? parsed.house : "",
      date: typeof parsed.date === "string" ? parsed.date : "",
      tenant: typeof parsed.tenant === "string" ? parsed.tenant : "",
      landlord: typeof parsed.landlord === "string" ? parsed.landlord : "",
      items: Array.isArray(parsed.items) ? parsed.items.filter(isValidEntry) : []
    };
  } catch {
    return emptyRecord();
  }
}

function isValidEntry(entry) {
  return entry && typeof entry.item === "string" && conditions.includes(entry.condition);
}

let record = loadRecord();

function save() {
  clearTimeout(saveTimer);
  if (demoMode) {
    setSaveStatus("Demo only");
    return;
  }
  setSaveStatus("Saving…");
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(record));
      setSaveStatus("Stored locally");
    } catch {
      setSaveStatus("Storage full", true);
      showToast("Could not save. Export a backup or use fewer photos.");
    }
  }, 120);
}

function add(parent, tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  parent.appendChild(element);
  return element;
}

function makeConditionPill(parent, condition) {
  const pill = add(parent, "span", condition, `condition-pill ${condition.toLowerCase()}`);
  return pill;
}

function openPhoto(src, alt) {
  $("dialog-image").src = src;
  $("dialog-image").alt = alt;
  $("photo-dialog").showModal();
}

function addPhoto(parent, src, alt) {
  if (!src) return null;
  const image = add(parent, "img", "", "item-photo");
  image.src = src;
  image.alt = alt;
  image.loading = "lazy";
  image.tabIndex = 0;
  image.setAttribute("role", "button");
  image.setAttribute("aria-label", `Open photo: ${alt}`);
  image.onclick = () => openPhoto(src, alt);
  image.onkeydown = (event) => {
    if (event.key === "Enter" || event.key === " ") openPhoto(src, alt);
  };
  return image;
}

async function imageToDataUrl(file) {
  if (!file) return "";
  if (file.size > 10 * 1024 * 1024) throw new Error("Photo exceeds 10 MB.");

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = await new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = reject;
        element.src = url;
      });
      bitmap = image;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (bitmap.close) bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.72);
}

function isWorse(entry) {
  return Boolean(entry.out) && rank[entry.out] > rank[entry.condition];
}

function updateProgress() {
  const itemCount = record.items.length;
  const checked = record.items.filter((entry) => entry.out).length;
  const fieldsComplete = fields.filter((id) => record[id].trim()).length;
  const progress = itemCount
    ? Math.round(((fieldsComplete / fields.length) * 35) + ((checked / itemCount) * 65))
    : Math.round((fieldsComplete / fields.length) * 35);
  const displayProgress = view === "out" && itemCount ? Math.round((checked / itemCount) * 100) : progress;

  $("sidebar-progress").textContent = `${displayProgress}%`;
  $("sidebar-progress-bar").style.width = `${displayProgress}%`;
  $("hero-progress").textContent = `${checked} / ${itemCount}`;
  $("hero-progress-bar").style.width = `${itemCount ? (checked / itemCount) * 100 : 0}%`;
  $("progress-caption").textContent = !itemCount
    ? "Add your first item to begin."
    : view === "out"
      ? `${checked} of ${itemCount} items checked at move-out.`
      : `${itemCount} item${itemCount === 1 ? "" : "s"} ready to compare.`;
  $("hero-property").textContent = record.house.trim() || "Add your first property";
}

function makeMoveOutControls(li, entry) {
  const controls = add(li, "div", "", "moveout-controls");
  const conditionLabel = add(controls, "label", "Condition at move-out");
  const select = add(conditionLabel, "select");
  ["Not checked", ...conditions].forEach((condition) => add(select, "option", condition));
  select.value = entry.out || "Not checked";
  select.setAttribute("aria-label", `${entry.item} condition at move-out`);
  select.onchange = () => {
    entry.out = select.value === "Not checked" ? "" : select.value;
    if (!isWorse(entry)) entry.cost = 0;
    save();
    render();
  };

  const photoLabel = add(controls, "label", "Move-out photo");
  const photoInput = add(photoLabel, "input");
  photoInput.type = "file";
  photoInput.accept = "image/*";
  photoInput.setAttribute("aria-label", `Photo of ${entry.item} at move-out`);
  photoInput.onchange = async () => {
    try {
      entry.outPhoto = await imageToDataUrl(photoInput.files[0]);
      save();
      render();
      showToast("Move-out photo added.");
    } catch (error) {
      showToast(error.message || "That photo could not be read.");
    }
  };

  addPhoto(controls, entry.outPhoto, `${entry.item} at move-out`);
  if (isWorse(entry)) {
    const deductionLabel = add(controls, "label", "Agreed deduction (KSh)", "deduction-field");
    const cost = add(deductionLabel, "input");
    cost.type = "number";
    cost.min = 0;
    cost.step = 100;
    cost.value = entry.cost || "";
    cost.placeholder = "0";
    cost.setAttribute("aria-label", `Agreed deduction for ${entry.item}`);
    cost.onchange = () => {
      entry.cost = Math.max(0, Number(cost.value) || 0);
      save();
      render();
    };
  }

  if (entry.out) {
    const status = add(controls, "p", "", "evidence-status");
    status.textContent = isWorse(entry)
      ? "Condition worsened — add an agreed deduction only after both parties review it."
      : "Condition has not worsened from move-in.";
  }
}

function renderItem(entry, index) {
  const li = add($("list"), "li", "", `item-card ${view === "out" && entry.out ? entry.out.toLowerCase() : entry.condition.toLowerCase()}`);
  const main = add(li, "div", "", "item-card-main");
  const photo = addPhoto(main, entry.photo, `${entry.item} at move-in`);
  if (!photo) {
    const placeholder = add(main, "div", "No photo", "item-photo item-photo-placeholder");
    placeholder.setAttribute("aria-label", "No move-in photo");
  }

  const info = add(main, "div", "", "item-info");
  add(info, "h4", entry.item);
  add(info, "p", `${entry.room} · Move-in`);
  makeConditionPill(info, entry.condition);

  if (view === "in") {
    const remove = add(main, "button", "×", "item-remove");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${entry.item}`);
    remove.onclick = () => {
      record.items.splice(index, 1);
      save();
      render();
      showToast(`${entry.item} removed.`);
    };
  } else {
    const outPill = add(main, "span", entry.out ? `Move-out: ${entry.out}` : "Not checked", `condition-pill ${entry.out ? entry.out.toLowerCase() : ""}`);
    outPill.style.textAlign = "center";
  }

  if (view === "out") makeMoveOutControls(li, entry);
}

function render() {
  $("item-form").hidden = view === "out";
  document.querySelectorAll(".workflow-tabs button").forEach((button) => {
    const active = button.dataset.view === view;
    button.setAttribute("aria-selected", String(active));
  });

  $("list").textContent = "";
  record.items.forEach(renderItem);
  $("empty-state").hidden = record.items.length > 0;
  $("item-count").textContent = `${record.items.length} item${record.items.length === 1 ? "" : "s"}`;

  const checked = record.items.filter((entry) => entry.out).length;
  const worse = record.items.filter(isWorse).length;
  const total = record.items.reduce((sum, entry) => sum + (Number(entry.cost) || 0), 0);
  $("summary").textContent = !record.items.length
    ? "No items recorded yet."
    : view === "in"
      ? `${record.items.length} item${record.items.length === 1 ? "" : "s"} recorded for comparison.`
      : `${checked} of ${record.items.length} checked · ${worse} worsened · Deductions: KSh ${total.toLocaleString()}`;

  updateProgress();
}

function syncFields() {
  fields.forEach((id) => {
    $(id).value = record[id];
  });
}

function resetPhotoField() {
  $("photo").value = "";
  $("photo-label").textContent = "Add photo evidence";
  $("remove-photo").hidden = true;
}

function loadDemo() {
  demoMode = true;
  record = {
    house: "Demo House 4",
    date: "2026-01-05",
    tenant: "Amina Otieno",
    landlord: "James Mwangi",
    items: [
      { room: "Kitchen", item: "Kitchen sink", condition: "Good", out: "Damaged", outPhoto: demoImage, cost: 2500, photo: demoImage },
      { room: "Bedroom", item: "Wall paint", condition: "Worn", out: "Worn", cost: 0, photo: demoImage },
      { room: "Bathroom", item: "Shower", condition: "Good", out: "Good", cost: 0, photo: demoImage }
    ]
  };
  syncFields();
  view = "out";
  resetPhotoField();
  render();
  setSaveStatus("Demo only");
  showToast("Demo loaded. Refresh to return to your saved record.");
  $("workspace").scrollIntoView({ behavior: "smooth" });
}

function exportRecord() {
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `nyumba-check-${record.house.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "record"}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 100);
  showToast("Backup exported.");
}

$("item-form").onsubmit = async (event) => {
  event.preventDefault();
  const item = $("item").value.trim();
  if (!item) {
    $("item").focus();
    return;
  }

  const submit = event.submitter;
  submit.disabled = true;
  submit.textContent = "Adding…";
  try {
    const photo = await imageToDataUrl($("photo").files[0]);
    record.items.push({
      room: $("room").value,
      item,
      condition: $("condition").value,
      photo
    });
    save();
    render();
    event.target.reset();
    resetPhotoField();
    $("item").focus();
    showToast(`${item} added to the record.`);
  } catch (error) {
    showToast(error.message || "That photo could not be read.");
  } finally {
    submit.disabled = false;
    submit.innerHTML = 'Add to record <span aria-hidden="true">＋</span>';
  }
};

$("photo").onchange = () => {
  const file = $("photo").files[0];
  if (!file) {
    resetPhotoField();
    return;
  }
  $("photo-label").textContent = file.name;
  $("remove-photo").hidden = false;
};

$("remove-photo").onclick = resetPhotoField;

fields.forEach((id) => {
  $(id).oninput = () => {
    record[id] = $(id).value;
    save();
    updateProgress();
  };
});

document.querySelectorAll(".workflow-tabs button").forEach((button) => {
  button.onclick = () => {
    view = button.dataset.view;
    render();
  };
});

$("demo").onclick = loadDemo;
$("empty-demo").onclick = loadDemo;
$("print").onclick = () => window.print();
$("export").onclick = exportRecord;

$("clear").onclick = () => {
  if (!window.confirm("Start a new record? This removes the saved record and cannot be undone.")) return;
  if (!demoMode) localStorage.removeItem(storageKey);
  record = emptyRecord();
  demoMode = false;
  syncFields();
  view = "in";
  resetPhotoField();
  render();
  setSaveStatus("Stored locally");
  showToast("A fresh record is ready.");
  $("workspace").scrollIntoView({ behavior: "smooth" });
};

$("theme-toggle").onclick = () => {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  localStorage.setItem("nyumba-check-theme", dark ? "dark" : "light");
  $("theme-toggle").setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} theme`);
};

$("close-photo").onclick = () => $("photo-dialog").close();
$("photo-dialog").onclick = (event) => {
  if (event.target === $("photo-dialog")) $("photo-dialog").close();
};

if (localStorage.getItem("nyumba-check-theme") === "dark") {
  document.body.classList.add("dark");
  $("theme-toggle").setAttribute("aria-label", "Switch to light theme");
}

syncFields();
render();

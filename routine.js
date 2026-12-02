// ============================================================================
// Recovery Journal — routine.js
//
// The "Routine" tab. You write your standard routine in words; every time it
// changes, a NEW row is added to `routine_versions` (the old ones are never
// overwritten), so you keep a record of what the routine was and from when.
//
// Reuses `sb`, `currentUser`, `todayStr`, `formatDateLong` from app.js
// (plain <script> tags share one global scope).
// ============================================================================

const ROUTINE_TABLE = "routine_versions";

const routineTextInput = document.getElementById("routine-text-input");
const routineEffectiveDate = document.getElementById("routine-effective-date");
const routineSaveBtn = document.getElementById("routine-save-btn");
const routineStatus = document.getElementById("routine-status");
const routineHistory = document.getElementById("routine-history");

// The routine that applied on a given date: the newest version whose
// "in effect from" date is on or before that date. Returns text, or null.
// app.js calls this to pre-fill "Exercises done" on days with no entry yet.
async function getRoutineForDate(dateStr) {
  if (!currentUser) return null;
  const { data, error } = await sb
    .from(ROUTINE_TABLE)
    .select("routine_text")
    .eq("user_id", currentUser.id)
    .lte("effective_date", dateStr)
    .order("effective_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1);
  if (error || !data || data.length === 0) return null;
  return data[0].routine_text;
}

async function initRoutinePage() {
  routineEffectiveDate.value = todayStr();
  const current = await getRoutineForDate(todayStr());
  routineTextInput.value = current || "";
  await loadRoutineHistory();
}

async function loadRoutineHistory() {
  const { data, error } = await sb
    .from(ROUTINE_TABLE)
    .select("id, routine_text, effective_date, created_at")
    .eq("user_id", currentUser.id)
    .order("effective_date", { ascending: false })
    .order("created_at", { ascending: false });

  routineHistory.innerHTML = "";

  if (error) {
    routineHistory.textContent = "Couldn't load history: " + error.message;
    return;
  }
  if (!data || data.length === 0) {
    routineHistory.textContent = "No routine saved yet.";
    routineHistory.className = "routine-history muted small";
    return;
  }
  routineHistory.className = "routine-history";

  data.forEach((version) => {
    const item = document.createElement("div");
    item.className = "routine-version";

    const date = document.createElement("div");
    date.className = "routine-version-date";
    date.textContent = `From ${formatDateLong(version.effective_date)} (${version.effective_date})`;

    const text = document.createElement("div");
    text.className = "routine-version-text";
    text.textContent = version.routine_text; // textContent: safe, keeps line breaks via CSS

    item.appendChild(date);
    item.appendChild(text);
    routineHistory.appendChild(item);
  });
}

routineSaveBtn.addEventListener("click", async () => {
  const text = routineTextInput.value.trim();
  const effective = routineEffectiveDate.value || todayStr();

  if (!text) {
    routineStatus.textContent = "Write your routine first.";
    return;
  }

  routineSaveBtn.disabled = true;
  routineStatus.textContent = "Saving…";

  // Don't add a record if nothing actually changed.
  const existing = await getRoutineForDate(effective);
  if (existing !== null && existing.trim() === text) {
    routineStatus.textContent = "No change — that's already your routine.";
    routineSaveBtn.disabled = false;
    return;
  }

  const { error } = await sb
    .from(ROUTINE_TABLE)
    .insert({ user_id: currentUser.id, routine_text: text, effective_date: effective });

  routineSaveBtn.disabled = false;

  if (error) {
    routineStatus.textContent = "Couldn't save: " + error.message;
    return;
  }

  const now = new Date();
  routineStatus.textContent = `Saved ✓ at ${now.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
  await loadRoutineHistory();
});

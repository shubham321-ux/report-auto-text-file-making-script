#!/usr/bin/env node

const fs = require("fs");
const readline = require("readline");
const { exec } = require("child_process");

//function for open file

function openFile(filePath) {
  const isWin = process.platform === "win32";
  const isMac = process.platform === "darwin";

  if (isWin) {
    exec(`start "" "${filePath}"`);
  } else if (isMac) {
    exec(`open "${filePath}"`);
  } else {
    exec(`xdg-open "${filePath}"`);
  }
}

// 📅 Get current date
const now = new Date();
const yyyy = now.getFullYear();
const mm = String(now.getMonth() + 1).padStart(2, "0");
const dd = String(now.getDate()).padStart(2, "0");
const dateStr = `${yyyy}-${mm}-${dd}`;

// 📅 Get ISO week number
function getWeekNumber(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
}

// 🧠 Get week date range
function getWeekDateRange(d = new Date()) {
  const date = new Date(d);
  const day = date.getDay();
  const diffToMonday = (day === 0 ? -6 : 1) - day;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const format = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  return {
    from: format(monday),
    to: format(sunday),
  };
}

const weekNum = getWeekNumber(now);
const { from, to } = getWeekDateRange(now);

const weekFile = `weekly/${yyyy}-W${String(weekNum).padStart(
  2,
  "0"
)}_${from}_to_${to}.txt`;
const dailyFile = `reports/${dateStr}.txt`;

// 📁 Ensure folders exist
fs.mkdirSync("reports", { recursive: true });
fs.mkdirSync("weekly", { recursive: true });

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: true,
});

let inputBuffer = [];

console.log("\n📋 Paste or type your tasks (blank line between projects).");
console.log("🛑 Press Ctrl+D (or Ctrl+Z on Windows) when you're done:\n");

rl.on("line", (line) => {
  inputBuffer.push(line);
});

rl.on("close", async () => {
  // Split input into chunks separated by blank lines
  const chunks = [];
  let currentChunk = [];

  for (const line of inputBuffer) {
    if (line.trim() === "") {
      if (currentChunk.length) {
        chunks.push(currentChunk);
        currentChunk = [];
      }
    } else {
      currentChunk.push(line.trim());
    }
  }
  if (currentChunk.length) chunks.push(currentChunk);

  if (chunks.length === 0) {
    console.log("⚠️ No tasks entered. Exiting.");
    process.exit(0);
  }

  await processChunks(chunks);
});

function askQuestion(query) {
  return new Promise((resolve) => {
    const rlPrompt = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rlPrompt.question(query, (answer) => {
      rlPrompt.close();
      resolve(answer.trim());
    });
  });
}

async function processChunks(chunks) {
  let totalTasks = 0;

  for (const chunk of chunks) {
    const project = await askQuestion("🔧 Project name for these tasks: ");
    const status = await askQuestion("✅ Enter status (done/pending): ");

    const entryLines = chunk.map(
      (task) => `[${dateStr}] [${project}] Task: ${task} — Status: ${status}`
    );

    const entry = entryLines.join("\n") + "\n\n";

    fs.appendFileSync(dailyFile, entry);
    fs.appendFileSync(weekFile, entry);

    console.log(`✅ Logged ${chunk.length} task(s) for project "${project}"`);

    totalTasks += chunk.length;
  }

  console.log(`\n📝 Total logged: ${totalTasks} task(s)`);
  console.log(`📁 Daily report: ${dailyFile}`);
  console.log(`📁 Weekly reports: ${weekFile}`);

  openFile(dailyFile);
  openFile(weekFile);
}

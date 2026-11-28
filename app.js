"use strict";
document.addEventListener("pointerdown", () => {
  document.documentElement.dataset.pointerFocus = "";
}, true);
document.addEventListener("keydown", event => {
  if (!event.altKey && !event.ctrlKey && !event.metaKey)
    delete document.documentElement.dataset.pointerFocus;
}, true);

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");

function revealTerminalText(element, delay = 0) {
  if (motionPreference.matches) return;
  const steps = element.textContent.length;
  element.animate([
    { clipPath: "inset(0 100% 0 0)" },
    { clipPath: "inset(0 0% 0 0)" }
  ], { duration: Math.min(steps * 32, 560), delay, easing: "steps(" + steps + ", end)", fill: "backwards" });
}

const shiftTitle = document.querySelector(".shift-title");
function scrambleShiftTitle() {
  if (motionPreference.matches) return;
  const title = "SHIFT OVERVIEW";
  const glyphs = "#%*+/<>=";
  const start = performance.now();
  function frame() {
    const resolved = Math.floor((performance.now() - start) / 45);
    if (resolved >= title.length || motionPreference.matches) {
      shiftTitle.textContent = title;
      return;
    }
    shiftTitle.textContent = Array.from(title, (letter, i) =>
      i < resolved || letter === " " ? letter : glyphs[Math.floor(Math.random() * glyphs.length)]
    ).join("");
    setTimeout(frame, 45);
  }
  frame();
}
const titleObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    scrambleShiftTitle();
    titleObserver.disconnect();
  }
});
titleObserver.observe(shiftTitle);

function showConnection() {
  const terminal = document.querySelector(".connection");
  const address = document.querySelector("#client-ip");
  const status = document.querySelector("#access-state");
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  let run = 0;
  let ip;
  let feedbackTimer;
  const feedback = terminal.querySelector(".ip-feedback");
  function placeFeedback(x, y) {
    feedback.style.left = Math.max(4, Math.min(x + 10, document.documentElement.clientWidth - feedback.offsetWidth - 4)) + "px";
    feedback.style.top = (y + 14 + feedback.offsetHeight <= innerHeight ? y + 14 : Math.max(4, y - feedback.offsetHeight - 8)) + "px";
  }
  let followPointer = false;
  document.addEventListener("pointermove", event => {
    if (followPointer && feedback.textContent) placeFeedback(event.clientX, event.clientY);
  }, { passive: true });
  address.addEventListener("click", async event => {
    const bounds = address.getBoundingClientRect();
    const x = event.detail ? event.clientX : bounds.left;
    const y = event.detail ? event.clientY : bounds.bottom;
    const current = run;
    let message = "✓ COPIED";
    try {
      await navigator.clipboard.writeText(ip);
    } catch {
      message = "COPY UNAVAILABLE";
    }
    if (current !== run) return;
    feedback.textContent = message;
    followPointer = event.detail > 0;
    placeFeedback(x, y);
    revealTerminalText(feedback);
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { feedback.textContent = ""; }, 1250);
  });

  function stage(phase, message) {
    address.hidden = !(ip && ["address", "allowed", "guest"].includes(phase));
    terminal.dataset.phase = phase;
    status.textContent = message;
    if (message) revealTerminalText(status);
  }

  async function lookup() {
    try {
      const response = await fetch("https://api64.ipify.org?format=json", {
        credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store",
        signal: AbortSignal.timeout(5000)
      });
      if (!response.ok) return null;
      const { ip } = await response.json();
      if (typeof ip !== "string") return null;
      if (ip.includes(":") && /^[0-9a-f:.]{2,45}$/i.test(ip)) {
        new URL("http://[" + ip + "]/");
        return ip;
      }
      return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split(".").every(n => +n <= 255) ? ip : null;
    } catch {
      return null;
    }
  }

  async function connect() {
    const current = ++run;
    terminal.getAnimations().forEach(animation => animation.cancel());
    const line = terminal.querySelector(".connection-line");
    line.getAnimations().forEach(animation => animation.cancel());
    ip = null;
    feedback.textContent = "";
    if (!navigator.onLine) {
      stage("offline", "offline mode");
      return;
    }
    stage("request", "requesting client IP...");
    const [result] = await Promise.all([lookup(), wait(1100)]);
    if (current !== run) return;
    ip = result;
    if (ip) {
      address.textContent = "IP: " + ip;
      stage("address", "");
      revealTerminalText(address);
      await wait(1150);
      if (current !== run) return;
      // Keep the address in place while its approval label is revealed.
      stage("allowed", "IP ALLOWED");
    } else {
      stage("masked", "IP MASKED");
    }
    await wait(1250);
    if (current !== run) return;
    stage("checking", "SSH checking...");
    await wait(1100);
    if (current !== run) return;
    stage("pass", "SSH PASS");
    await wait(950);
    if (current !== run) return;
    if (ip) address.textContent = "guest ip: " + ip;
    stage("guest", ip ? "" : "guest ip: masked");
    if (ip) revealTerminalText(address);
  }
  window.addEventListener("online", connect);
  window.addEventListener("offline", connect);
  connect();
}
showConnection();
function ageOn(date) {
  const beforeBirthday = date.getMonth() === 0
    || (date.getMonth() === 1 && date.getDate() < 9);
  return date.getFullYear() - 1995 - Number(beforeBirthday);
}

const age = ageOn(new Date());
for (const label of document.querySelectorAll("#age, #expanded-age")) label.textContent = age;

const clockFace = document.querySelector("#clock-face");
const display = clockFace.getContext("2d");
const birth = Date.parse("1995-02-09T00:00:00+03:00");
const segments = [
  [7, 1, 50, 14], [52, 9, 14, 40], [52, 57, 14, 40],
  [7, 92, 50, 14], [-1, 57, 14, 40], [-1, 9, 14, 40], [7, 46, 50, 14]
];
const digitSegments = ["012345", "12", "01643", "01623", "5612", "05623",
  "056432", "012", "0123456", "012356"];

function drawClock() {
  const seconds = Math.floor((Date.now() - birth) / 1000);
  const digits = String(seconds % 1000).padStart(3, "0");
  display.fillStyle = "#100d10";
  display.fillRect(0, 0, clockFace.width, clockFace.height);
  display.save();
  display.translate(16, 14);
  display.fillStyle = "#eb172f";
  display.shadowColor = "#f61831";
  display.shadowBlur = 16;
  for (const digit of digits) {
    for (const segment of digitSegments[Number(digit)]) {
      display.fillRect(...segments[Number(segment)]);
    }
    display.translate(83, 0);
  }
  display.restore();
}

if (display) {
  drawClock();
  window.setInterval(drawClock, 2230);
}

const profileAnchor = document.querySelector(".profile-anchor");
const headerProfile = document.querySelector(".top > a");
let profileOpener;
const profileTrigger = document.querySelector(".profile-trigger");
const profileCard = document.querySelector("#profile-card");
const profileClose = document.querySelector(".card-close");
const bio = profileCard.querySelector('.card-bio');
const portrait = bio.querySelector('.card-portrait');
const nameHeading = bio.querySelector('#card-name');
const callout = bio.querySelector('.portrait-callout');
function positionPortraitCallout() {
  if (profileCard.hidden) return;
  const bounds = bio.getBoundingClientRect();
  const photo = portrait.getBoundingClientRect();
  const text = document.createRange();
  text.selectNodeContents(nameHeading);
  const name = text.getClientRects()[0];
  if (!name) return;
  const stacked = name.top >= photo.bottom;
  const x = photo.left - bounds.left + photo.width * .63;
  const y = photo.top - bounds.top + photo.height * .67;
  const line = callout.querySelector('line');
  line.setAttribute('x1', x);
  line.setAttribute('y1', y);
  line.setAttribute('x2', name.left - bounds.left + 5);
  line.setAttribute('y2', (stacked ? name.top - 3 : name.bottom + 3) - bounds.top);
  const origin = callout.querySelector('circle');
  origin.setAttribute('cx', x);
  origin.setAttribute('cy', y);
}
const calloutObserver = new ResizeObserver(positionPortraitCallout);
for (const element of [bio, portrait, nameHeading]) calloutObserver.observe(element);
const tenureNumber = profileCard.querySelector(".tenure-number");
function yearOfERPWork(date) {
  return Math.max(0, date.getFullYear() - 2022 + Number(date.getMonth() >= 6));
}
const tenure = yearOfERPWork(new Date());
const numberWords = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const tenureWord = numberWords[tenure] || String(tenure);
for (const label of document.querySelectorAll("[data-tenure]")) label.textContent = tenureWord;
tenureNumber.style.width = tenureWord.length + "ch";
tenureNumber.textContent = tenureWord;

let tenureTimer;

const profileBackground = [];
function isolateProfile(open) {
  if (!open) {
    for (const element of profileBackground.splice(0)) element.inert = false;
    return;
  }
  for (let node = profileCard; node !== document.body; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling !== node && !sibling.inert && sibling instanceof HTMLElement) {
        sibling.inert = true;
        profileBackground.push(sibling);
      }
    }
  }
}
function setProfileOpen(open) {
  if (profileCard.hidden === !open) return;
  profileCard.hidden = !open;
  isolateProfile(open);
  if (open) positionPortraitCallout();
  document.body.classList.toggle("profile-open", open);
  clearTimeout(tenureTimer);
  tenureNumber.textContent = tenureWord;
  if (open) {
    function toggleTenure() {
      if (motionPreference.matches) { tenureNumber.textContent = tenureWord; return; }
      tenureNumber.textContent = tenureNumber.textContent === String(tenure) ? tenureWord : String(tenure);
      tenureNumber.animate([
        { transform: "translateX(-1px)", textShadow: "2px 0 #5090cb" },
        { transform: "translateX(1px)", textShadow: "-2px 0 #c94456" },
        { transform: "none", textShadow: "none" }
      ], 140);
      tenureTimer = setTimeout(toggleTenure, tenureNumber.textContent === String(tenure) ? 500 : 3000);
    }
    tenureTimer = setTimeout(toggleTenure, 3000);
  }
  profileTrigger.setAttribute("aria-expanded", String(open));
  headerProfile.setAttribute("aria-expanded", String(open));
}

function toggleProfile(event) {
  event.preventDefault();
  profileOpener = event.currentTarget;
  if (!profileCard.hidden) { closeProfile(); return; }
  if (profileOpener === headerProfile) {
    window.scrollTo({top:0,behavior:"instant"});
    if (profileAnchor.hidden) { pastOverview = false; positionShiftOverview(); }
  }
  setProfileOpen(true);
  profileClose.focus({ preventScroll: true });
}
profileTrigger.addEventListener("click", toggleProfile);
headerProfile.addEventListener("click", toggleProfile);
function closeProfile() {
  setProfileOpen(false);
  (profileOpener || profileTrigger).focus({ preventScroll: true });
}
profileClose.addEventListener("click", closeProfile);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !profileCard.hidden) closeProfile();
});
document.addEventListener("click", event => {
  if (profileCard.hidden || profileCard.contains(event.target)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  closeProfile();
}, true);
document.addEventListener("keydown", event => {
  if (profileCard.hidden || event.key !== "Tab") return;
  const controls = profileCard.querySelectorAll("button:not(:disabled), a[href]");
  const first = controls[0], last = controls[controls.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault(); last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault(); first.focus();
  }
});

for (const button of document.querySelectorAll(".copy-contact")) {
  let resetTimer;
  button.addEventListener("click", async () => {
    const status = document.querySelector("#copy-result");
    try {
      await navigator.clipboard.writeText(button.dataset.value);
      status.textContent = "Copied " + button.dataset.value;
      button.classList.add("copied");
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => button.classList.remove("copied"), 1000);
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(button.nextElementSibling);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Clipboard unavailable. Copy the selected contact manually.";
    }
  });
}

const dashboardTip = document.querySelector("#dashboard-tip");
function showDashboardTip(block, x, y) {
  const progress = document.querySelector(".plan-track progress");
  const target = Math.round(progress.max * .92);
  const gap = target - progress.value;
  const label = "Plan by now: " + target + " operations (92%). " + (gap === 0 ? "On plan." : Math.abs(gap) + " operations " + (gap > 0 ? "behind" : "ahead of") + " plan.");
  placeDashboardTip(label,x,y);
}
function placeDashboardTip(label,x,y) {
  dashboardTip.textContent = label;
  dashboardTip.hidden = false;
  const bounds = dashboardTip.getBoundingClientRect();
  dashboardTip.style.left = Math.max(8, Math.min(x + 14, innerWidth - bounds.width - 8)) + "px";
  dashboardTip.style.top = (y + 18 + bounds.height <= innerHeight - 8 ? y + 18 : Math.max(8, y - bounds.height - 10)) + "px";
}
function hideDashboardTip() { dashboardTip.hidden = true; }
for (const block of document.querySelectorAll("[data-tip]")) {
  block.setAttribute("aria-describedby", dashboardTip.id);
  block.addEventListener("pointermove", event => {
    if (event.pointerType !== "touch") showDashboardTip(block, event.clientX, event.clientY);
  });
  block.addEventListener("focus", () => {
    const rect = block.getBoundingClientRect();
    showDashboardTip(block, rect.left, rect.top);
  });
  block.addEventListener("pointerleave", hideDashboardTip);
  block.addEventListener("blur", hideDashboardTip);
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape") hideDashboardTip();
});
window.addEventListener("scroll", hideDashboardTip, true);


if (window.isSecureContext && /^https?:$/.test(location.protocol) && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", {updateViaCache:"none"}).catch(error => console.warn("Offline setup failed", error));
  });
}
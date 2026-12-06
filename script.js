const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const PHOTO_STORAGE_KEY = "gkd_profile_photo";
const THEME_STORAGE_KEY = "theme";
const LOCAL_PHOTO_CANDIDATES = [
  "images/profile.jpg",
  "images/profile.png",
  "images/profile.jpeg",
  "images/profile.webp",
];

const SUN_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const MOON_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

/* Toast helper */
function showToast(message) {
  let toast = $("#toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* Mobile Sidebar Drawer + Backdrop */
const side = $("#side");
const menuBtn = $("#menuBtn");
let backdrop = $(".backdrop");
if (!backdrop && side) {
  backdrop = document.createElement("div");
  backdrop.className = "backdrop";
  document.body.appendChild(backdrop);
}

const closeMenu = () => {
  if (side) side.classList.remove("open");
  if (backdrop) backdrop.classList.remove("show");
};

if (menuBtn && side) {
  menuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = side.classList.toggle("open");
    if (backdrop) backdrop.classList.toggle("show", open);
  });
}
if (backdrop) backdrop.addEventListener("click", closeMenu);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});

/* Theme Persistence */
const themeBtn = $("#theme");
let savedTheme = null;
try {
  savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
} catch (_) {}

const setTheme = (mode) => {
  document.documentElement.dataset.theme = mode;
  if (themeBtn) {
    themeBtn.innerHTML = mode === "dark" ? SUN_ICON : MOON_ICON;
    themeBtn.setAttribute("aria-label", mode === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch (_) {}
};

setTheme(savedTheme || "light");
if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });
}

/* Active Nav Highlight */
const currentFile = location.pathname.split("/").pop() || "index.html";
$$(".side nav a").forEach((link) => {
  if (link.getAttribute("href") === currentFile) {
    link.classList.add("active");
  }
});

/* Profile Image Loader + Browser Upload */
function applyPhotoSrc(src) {
  $$(".photo, .bio-avatar").forEach((box) => {
    const img = box.querySelector("img");
    if (!img) return;
    if (src) {
      img.src = src;
      box.classList.add("has-img");
    } else {
      img.removeAttribute("src");
      box.classList.remove("has-img");
    }
  });
  $$("[data-reset-photo]").forEach((btn) => {
    btn.style.display = src && src.startsWith("data:") ? "inline-flex" : "none";
  });
}

function tryLocalPhoto(index = 0) {
  if (index >= LOCAL_PHOTO_CANDIDATES.length) {
    applyPhotoSrc("");
    return;
  }
  const probe = new Image();
  const candidate = LOCAL_PHOTO_CANDIDATES[index];
  probe.onload = () => applyPhotoSrc(candidate);
  probe.onerror = () => tryLocalPhoto(index + 1);
  probe.src = candidate;
}

function initProfilePhoto() {
  let stored = null;
  try {
    stored = localStorage.getItem(PHOTO_STORAGE_KEY);
  } catch (_) {}

  if (stored) {
    applyPhotoSrc(stored);
  } else {
    tryLocalPhoto(0);
  }

  let fileInput = $("#photoInput");
  if (!fileInput) {
    fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.id = "photoInput";
    fileInput.accept = "image/*";
    fileInput.hidden = true;
    document.body.appendChild(fileInput);
  }

  const triggerUpload = () => fileInput.click();
  $$(".photo, .photo-edit, [data-upload-photo]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerUpload();
    });
  });

  $$("[data-reset-photo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      try {
        localStorage.removeItem(PHOTO_STORAGE_KEY);
      } catch (_) {}
      tryLocalPhoto(0);
      showToast("Custom photo cleared.");
    });
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        try {
          localStorage.setItem(PHOTO_STORAGE_KEY, dataUrl);
        } catch (_) {}
        applyPhotoSrc(dataUrl);
        showToast("Profile photo updated!");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    fileInput.value = "";
  });
}

initProfilePhoto();

/* Staggered Reveal + Animated Counters */
const fadeObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
        fadeObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.08 }
);

$$(".fade").forEach((el, idx) => {
  el.style.transitionDelay = `${Math.min(idx * 55, 280)}ms`;
  fadeObserver.observe(el);
});

$$("[data-count]").forEach((el) => {
  const target = Number(el.dataset.count) || 0;
  let count = 0;
  const stepMs = Math.max(70, Math.round(480 / Math.max(target, 1)));
  const timer = setInterval(() => {
    count += 1;
    el.textContent = count;
    if (count >= target) clearInterval(timer);
  }, stepMs);
});

/* Card Spotlight Hover */
$$(".card").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  });
});

/* Hero Role Cycle */
const roleEl = $("#roleCycle");
if (roleEl) {
  const roles = [
    "CSE Student · Web Developer",
    "MERN Stack Builder",
    "Full-Stack Problem Solver",
  ];
  let idx = 0;
  setInterval(() => {
    idx = (idx + 1) % roles.length;
    roleEl.textContent = roles[idx];
  }, 2800);
}

/* Filter Pills (Projects / Certificates) */
$$(".filter-bar").forEach((bar) => {
  const buttons = $$("[data-filter]", bar);
  const scopeSelector = bar.dataset.scope || ".content";
  const scope = $(scopeSelector) || document;
  const items = $$("[data-category]", scope);

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;
      items.forEach((item) => {
        const categories = (item.dataset.category || "").split(/\s+/);
        const match = filter === "all" || categories.includes(filter);
        item.classList.toggle("is-hidden", !match);
      });
    });
  });
});

/* Copy-to-Clipboard Helper */
$$("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied: ${text}`);
    } catch (_) {
      showToast("Copy unavailable in this browser.");
    }
  });
});

/* Year + Print */
const yearEl = $("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
const printBtn = $("#printBtn");
if (printBtn) printBtn.addEventListener("click", () => window.print());

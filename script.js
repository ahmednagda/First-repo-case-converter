/* ============================================================
   Convertly — script
   Case converter + Number to words (Rupees)
   ============================================================ */

(function () {
  "use strict";

  /* ----------------------------------------------------------
     Element references
     ---------------------------------------------------------- */
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = themeToggle.querySelector(".theme-icon");

  const caseInput = document.getElementById("caseInput");
  const caseButtons = document.getElementById("caseButtons");
  const copyCase = document.getElementById("copyCase");
  const clearCase = document.getElementById("clearCase");
  const trimCase = document.getElementById("trimCase");

  const countChars = document.getElementById("countChars");
  const countWords = document.getElementById("countWords");
  const countLines = document.getElementById("countLines");

  const numberInput = document.getElementById("numberInput");
  const convertNumber = document.getElementById("convertNumber");
  const copyNumber = document.getElementById("copyNumber");
  const clearNumber = document.getElementById("clearNumber");
  const numberError = document.getElementById("numberError");
  const numberOutput = document.getElementById("numberOutput");

  const STORAGE = {
    theme: "convertly-theme",
    caseText: "convertly-case-text",
    number: "convertly-number",
  };

  /* ----------------------------------------------------------
     Theme (light / dark)
     ---------------------------------------------------------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
    themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE.theme);
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    } else {
      // Default theme is dark
      applyTheme("dark");
    }
  }

  themeToggle.addEventListener("click", function () {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem(STORAGE.theme, next);
  });

  /* ----------------------------------------------------------
     Helpers
     ---------------------------------------------------------- */
  function capitalize(word) {
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  }

  // Split free text into words, dropping punctuation for code-style cases.
  function splitWords(text) {
    return text
      .replace(/[^\w\s-]/g, " ")
      .split(/[\s_-]+/)
      .filter(Boolean);
  }

  function copyToClipboard(text) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return fallbackCopy(text);
        }
      );
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function flashButton(btn, message, success) {
    const original = btn.dataset.label || btn.textContent;
    btn.dataset.label = original;
    btn.textContent = message;
    btn.disabled = true;
    if (success) btn.classList.add("copied");
    setTimeout(function () {
      btn.textContent = original;
      btn.disabled = false;
      btn.classList.remove("copied");
    }, 1200);
  }

  /* ----------------------------------------------------------
     Ripple effect on every button
     ---------------------------------------------------------- */
  document.addEventListener("click", function (e) {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const span = document.createElement("span");
    span.className = "ripple";
    span.style.width = span.style.height = size + "px";
    span.style.left = e.clientX - rect.left - size / 2 + "px";
    span.style.top = e.clientY - rect.top - size / 2 + "px";
    btn.appendChild(span);
    setTimeout(function () {
      span.remove();
    }, 600);
  });

  /* ----------------------------------------------------------
     Case conversions
     ---------------------------------------------------------- */
  const converters = {
    upper: (t) => t.toUpperCase(),
    lower: (t) => t.toLowerCase(),
    title: (t) =>
      t.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()),
    sentence: (t) =>
      t
        .toLowerCase()
        .replace(/(^\s*\w|[.!?]\s+\w)/g, (m) => m.toUpperCase()),
    camel: (t) => {
      const words = splitWords(t);
      if (!words.length) return "";
      return (
        words[0].toLowerCase() +
        words
          .slice(1)
          .map((w) => capitalize(w))
          .join("")
      );
    },
    pascal: (t) =>
      splitWords(t)
        .map((w) => capitalize(w))
        .join(""),
    snake: (t) => splitWords(t).join("_").toLowerCase(),
    kebab: (t) => splitWords(t).join("-").toLowerCase(),
    constant: (t) => splitWords(t).join("_").toUpperCase(),
    alternating: (t) => {
      let result = "";
      let toggle = false;
      for (let i = 0; i < t.length; i++) {
        const ch = t[i];
        if (/[a-zA-Z]/.test(ch)) {
          result += toggle ? ch.toUpperCase() : ch.toLowerCase();
          toggle = !toggle;
        } else {
          result += ch;
        }
      }
      return result;
    },
    toggle: (t) =>
      t.replace(/[a-zA-Z]/g, (ch) =>
        ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()
      ),
  };

  caseButtons.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-case]");
    if (!btn) return;
    const fn = converters[btn.dataset.case];
    if (fn) {
      caseInput.value = fn(caseInput.value);
      updateCounters();
      saveCaseText();
    }
  });

  /* ----------------------------------------------------------
     Live counters
     ---------------------------------------------------------- */
  function updateCounters() {
    const value = caseInput.value;
    const chars = value.length;
    const words = value.trim() ? value.trim().split(/\s+/).length : 0;
    const lines = value ? value.split(/\r\n|\r|\n/).length : 0;

    setCounter(countChars, chars);
    setCounter(countWords, words);
    setCounter(countLines, lines);
  }

  function setCounter(el, value) {
    if (el.textContent !== String(value)) {
      el.textContent = value;
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
    }
  }

  /* ----------------------------------------------------------
     Case utility buttons
     ---------------------------------------------------------- */
  copyCase.addEventListener("click", function () {
    copyToClipboard(caseInput.value).then(function (ok) {
      flashButton(copyCase, ok ? "Copied!" : "Copy failed", ok);
    });
  });

  clearCase.addEventListener("click", function () {
    caseInput.value = "";
    updateCounters();
    saveCaseText();
    caseInput.focus();
  });

  trimCase.addEventListener("click", function () {
    caseInput.value = caseInput.value
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n[ \t]+/g, "\n")
      .trim();
    updateCounters();
    saveCaseText();
  });

  /* ----------------------------------------------------------
     Number to words (International) + Rupees
     ---------------------------------------------------------- */
  const ONES = [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight",
    "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen",
    "sixteen", "seventeen", "eighteen", "nineteen",
  ];
  const TENS = [
    "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy",
    "eighty", "ninety",
  ];
  const SCALES = ["", "thousand", "million", "billion", "trillion", "quadrillion"];

  function threeDigitsToWords(num) {
    const parts = [];
    if (num >= 100) {
      parts.push(ONES[Math.floor(num / 100)] + " hundred");
      num %= 100;
    }
    if (num >= 20) {
      const tensDigit = Math.floor(num / 10);
      const onesDigit = num % 10;
      parts.push(onesDigit ? TENS[tensDigit] + "-" + ONES[onesDigit] : TENS[tensDigit]);
    } else if (num > 0) {
      parts.push(ONES[num]);
    }
    return parts.join(" ");
  }

  function numberToWords(num) {
    if (num === 0) return "zero";
    const groups = [];
    let scaleIndex = 0;
    while (num > 0) {
      const chunk = num % 1000;
      if (chunk) {
        let part = threeDigitsToWords(chunk);
        if (SCALES[scaleIndex]) part += " " + SCALES[scaleIndex];
        groups.unshift(part);
      }
      num = Math.floor(num / 1000);
      scaleIndex++;
    }
    return groups.join(" ");
  }

  function showOutput(words, rounded, original) {
    numberOutput.innerHTML = "";
    const main = document.createElement("div");
    main.textContent = words;
    numberOutput.appendChild(main);
    if (original !== rounded) {
      const note = document.createElement("small");
      note.className = "hint";
      note.textContent = "Rounded " + original + " → " + rounded;
      numberOutput.appendChild(note);
    }

    numberOutput.classList.remove("show");
    void numberOutput.offsetWidth;
    numberOutput.classList.add("show");
  }

  function convertCurrentNumber() {
    numberError.textContent = "";
    const raw = numberInput.value.trim().replace(/,/g, "").replace(/\s+/g, "");

    if (!raw) {
      numberError.textContent = "Please enter a number first.";
      numberOutput.innerHTML = "";
      return;
    }

    if (!/^\d+(\.\d+)?$/.test(raw)) {
      numberError.textContent = "Only digits and one decimal point are allowed.";
      numberOutput.innerHTML = "";
      return;
    }

    const original = Number(raw);
    if (!isFinite(original)) {
      numberError.textContent = "That number is too large.";
      numberOutput.innerHTML = "";
      return;
    }

    const rounded = Math.round(original);
    if (rounded > 999999999999999999) {
      numberError.textContent = "That number is too large to convert.";
      numberOutput.innerHTML = "";
      return;
    }

    const words = numberToWords(rounded);
    const formatted = words.charAt(0).toUpperCase() + words.slice(1) + " Rupees only";
    showOutput(formatted, rounded, original);
  }

  convertNumber.addEventListener("click", convertCurrentNumber);

  numberInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") convertCurrentNumber();
  });

  copyNumber.addEventListener("click", function () {
    const text = numberOutput.textContent;
    if (!text) {
      numberError.textContent = "Nothing to copy yet — convert a number first.";
      return;
    }
    copyToClipboard(text).then(function (ok) {
      flashButton(copyNumber, ok ? "Copied!" : "Copy failed", ok);
    });
  });

  clearNumber.addEventListener("click", function () {
    numberInput.value = "";
    numberOutput.innerHTML = "";
    numberError.textContent = "";
    localStorage.removeItem(STORAGE.number);
    numberInput.focus();
  });

  /* ----------------------------------------------------------
     Persistence (localStorage)
     ---------------------------------------------------------- */
  function saveCaseText() {
    localStorage.setItem(STORAGE.caseText, caseInput.value);
  }

  caseInput.addEventListener("input", function () {
    updateCounters();
    saveCaseText();
  });

  numberInput.addEventListener("input", saveNumber);

  function saveNumber() {
    localStorage.setItem(STORAGE.number, numberInput.value);
  }

  function restoreSaved() {
    const savedCase = localStorage.getItem(STORAGE.caseText);
    if (savedCase) caseInput.value = savedCase;

    const savedNumber = localStorage.getItem(STORAGE.number);
    if (savedNumber) numberInput.value = savedNumber;
  }

  /* ----------------------------------------------------------
     Init
     ---------------------------------------------------------- */
  initTheme();
  restoreSaved();
  updateCounters();
})();

import "./firebase-config.js";
import { parsePhoneNumberFromString, getCountries, getCountryCallingCode } from "https://cdn.jsdelivr.net/npm/libphonenumber-js@1.11.20/+esm";
import { playSound } from "./sounds.js";

const $ = id => document.getElementById(id);
const form = $("register-form"), countrySelect = $("country"), countrySearch = $("country-search");
const countryTrigger = $("country-trigger"), countryMenu = $("country-menu"), countryOptions = $("country-options");
const countryCurrent = $("country-current"), countryEmpty = $("country-empty"), countryPicker = $("country-picker");
const phoneInput = $("phone"), dialCode = $("dial-code"), errorBox = $("form-error"), submitButton = $("submit-button");
const countryNames = new Intl.DisplayNames(["fr"], { type: "region" });
const allowed = getCountries().map(code => ({ code, name: countryNames.of(code) || code, dial: "+" + getCountryCallingCode(code) }))
  .sort((a,b) => a.name.localeCompare(b.name,"fr"));
const fold = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("fr");
let visibleCountries = [], activeCountryIndex = -1;

function closeCountryMenu({ restoreFocus = false } = {}) {
  countryMenu.hidden = true;
  countryTrigger.setAttribute("aria-expanded", "false");
  if (restoreFocus) countryTrigger.focus();
}
function openCountryMenu() {
  countryMenu.hidden = false;
  countryTrigger.setAttribute("aria-expanded", "true");
  countrySearch.value = "";
  renderCountries();
  requestAnimationFrame(() => countrySearch.focus());
  playSound("select");
}
function renderCountries(query = "") {
  const selected = countrySelect.value || "HT", q = fold(query.trim());
  visibleCountries = allowed.filter(c => !q || fold(c.name).includes(q) || fold(c.code).includes(q) || c.dial.includes(q));
  countryOptions.replaceChildren();
  activeCountryIndex = visibleCountries.findIndex(c => c.code === selected);
  for (const [index, c] of visibleCountries.entries()) {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "country-option";
    option.id = `country-option-${c.code}`;
    option.role = "option";
    option.setAttribute("aria-selected", String(c.code === selected));
    option.dataset.country = c.code;
    const name = document.createElement("span"); name.className = "country-option-name"; name.textContent = c.name;
    const dial = document.createElement("span"); dial.className = "country-option-dial"; dial.textContent = c.dial;
    option.append(name, dial);
    option.addEventListener("click", () => selectCountry(c.code));
    option.addEventListener("mouseenter", () => { activeCountryIndex = index; });
    countryOptions.append(option);
  }
  countryEmpty.hidden = visibleCountries.length > 0;
  if (visibleCountries.length && activeCountryIndex >= 0) countrySearch.setAttribute("aria-activedescendant", `country-option-${selected}`);
  else countrySearch.removeAttribute("aria-activedescendant");
}
function selectCountry(code) {
  const country = allowed.find(item => item.code === code);
  if (!country) return;
  countrySelect.value = country.code;
  countryCurrent.textContent = `${country.name} (${country.dial})`;
  dialCode.value = country.dial;
  renderCountries(countrySearch.value);
  closeCountryMenu();
  countryTrigger.focus();
  playSound("select");
}
function setDialFromCountry() {
  const c = allowed.find(x => x.code === countrySelect.value);
  if (c) { dialCode.value = c.dial; countryCurrent.textContent = `${c.name} (${c.dial})`; }
}
function detectCountryFromDial() {
  const digits = dialCode.value.replace(/\D/g, "");
  if (!digits) return;
  const matches = allowed.filter(c => digits.startsWith(c.dial.slice(1)))
    .sort((a,b) => b.dial.length - a.dial.length);
  if (!matches.length) return;
  const longest = matches[0].dial.length, best = matches.filter(c => c.dial.length === longest);
  const chosen = best.find(c => c.code === countrySelect.value) || best[0];
  if (chosen) {
    countrySelect.value = chosen.code;
    countryCurrent.textContent = `${chosen.name} (${chosen.dial})`;
    if (!countryMenu.hidden) renderCountries(countrySearch.value);
  }
}

countrySelect.replaceChildren();
for (const c of allowed) { const option = document.createElement("option"); option.value = c.code; option.textContent = c.name; countrySelect.append(option); }
countrySelect.value = "HT";
setDialFromCountry();
countryTrigger.addEventListener("click", () => countryMenu.hidden ? openCountryMenu() : closeCountryMenu());
countrySearch.addEventListener("input", () => renderCountries(countrySearch.value));
countrySearch.addEventListener("keydown", event => {
  if (event.key === "Escape") { event.preventDefault(); closeCountryMenu({ restoreFocus: true }); return; }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!visibleCountries.length) return;
    const delta = event.key === "ArrowDown" ? 1 : -1;
    activeCountryIndex = (activeCountryIndex + delta + visibleCountries.length) % visibleCountries.length;
    const active = visibleCountries[activeCountryIndex];
    countryOptions.querySelectorAll(".country-option").forEach(el => el.classList.toggle("is-active", el.dataset.country === active.code));
    countrySearch.setAttribute("aria-activedescendant", `country-option-${active.code}`);
    countryOptions.querySelector(`#country-option-${active.code}`)?.scrollIntoView({ block: "nearest" });
  }
  if (event.key === "Enter" && activeCountryIndex >= 0) { event.preventDefault(); selectCountry(visibleCountries[activeCountryIndex].code); }
});
document.addEventListener("pointerdown", event => { if (!countryPicker.contains(event.target) && !countryMenu.hidden) closeCountryMenu(); });
dialCode.addEventListener("input", () => {
  let value = dialCode.value.replace(/[^+\d]/g, "");
  if (value.includes("+", 1)) value = "+" + value.replace(/\+/g, "");
  value = "+" + value.replace(/\+/g, "");
  dialCode.value = value;
  detectCountryFromDial();
});
$("year").textContent = new Date().getFullYear();

form.addEventListener("submit", async event => {
  event.preventDefault();
  errorBox.textContent = "";
  const fullName = $("fullName").value.trim();
  const country = countrySelect.value;
  const local = phoneInput.value.trim();
  const selected = form.querySelector('input[name="category"]:checked');
  if (!fullName || !country || !local || !selected || !$("consent").checked) {
    errorBox.textContent = "Veuillez remplir tous les champs et accepter le consentement.";
    playSound("error");
    window.AlexToast?.show(errorBox.textContent, "warning");
    return;
  }
  const dial = "+" + dialCode.value.replace(/\D/g, "");
  if (dial === "+" || !/^\+\d{1,4}$/.test(dial)) {
    errorBox.textContent = "Veuillez saisir un indicatif téléphonique valide.";
    playSound("error");
    return;
  }
  const compactLocal = local.replace(/[\s().-]/g, "");
  const internationalLocal = compactLocal.startsWith("+")
    ? compactLocal
    : (compactLocal.startsWith("00") ? "+" + compactLocal.slice(2) : `${dial}${compactLocal}`);
  const parsed = parsePhoneNumberFromString(internationalLocal);
  const isValidHaiti = dial === "+509" && /^\+509\d{8}$/.test(internationalLocal);
  if (!parsed || (!parsed.isValid() && !parsed.isPossible() && !isValidHaiti)) {
    errorBox.textContent = "Ce numéro WhatsApp ne semble pas valide. Vérifiez l'indicatif et le numéro.";
    playSound("error");
    window.AlexToast?.show(errorBox.textContent, "error");
    return;
  }
  const finalNumber = parsed.number;
  const original = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = "Inscription en cours…";
  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        fullName,
        country: parsed.country || country,
        phone: finalNumber,
        phoneE164: finalNumber,
        category: selected.value,
        consent: true
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Impossible de finaliser l'inscription (erreur ${response.status}).`);
    if (data.ok !== true) throw new Error(data.error || "Le serveur n'a pas confirmé l'inscription.");
    $("success-name").textContent = data.generatedName || data.fullName || fullName;
    $("success-meta").textContent = `Référence : ${data.reference || "—"} · ${new Date(data.createdAt || Date.now()).toLocaleString("fr-FR")}`;
    form.querySelectorAll("input,select").forEach(el => el.disabled = true);
    $("success-panel").hidden = false;
    submitButton.hidden = true;
    playSound("success");
    window.AlexToast?.show("Inscription effectuée avec succès !", "success");
    $("success-panel").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
  } catch (err) {
    errorBox.textContent = err.message || "Une erreur réseau est survenue.";
    playSound("error");
    window.AlexToast?.show(errorBox.textContent, "error");
  } finally {
    submitButton.disabled = false;
    if (!submitButton.hidden) submitButton.textContent = original;
  }
});

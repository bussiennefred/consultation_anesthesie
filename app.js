// =======================
// CONFIG
// =======================
const HISTORY_KEY = "vammmpire-sessions-v6";

document.addEventListener("DOMContentLoaded", () => {
  // Références DOM
  const items = Array.from(document.querySelectorAll(".vammmpire-item"));
  const totalSpan = document.getElementById("total-count");
  const checkedSpan = document.getElementById("checked-count");
  const statusSpan = document.getElementById("completion-status");

  const btnValidate = document.getElementById("btn-validate");
  const btnReset = document.getElementById("btn-reset");
  const btnPrint = document.getElementById("btn-print");
  const btnClearHistory = document.getElementById("btn-clear-history");
  const btnOfficial = document.getElementById("btn-official");
  const btnImportPatient = document.getElementById("btn-import-patient");

  const historyBody = document.getElementById("history-body");
  const form = document.getElementById("patient-form");
  const dateOpInput = document.getElementById("date-op");

  const dobInput = document.getElementById("dob");
  const ageInput = document.getElementById("age");
  const weightInput = document.getElementById("weight");
  const taiInput = document.getElementById("tai");
  const bmiInput = document.getElementById("bmi");

  // Zone d'import
  const importZone = document.getElementById("import-zone");
  const importFile = document.getElementById("import-file");
  const btnConfirmImport = document.getElementById("btn-confirm-import");
  const btnCancelImport = document.getElementById("btn-cancel-import");

  // =======================
  // Utilitaires
  // =======================
  function formatDateISOToFR(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    if (!y || !m || !d) return iso;
    return `${d}.${m}.${y}`;
  }

  function formatTime(date) {
    return date.toLocaleTimeString("fr-CH", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function buildFullName(last, first) {
    const L = (last || "").trim();
    const F = (first || "").trim();
    if (L && F) return `${L.toUpperCase()} ${F}`;
    return (L || F || "").trim();
  }

  function calculateAge(dobStr) {
    if (!dobStr) return "";
    const [y, m, d] = dobStr.split("-");
    if (!y || !m || !d) return "";
    const dob = new Date(Number(y), Number(m) - 1, Number(d));
    if (Number.isNaN(dob.getTime())) return "";
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const mm = today.getMonth() - dob.getMonth();
    if (mm < 0 || (mm === 0 && today.getDate() < dob.getDate())) age--;
    return age;
  }

  function calculateBMI(weightKg, taiCm) {
    const w = parseFloat(weightKg);
    const t = parseFloat(taiCm);
    if (!w || !t || w <= 0 || t <= 0) return "";
    const hMeters = t / 100;
    const bmi = w / (hMeters * hMeters);
    if (!Number.isFinite(bmi)) return "";
    return bmi.toFixed(1);
  }

  // =======================
  // Initialisation
  // =======================
  if (dateOpInput && !dateOpInput.value) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    dateOpInput.value = `${yyyy}-${mm}-${dd}`;
  }

  totalSpan.textContent = items.length.toString();

  // =======================
  // VAMMPIRE – compteur
  // =======================
  function computeChecked() {
    return items.filter((i) => i.checked).length;
  }

  function updateChecklistStatus(clearOnly = false) {
    const checked = computeChecked();
    checkedSpan.textContent = checked.toString();

    if (clearOnly) {
      statusSpan.textContent = "";
      statusSpan.className = "status";
      return;
    }

    if (checked === items.length) {
      statusSpan.textContent = "Check-list complète.";
      statusSpan.className = "status ok";
    } else {
      const missing = items.length - checked;
      statusSpan.textContent = `Check-list incomplète : ${missing} item(s) manquant(s).`;
      statusSpan.className = "status ko";
    }
  }

  items.forEach((i) => i.addEventListener("change", () => updateChecklistStatus(false)));

  // =======================
  // Champs dérivés : Âge / BMI
  // =======================
  function updateAge() {
    if (!dobInput || !ageInput) return;
    ageInput.value = calculateAge(dobInput.value) || "";
  }

  function updateBMI() {
    if (!weightInput || !taiInput || !bmiInput) return;
    bmiInput.value = calculateBMI(weightInput.value, taiInput.value);
  }

  if (dobInput) dobInput.addEventListener("change", updateAge);
  if (weightInput) weightInput.addEventListener("input", updateBMI);
  if (taiInput) taiInput.addEventListener("input", updateBMI);

  updateAge();
  updateBMI();
  updateChecklistStatus(true);

  // =======================
  // IMPORT DONNÉES PATIENT - VERSION CORRIGÉE
  // =======================
  let patientData = null;

  if (btnImportPatient) {
    btnImportPatient.addEventListener("click", () => {
      importZone.style.display = "block";
      importZone.scrollIntoView({ behavior: "smooth" });
    });
  }

  if (btnCancelImport) {
    btnCancelImport.addEventListener("click", () => {
      importZone.style.display = "none";
      importFile.value = "";
      patientData = null;
    });
  }

  if (importFile) {
    importFile.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) {
        console.log('Aucun fichier sélectionné');
        return;
      }

      console.log('Fichier sélectionné:', file.name);

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          patientData = JSON.parse(event.target.result);
          console.log('✅ Données patient chargées avec succès:', patientData);
          alert('✅ Fichier JSON chargé ! Cliquez maintenant sur "Importer".');
        } catch (err) {
          alert('❌ Erreur : Ce fichier JSON n\'est pas valide.');
          console.error('Erreur de parsing JSON:', err);
          patientData = null;
        }
      };
      
      reader.onerror = () => {
        alert('❌ Erreur lors de la lecture du fichier.');
        console.error('Erreur FileReader');
        patientData = null;
      };
      
      reader.readAsText(file);
    });
  }

  if (btnConfirmImport) {
    btnConfirmImport.addEventListener("click", () => {
      if (!patientData) {
        alert("❌ Aucun fichier valide sélectionné. Veuillez d'abord choisir un fichier JSON.");
        return;
      }

      console.log('Début de l\'import des données:', patientData);

      try {
        // Mapping des données patient vers le formulaire médecin
        const setFieldValue = (fieldId, value) => {
          if (!value) return;
          const field = document.getElementById(fieldId);
          if (field) {
            field.value = value;
            console.log(`✅ Rempli: ${fieldId} = ${value}`);
          } else {
            console.warn(`⚠️ Champ non trouvé: ${fieldId}`);
          }
        };

        // Informations de base
        setFieldValue("patientLast", patientData.nom);
        setFieldValue("patientFirst", patientData.prenom);
        setFieldValue("dob", patientData.dateNaissance);
        setFieldValue("weight", patientData.poids);
        setFieldValue("tai", patientData.taille);
        setFieldValue("telephone", patientData.telephone);
        setFieldValue("email", patientData.email);
        setFieldValue("date-op", patientData.dateIntervention);
        setFieldValue("dentist", patientData.praticien);

        // Données médicales
        setFieldValue("allergies", patientData.detailAllergies);
        setFieldValue("atcd-med", patientData.antecedentsMedicaux);
        setFieldValue("atcd-anesth", patientData.complicationsAnesthesie);
        setFieldValue("treatments", patientData.listeMedicaments);
        setFieldValue("treatments-day", patientData.medicamentsJour);
        setFieldValue("indication-chir", patientData.typeIntervention);

        // Tabac
        if (patientData.tabac) {
          let tabacText = patientData.tabac;
          if (patientData.cigarettesParJour) {
            tabacText += ` (${patientData.cigarettesParJour} cigarettes/jour)`;
          }
          setFieldValue("tabac", tabacText);
        }

        // Alcool
        setFieldValue("alcool", patientData.alcool);

        // Notes et questions
        const notesArray = [];
        if (patientData.questions) {
          notesArray.push(`Questions du patient:\n${patientData.questions}`);
        }
        if (patientData.autresInfos) {
          notesArray.push(`Autres informations:\n${patientData.autresInfos}`);
        }
        if (notesArray.length > 0) {
          setFieldValue("notes", notesArray.join('\n\n'));
        }

        // Recalcul automatique
        updateAge();
        updateBMI();

        // Cacher la zone d'import
        importZone.style.display = "none";
        importFile.value = "";
        patientData = null;
        
        alert("✅ Données patient importées avec succès !");
        
        // Scroll vers le haut
        window.scrollTo({ top: 0, behavior: "smooth" });

        console.log('✅ Import terminé avec succès');
        
      } catch (error) {
        console.error('❌ Erreur lors de l\'import:', error);
        alert('❌ Erreur lors de l\'import des données. Voir la console pour plus de détails.');
      }
    });
  }

  // =======================
  // Lecture de toutes les données
  // =======================
  function readAllData() {
    const fd = new FormData(form);
    const data = {
      dateOp: fd.get("dateOp") || "",
      site: fd.get("site") || "",
      patientLast: fd.get("patientLast") || "",
      patientFirst: fd.get("patientFirst") || "",
      patient: fd.get("patient") || "",
      dob: fd.get("dob") || "",
      age: fd.get("age") || "",
      weight: fd.get("weight") || "",
      tai: fd.get("tai") || "",
      bmi: fd.get("bmi") || "",
      dentist: fd.get("dentist") || "",
      asa: fd.get("asa") || "",
      telephone: fd.get("telephone") || "",
      email: fd.get("email") || "",
      allergies: document.getElementById("allergies")?.value || "",
      atcdMed: document.getElementById("atcd-med")?.value || "",
      atcdAnesth: document.getElementById("atcd-anesth")?.value || "",
      treatments: document.getElementById("treatments")?.value || "",
      treatmentsDay: document.getElementById("treatments-day")?.value || "",
      fastLiq: document.getElementById("fast-liq")?.value || "",
      fastSol: document.getElementById("fast-sol")?.value || "",
      tabac: document.getElementById("tabac")?.value || "",
      alcool: document.getElementById("alcool")?.value || "",
      notes: document.getElementById("notes")?.value || "",
      indicationChir: document.getElementById("indication-chir")?.value || "",
      operationEffectuee: document.getElementById("op-effectuee")?.value || "",
      met: document.getElementById("met")?.value || "",
      iotDifficile: document.getElementById("iot-diff")?.value || "",
      vvpDifficile: document.getElementById("vvp-diff")?.value || "",
    };

    data.bmi = calculateBMI(data.weight, data.tai);
    if (bmiInput) bmiInput.value = data.bmi;

    return data;
  }

  // =======================
  // Validation minimale
  // =======================
  function validateMandatoryFields() {
    if (!form.checkValidity()) {
      form.reportValidity();
      return false;
    }
    return true;
  }

  // =======================
  // Historique local
  // =======================
  function loadSessions() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error("Erreur de lecture localStorage", e);
      return [];
    }
  }

  function saveSessions(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    } catch (e) {
      console.error("Erreur d'écriture localStorage", e);
    }
  }

  function renderHistory() {
    const sessions = loadSessions();
    historyBody.innerHTML = "";

    if (!sessions.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.textContent = "Aucune séance enregistrée.";
      tr.appendChild(td);
      historyBody.appendChild(tr);
      return;
    }

    sessions.forEach((s) => {
      const tr = document.createElement("tr");
      const created = new Date(s.createdAt);

      const tdDate = document.createElement("td");
      tdDate.textContent = s.dateOp
        ? formatDateISOToFR(s.dateOp)
        : formatDateISOToFR(created.toISOString().slice(0, 10));

      const tdTime = document.createElement("td");
      tdTime.textContent = formatTime(created);

      const tdPatient = document.createElement("td");
      tdPatient.textContent = buildFullName(s.patientLast, s.patientFirst);

      const tdSite = document.createElement("td");
      tdSite.textContent = s.site || "";

      const tdStatus = document.createElement("td");
      tdStatus.textContent = s.checklistComplete ? "Complet" : "Incomplet";
      tdStatus.className = s.checklistComplete ? "status-ok" : "status-ko";

      tr.appendChild(tdDate);
      tr.appendChild(tdTime);
      tr.appendChild(tdPatient);
      tr.appendChild(tdSite);
      tr.appendChild(tdStatus);

      historyBody.appendChild(tr);
    });
  }

  function addSessionFromForm() {
    if (!validateMandatoryFields()) return;

    const data = readAllData();
    const now = new Date();

    const session = {
      id: now.getTime(),
      createdAt: now.toISOString(),
      patientLast: data.patientLast || "",
      patientFirst: data.patientFirst || "",
      dateOp: data.dateOp || "",
      site: data.site || "",
      checklistComplete: computeChecked() === items.length,
    };

    const list = loadSessions();
    list.unshift(session);
    saveSessions(list);
    renderHistory();
    alert("Séance enregistrée dans l'historique local.");
  }

  function clearHistory() {
    if (!confirm("Effacer tout l'historique local ?")) return;
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  }

  // =======================
  // Génération du PDF officiel (pdf-lib)
  // =======================
  async function genererFeuilleOfficielle() {
    if (!validateMandatoryFields()) return;

    if (typeof PDFLib === "undefined") {
      alert("La bibliothèque pdf-lib n'est pas chargée.");
      return;
    }

    const allData = readAllData();
    const fullName = buildFullName(allData.patientLast, allData.patientFirst);
    const todayIso = new Date().toISOString().slice(0, 10);

    try {
      const existingPdfBytes = await fetch(
        "fiche_anesthesie_vammpire_template.pdf"
      ).then((r) => r.arrayBuffer());

      const pdfDoc = await PDFLib.PDFDocument.load(existingPdfBytes);
      const formPdf = pdfDoc.getForm();

      function setTextIfField(name, value) {
        try {
          const field = formPdf.getTextField(name);
          field.setText(value != null ? String(value) : "");
        } catch (e) {
          console.warn("Champ PDF manquant :", name);
        }
      }

      setTextIfField("NomComplet", fullName);
      setTextIfField("Prenom", allData.patientFirst);
      setTextIfField("DateNaissance", allData.dob);
      setTextIfField("Poids", allData.weight);
      setTextIfField("Taille", allData.tai);
      setTextIfField("ASA", allData.asa);
      setTextIfField("DateIntervention", allData.dateOp);
      setTextIfField("Site", allData.site);
      setTextIfField("Dentiste", allData.dentist);
      setTextIfField("Allergies", allData.allergies);

      const atcdTexte =
        (allData.atcdMed || "") +
        (allData.atcdAnesth ? " / " + allData.atcdAnesth : "");
      setTextIfField("Atcd", atcdTexte);

      const traitementsTexte =
        (allData.treatments || "") +
        (allData.treatmentsDay
          ? (allData.treatments ? " / " : "") + allData.treatmentsDay
          : "");
      setTextIfField("Traitements", traitementsTexte);

      setTextIfField("IndicationChirurgicale", allData.indicationChir);
      setTextIfField("MET", allData.met);
      setTextIfField("IOTDifficile", allData.iotDifficile);
      setTextIfField("VVPDifficile", allData.vvpDifficile);

      const pdfBytes = await pdfDoc.save();

      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Feuille_officielle_${fullName || "patient"}_${todayIso}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Erreur génération PDF :", err);
      alert("Erreur lors de la génération du PDF (voir console).");
    }
  }

  // =======================
  // Autres actions
  // =======================
  function resetAll() {
    if (!confirm("Réinitialiser tous les champs et la check-list ?")) return;

    form.reset();
    document
      .querySelectorAll("textarea, input[type='text'], input[type='number'], select")
      .forEach((el) => {
        if (!form.contains(el)) {
          if (el.tagName === "TEXTAREA") el.value = "";
          else if (el.type !== "checkbox") el.value = "";
        }
      });

    items.forEach((i) => (i.checked = false));
    updateChecklistStatus(true);
    updateAge();
    updateBMI();
  }

  function exportPageToPdf() {
    window.print();
  }

  // =======================
  // Écouteurs
  // =======================
  if (btnValidate) btnValidate.addEventListener("click", addSessionFromForm);
  if (btnReset) btnReset.addEventListener("click", resetAll);
  if (btnPrint) btnPrint.addEventListener("click", exportPageToPdf);
  if (btnClearHistory) btnClearHistory.addEventListener("click", clearHistory);
  if (btnOfficial) btnOfficial.addEventListener("click", genererFeuilleOfficielle);

  // =======================
  // Lancement initial
  // =======================
  renderHistory();
});
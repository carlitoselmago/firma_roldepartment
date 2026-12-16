// Firma de email · ROL DEPARTMENT
// -----------------------------------------------------------------------
// La plantilla de la firma (estilos en línea, márgenes, line-height,
// atributos de la imagen) debe ser IDÉNTICA a:
//   /home/zorin/media/SERVER/firma_roldepartment/modelo/firma.html
// No toques esos valores. Lo único que cambia son los tres textos del
// usuario: nombre, rol y teléfono.

const LOGO_URL = "https://carlitoselmago.github.io/firma_roldepartment/logorolmail.png";

const MAX_LENGTH = 60;

// ---------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeValue(raw) {
  return String(raw || "").trim();
}

// Construye el fragmento HTML de la firma. Los tres valores ya deben
// venir escapados. La estructura/estilos son los del HTML de referencia.
function buildSignatureHtml(nameSafe, roleSafe, phoneSafe) {
  return (
    '<p style="margin:0; font-family:Helvetica, Arial, sans-serif; font-size:12px; line-height:13px; color:#000000;">' + nameSafe + '</p>\n' +
    '    <p style="margin:0; font-family:Helvetica, Arial, sans-serif; font-size:12px; line-height:13px; color:#000000;">' + roleSafe + '</p>\n' +
    '    <p style="margin:0; font-family:Helvetica, Arial, sans-serif; font-size:12px; line-height:13px; color:#000000;">Phone ' + phoneSafe + '</p>\n' +
    '\n' +
    '    <p style="margin:18px 0 0 0;">\n' +
    '      <img src="' + LOGO_URL + '" alt="ROL DEPARTMENT" width="199" height="15" style="display:block; width:199px; height:15px; border:0;">\n' +
    '    </p>'
  );
}

function buildSignaturePlainText(name, role, phone) {
  return name + "\n" + role + "\n" + "Phone " + phone;
}

// ---------------------------------------------------------------------
// Estado / referencias al DOM
// ---------------------------------------------------------------------

const form = document.getElementById("signature-form");
const fieldName = document.getElementById("field-name");
const fieldRole = document.getElementById("field-role");
const fieldPhone = document.getElementById("field-phone");

const errorName = document.getElementById("error-name");
const errorRole = document.getElementById("error-role");
const errorPhone = document.getElementById("error-phone");

const preview = document.getElementById("signature-preview");
const toast = document.getElementById("toast");

const btnCopySignature = document.getElementById("btn-copy-signature");
const btnCopyHtml = document.getElementById("btn-copy-html");
const btnInstructions = document.getElementById("btn-instructions");

const modalOverlay = document.getElementById("modal-overlay");
const modalClose = document.getElementById("modal-close");
const tabBtnMac = document.getElementById("tab-btn-mac");
const tabBtnIos = document.getElementById("tab-btn-ios");
const tabMac = document.getElementById("tab-mac");
const tabIos = document.getElementById("tab-ios");

let toastTimer = null;

// ---------------------------------------------------------------------
// Validación
// ---------------------------------------------------------------------

function validateField(value, errorEl, label) {
  if (!value) {
    errorEl.textContent = label + " es obligatorio.";
    return false;
  }
  if (value.length > MAX_LENGTH) {
    errorEl.textContent = "Máximo " + MAX_LENGTH + " caracteres.";
    return false;
  }
  errorEl.textContent = "";
  return true;
}

function getValidatedValues() {
  const name = sanitizeValue(fieldName.value);
  const role = sanitizeValue(fieldRole.value);
  const phone = sanitizeValue(fieldPhone.value);

  const nameOk = validateField(name, errorName, "El nombre");
  const roleOk = validateField(role, errorRole, "El rol");
  const phoneOk = validateField(phone, errorPhone, "El teléfono");

  return {
    name: name,
    role: role,
    phone: phone,
    valid: nameOk && roleOk && phoneOk,
  };
}

// ---------------------------------------------------------------------
// Vista previa en vivo
// ---------------------------------------------------------------------

function renderPreview() {
  const name = sanitizeValue(fieldName.value);
  const role = sanitizeValue(fieldRole.value);
  const phone = sanitizeValue(fieldPhone.value);

  const html = buildSignatureHtml(
    escapeHtml(name),
    escapeHtml(role),
    escapeHtml(phone)
  );

  // Nunca se inserta texto del usuario sin escapar: name/role/phone
  // pasan siempre por escapeHtml() antes de llegar aquí.
  preview.innerHTML = html;
}

[fieldName, fieldRole, fieldPhone].forEach(function (input) {
  input.addEventListener("input", renderPreview);
});

form.addEventListener("submit", function (e) {
  e.preventDefault();
});

// ---------------------------------------------------------------------
// Aviso (toast)
// ---------------------------------------------------------------------

function showToast(message, type) {
  toast.textContent = message;
  toast.className = "toast " + (type || "");
  if (toastTimer) {
    clearTimeout(toastTimer);
  }
  toastTimer = setTimeout(function () {
    toast.textContent = "";
    toast.className = "toast";
  }, 4000);
}

// ---------------------------------------------------------------------
// Copiar firma (texto enriquecido: text/html + text/plain)
// ---------------------------------------------------------------------

function copyPreviewNodeFallback() {
  // Plan B: seleccionar el nodo de la vista previa y usar execCommand.
  try {
    const range = document.createRange();
    range.selectNodeContents(preview);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    const ok = document.execCommand("copy");
    selection.removeAllRanges();
    return ok;
  } catch (err) {
    return false;
  }
}

function handleCopySignatureClick() {
  const values = getValidatedValues();
  renderPreview();
  if (!values.valid) {
    showToast("Revisa los campos marcados en rojo.", "error");
    return;
  }

  const nameSafe = escapeHtml(values.name);
  const roleSafe = escapeHtml(values.role);
  const phoneSafe = escapeHtml(values.phone);

  const htmlFragment = buildSignatureHtml(nameSafe, roleSafe, phoneSafe);
  const plainText = buildSignaturePlainText(values.name, values.role, values.phone);

  // Importante: se llama a clipboard.write() de forma síncrona dentro
  // del propio click, sin await previo, porque Safari exige que la
  // escritura al portapapeles se dispare directamente desde el gesto
  // del usuario.
  if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
    try {
      const item = new ClipboardItem({
        "text/html": new Blob([htmlFragment], { type: "text/html" }),
        "text/plain": new Blob([plainText], { type: "text/plain" }),
      });
      navigator.clipboard.write([item]).then(
        function () {
          showToast("Firma copiada.", "success");
        },
        function () {
          fallbackCopySignature();
        }
      );
      return;
    } catch (err) {
      fallbackCopySignature();
      return;
    }
  }

  fallbackCopySignature();
}

function fallbackCopySignature() {
  const ok = copyPreviewNodeFallback();
  if (ok) {
    showToast("Firma copiada.", "success");
  } else {
    showToast(
      "No se pudo copiar automáticamente. Selecciona la vista previa a mano y cópiala (Cmd/Ctrl + C).",
      "error"
    );
  }
}

btnCopySignature.addEventListener("click", handleCopySignatureClick);

// ---------------------------------------------------------------------
// Copiar código HTML (como texto plano)
// ---------------------------------------------------------------------

function handleCopyHtmlClick() {
  const values = getValidatedValues();
  renderPreview();
  if (!values.valid) {
    showToast("Revisa los campos marcados en rojo.", "error");
    return;
  }

  const nameSafe = escapeHtml(values.name);
  const roleSafe = escapeHtml(values.role);
  const phoneSafe = escapeHtml(values.phone);
  const htmlFragment = buildSignatureHtml(nameSafe, roleSafe, phoneSafe);

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(htmlFragment).then(
      function () {
        showToast("Código HTML copiado.", "success");
      },
      function () {
        fallbackCopyPlainText(htmlFragment);
      }
    );
  } else {
    fallbackCopyPlainText(htmlFragment);
  }
}

function fallbackCopyPlainText(text) {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    if (ok) {
      showToast("Código HTML copiado.", "success");
    } else {
      showToast(
        "No se pudo copiar automáticamente. Selecciona el texto a mano y cópialo.",
        "error"
      );
    }
  } catch (err) {
    showToast(
      "No se pudo copiar automáticamente. Selecciona el texto a mano y cópialo.",
      "error"
    );
  }
}

if (btnCopyHtml) {
  btnCopyHtml.addEventListener("click", handleCopyHtmlClick);
}

// ---------------------------------------------------------------------
// Modal de instrucciones
// ---------------------------------------------------------------------

function openModal() {
  modalOverlay.hidden = false;
}

function closeModal() {
  modalOverlay.hidden = true;
}

function activateTab(name) {
  const isMac = name === "mac";
  tabBtnMac.classList.toggle("active", isMac);
  tabBtnIos.classList.toggle("active", !isMac);
  tabBtnMac.setAttribute("aria-selected", String(isMac));
  tabBtnIos.setAttribute("aria-selected", String(!isMac));
  tabMac.classList.toggle("active", isMac);
  tabIos.classList.toggle("active", !isMac);
}

btnInstructions.addEventListener("click", openModal);
modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", function (e) {
  if (e.target === modalOverlay) {
    closeModal();
  }
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !modalOverlay.hidden) {
    closeModal();
  }
});
tabBtnMac.addEventListener("click", function () {
  activateTab("mac");
});
tabBtnIos.addEventListener("click", function () {
  activateTab("ios");
});

// ---------------------------------------------------------------------
// Inicio
// ---------------------------------------------------------------------

renderPreview();

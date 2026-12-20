

const form = document.querySelector("#partner-form");
const successMessage = document.querySelector("#form-success");
const fields = form.querySelectorAll("input, select"); 


function showError(field, message) {
  field.nextElementSibling.textContent = message;
  field.classList.add("invalid");
}

function clearError(field) {
  field.nextElementSibling.textContent = "";
  field.classList.remove("invalid");
}

function checkField(field) {
  const value = field.value.trim();
  let message = ""; 

  if (field.name === "company" && value === "") {
    message = "Введите название компании.";
  } 
  else if (field.name === "name" && value === "") {
    message = "Введите ваше имя.";
  } 
  else if (field.name === "phone" && value.replace(/\D/g, "").length !== 11) {

    message = "Введите номер из 11 цифр, например +7 701 123 45 67.";
  }
   else if (field.name === "email" && value !== "" && (value.split("@").length !== 2 || !value.includes("."))) {
    message = "Введите email в формате name@mail.kz.";
  }
   else if (field.name === "type" && value === "") {
    message = "Выберите тип бизнеса.";
  }
   else if (field.name === "volume" && Number(value) < 5) {
    message = "Минимальный заказ для партнёров — 5 видеокарт.";
  }

  if (message === "") {
    clearError(field);
    return true;
  }
  showError(field, message);
  return false;
}

fields.forEach((field) => {
  field.addEventListener("blur", () => checkField(field));
  field.addEventListener("input", () => clearError(field));
});

// Сообщение под формой: зелёное (успех) или красное (ошибка)
function showStatus(text, isError) {
  successMessage.textContent = text;
  successMessage.classList.toggle("error", isError);
  successMessage.classList.add("show");
}

const submitButton = form.querySelector(".clb-submit");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  successMessage.classList.remove("show", "error");

  // 1. Проверка в браузере (как в Midterm 2)
  let isValid = true;
  fields.forEach((field) => {
    if (!checkField(field)) {
      isValid = false;
    }
  });

  if (!isValid) {
    return;
  }

  // 2. Собираем данные формы в объект
  const data = {
    company: form.elements.company.value.trim(),
    name: form.elements.name.value.trim(),
    phone: form.elements.phone.value.trim(),
    email: form.elements.email.value.trim(),
    business_type: form.elements.type.value,
    volume: Number(form.elements.volume.value),
    message: form.elements.message.value.trim(),
  };

  // 3. Отправляем на сервер: POST /api/applications
  submitButton.disabled = true;
  try {
    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();

    if (!response.ok) {
      // Сервер нашёл ошибку (400) или не смог сохранить (500) — показываем его сообщение
      showStatus(result.error || "Не удалось отправить заявку.", true);
      return;
    }

    showStatus(`Спасибо, ${data.name}! Заявка №${result.id} отправлена — менеджер свяжется с вами.`, false);
    form.reset();
  } catch (error) {
    showStatus("Сервер не отвечает. Попробуйте отправить заявку позже.", true);
  } finally {
    submitButton.disabled = false;
  }
});

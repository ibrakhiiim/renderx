// Final project: анкета на вакансию.
// Кнопка «Заполнить анкету» открывает окно (<dialog>) с формой: имя, телефон, ссылка на резюме.
// Проверка в браузере → POST /api/job-applications → ответ сервера.

const jobDialog = document.querySelector("#job-dialog");
const jobForm = document.querySelector("#job-form");
const jobVacancyInput = document.querySelector("#job-vacancy");
const jobVacancyName = document.querySelector("#job-vacancy-name");
const jobResult = document.querySelector("#job-result");
const jobSubmit = jobForm.querySelector(".job-submit");
const jobFields = jobForm.querySelectorAll(".job-input");

function showJobError(field, message) {
  field.nextElementSibling.textContent = message;
  field.classList.add("invalid");
}

function clearJobError(field) {
  field.nextElementSibling.textContent = "";
  field.classList.remove("invalid");
}

function checkJobField(field) {
  const value = field.value.trim();
  let message = "";

  if (field.name === "name" && value.length < 2) {
    message = "Введите имя (минимум 2 буквы).";
  } else if (field.name === "phone" && value.replace(/\D/g, "").length !== 11) {
    message = "Введите номер из 11 цифр, например +7 701 123 45 67.";
  } else if (field.name === "resume_url" && value !== "" && !/^https?:\/\/\S+\.\S+$/.test(value)) {
    // резюме необязательное: проверяем, только если что-то ввели
    message = "Ссылка должна начинаться с https:// — или оставьте поле пустым.";
  }

  if (message === "") {
    clearJobError(field);
    return true;
  }
  showJobError(field, message);
  return false;
}

function showJobResult(text, isError) {
  jobResult.textContent = text;
  jobResult.classList.toggle("error", isError);
  jobResult.classList.add("show");
}

// Открыть окно для выбранной вакансии
function openJobDialog(vacancy) {
  jobForm.reset();
  jobFields.forEach(clearJobError);
  jobResult.classList.remove("show", "error");
  jobVacancyInput.value = vacancy;
  jobVacancyName.textContent = vacancy;
  jobDialog.showModal(); // модальное окно: Esc закрывает его само
  jobForm.elements.name.focus();
}

document.querySelectorAll(".job-open").forEach((button) => {
  button.addEventListener("click", () => openJobDialog(button.dataset.vacancy));
});

document.querySelector("#job-close").addEventListener("click", () => jobDialog.close());

// Клик по затемнённому фону вокруг окна тоже закрывает его
jobDialog.addEventListener("click", (e) => {
  if (e.target === jobDialog) {
    jobDialog.close();
  }
});

jobFields.forEach((field) => {
  field.addEventListener("blur", () => checkJobField(field));
  field.addEventListener("input", () => clearJobError(field));
});

jobForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  jobResult.classList.remove("show", "error");

  // 1. Проверка в браузере
  let isValid = true;
  jobFields.forEach((field) => {
    if (!checkJobField(field)) {
      isValid = false;
    }
  });
  if (!isValid) {
    return;
  }

  // 2. Данные формы → объект
  const data = {
    vacancy: jobVacancyInput.value,
    name: jobForm.elements.name.value.trim(),
    phone: jobForm.elements.phone.value.trim(),
    resume_url: jobForm.elements.resume_url.value.trim(),
  };

  // 3. Отправка на сервер
  jobSubmit.disabled = true;
  try {
    const response = await fetch("/api/job-applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();

    if (!response.ok) {
      showJobResult(result.error || "Не удалось отправить анкету.", true);
      return;
    }

    showJobResult(`Спасибо, ${data.name}! Анкета на вакансию «${data.vacancy}» отправлена. Мы позвоним вам в течение 3 рабочих дней.`, false);
    jobForm.reset();
    jobVacancyInput.value = data.vacancy; // reset очищает и скрытое поле — возвращаем вакансию
  } catch (error) {
    showJobResult("Сервер не отвечает. Попробуйте отправить анкету позже.", true);
  } finally {
    jobSubmit.disabled = false;
  }
});

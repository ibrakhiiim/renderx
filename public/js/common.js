

const themeButton = document.querySelector(".theme-toggle");
const THEME_KEY = "renderx-theme"; 


function applyTheme(theme) {
  if (theme === "light") {
    document.body.classList.add("light");
    themeButton.textContent = "🌙"; 
  } else {
    document.body.classList.remove("light");
    themeButton.textContent = "☀️"; 
  }
}


function toggleTheme() {
  let newTheme = "light";
  if (document.body.classList.contains("light")) {
    newTheme = "dark";
  }
  localStorage.setItem(THEME_KEY, newTheme);
  applyTheme(newTheme);
}

const savedTheme = localStorage.getItem(THEME_KEY);
applyTheme(savedTheme);

themeButton.addEventListener("click", toggleTheme);

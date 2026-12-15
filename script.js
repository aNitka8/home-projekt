document.addEventListener("DOMContentLoaded", () => {
  // Mobile navigation toggle
  const navToggle = document.querySelector(".nav-toggle");
  const navMenu = document.getElementById("nav-menu");

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navMenu.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Service category filter
  const filterBtns = document.querySelectorAll(".filter-btn");
  const serviceCards = document.querySelectorAll(".service-card");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const selected = btn.dataset.filter;

      filterBtns.forEach((other) => {
        other.classList.remove("active");
        other.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      serviceCards.forEach((card) => {
        const matches = selected === "all" || card.dataset.category === selected;
        card.classList.toggle("is-hidden", !matches);
      });
    });
  });

  // FAQ accordion
  const faqTriggers = document.querySelectorAll(".faq-trigger");

  faqTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const expanded = trigger.getAttribute("aria-expanded") === "true";
      const panel = trigger.nextElementSibling;

      faqTriggers.forEach((other) => {
        other.setAttribute("aria-expanded", "false");
        if (other.nextElementSibling) {
          other.nextElementSibling.hidden = true;
        }
      });

      if (!expanded && panel) {
        trigger.setAttribute("aria-expanded", "true");
        panel.hidden = false;
      }
    });
  });

  // Contact form summary generator (no backend required)
  const contactForm = document.getElementById("contact-form");
  const feedback = document.getElementById("form-feedback");

  if (contactForm && feedback) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = contactForm.name.value.trim();
      const phone = contactForm.phone.value.trim();
      const service = contactForm.service.value;
      const location = contactForm.location.value.trim() || "nie podano";
      const message = contactForm.message.value.trim();

      if (!name || !phone || !message) {
        feedback.hidden = false;
        feedback.classList.add("is-error");
        feedback.textContent = "Uzupełnij imię i nazwisko, numer telefonu oraz krótki opis inwestycji.";
        return;
      }

      feedback.hidden = false;
      feedback.classList.remove("is-error");

      const summaryText = [
        `Zgłoszenie dla HOME PROJEKT Anita Uchnast-Klimczyk`,
        `Imię i nazwisko: ${name}`,
        `Telefon: ${phone}`,
        `Usługa: ${service}`,
        `Miejscowość: ${location}`,
        `Opis: ${message}`
      ].join("\n");

      feedback.innerHTML = "";
      const infoParagraph = document.createElement("p");
      infoParagraph.style.margin = "0";
      infoParagraph.innerHTML =
        `Przygotowano treść zgłoszenia dla <strong>${escapeHtml(name)}</strong> (${escapeHtml(service)}). ` +
        `Zadzwoń bezpośrednio pod <a href="tel:+48602847698" style="text-decoration:underline;font-weight:600;">+48 602 847 698</a> ` +
        `lub skopiuj podsumowanie poniżej.`;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-outline copy-summary-btn";
      copyBtn.textContent = "Kopiuj treść zgłoszenia";

      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(summaryText);
          copyBtn.textContent = "Skopiowano do schowka";
        } catch {
          copyBtn.textContent = "Skopiuj ręcznie z formularza";
        }
      });

      feedback.appendChild(infoParagraph);
      feedback.appendChild(copyBtn);
    });
  }

  // Dynamic footer year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
});

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

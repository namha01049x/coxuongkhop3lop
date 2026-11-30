/* ==========================================================================
   Cơ Xương Khớp 3 Lớp (coxuongkhop3lop.com)
   Hero 3D Tilt + Reading Progress Bar + Interactive Self-Check + Form -> Zalo
   ========================================================================== */

(function () {
  const ZALO_PHONE = "0981501865";

  /* 0. Subtle 3D Perspective Tilt on Hero Showcase */
  const heroShowcase = document.getElementById("heroShowcase");
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (heroShowcase && !prefersReduced && window.matchMedia("(pointer: fine)").matches) {
    heroShowcase.addEventListener("mousemove", function (e) {
      const rect = heroShowcase.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      heroShowcase.style.transform =
        "rotateY(" + (x * 6).toFixed(2) + "deg) rotateX(" + (-y * 6).toFixed(2) + "deg)";
    });
    heroShowcase.addEventListener("mouseleave", function () {
      heroShowcase.style.transform = "rotateY(0deg) rotateX(0deg)";
    });
  }

  /* 1. Top Reading Progress Bar */
  const progressBar = document.getElementById("scrollProgress");
  if (progressBar) {
    let ticking = false;
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          requestAnimationFrame(function () {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
            progressBar.style.width = pct.toFixed(1) + "%";
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  /* 2. Gentle Section Reveals */
  const revealItems = document.querySelectorAll(".reveal");
  if (revealItems.length > 0 && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add("in");
    });
  }

  /* 3. Interactive Self-Check Tabs + Sync to Lead Form & Zalo CTA */
  const tabs = document.querySelectorAll("[role='tab']");
  const panels = document.querySelectorAll("[role='tabpanel']");
  const issueSelect = document.getElementById("customerIssue");
  const quizZaloBtn = document.getElementById("quizZaloBtn");
  const quizToFormBtn = document.getElementById("quizToFormBtn");

  const TAB_ISSUE_MAP = {
    "q-tab-1": "Đau âm ỉ thắt lưng dưới / cổ vai gáy tuổi 35+",
    "q-tab-2": "Muốn bổ sung canxi êm bụng, không nóng táo",
    "q-tab-3": "Khô khớp / tràn dịch khớp gối cần thực đơn ăn kiêng",
    "q-tab-4": "Tìm giải pháp dinh dưỡng chính hãng cho bố mẹ"
  };

  function syncQuizSelection(selectedTab) {
    const mappedIssue = TAB_ISSUE_MAP[selectedTab.id];
    if (!mappedIssue) return;
    if (issueSelect) {
      issueSelect.value = mappedIssue;
    }
    if (quizZaloBtn) {
      const text =
        "Chào Cơ Xương Khớp 3 Lớp, mình đang quan tâm: " +
        mappedIssue +
        ". Nhờ gửi giúp mình tài liệu hướng dẫn và tư vấn 1-1 nhé.";
      quizZaloBtn.href = "https://zalo.me/" + ZALO_PHONE + "?text=" + encodeURIComponent(text);
    }
  }

  function activateTab(selectedTab) {
    tabs.forEach(function (tab) {
      const isSelected = tab === selectedTab;
      tab.setAttribute("aria-selected", isSelected ? "true" : "false");
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
    });

    panels.forEach(function (panel) {
      const targetId = selectedTab.getAttribute("aria-controls");
      if (panel.id === targetId) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "");
      }
    });

    syncQuizSelection(selectedTab);
  }

  if (quizToFormBtn) {
    quizToFormBtn.addEventListener("click", function () {
      const nameField = document.getElementById("customerName");
      if (nameField) {
        setTimeout(function () {
          nameField.focus({ preventScroll: true });
        }, 350);
      }
    });
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      activateTab(tab);
    });
    tab.addEventListener("keydown", function (event) {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (nextIndex !== null) {
        event.preventDefault();
        tabs[nextIndex].focus();
        activateTab(tabs[nextIndex]);
      }
    });
  });

  /* 4. Accessible Lead Form -> Zalo Handoff */
  const form = document.getElementById("consultForm");
  const statusBox = document.getElementById("formStatus");

  if (!form || !statusBox) return;

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const nameInput = document.getElementById("customerName");
    const phoneInput = document.getElementById("customerPhone");
    const issueInput = document.getElementById("customerIssue");

    const name = nameInput ? nameInput.value.trim() : "";
    const phone = phoneInput ? phoneInput.value.trim().replace(/\s+/g, "") : "";
    const issue = issueInput ? issueInput.value : "";

    if (nameInput) nameInput.setAttribute("aria-invalid", !name ? "true" : "false");
    if (phoneInput) phoneInput.setAttribute("aria-invalid", phone.length < 9 ? "true" : "false");

    if (!name || phone.length < 9) {
      statusBox.className = "form-status is-error";
      statusBox.setAttribute("role", "alert");
      statusBox.textContent =
        "Chị hoặc cô/chú vui lòng điền tên và số điện thoại hợp lệ để chuyên viên liên hệ nhé.";
      if (!name && nameInput) nameInput.focus();
      else if (phoneInput) phoneInput.focus();
      return;
    }

    const message =
      "Chào Cơ Xương Khớp 3 Lớp, mình tên là " +
      name +
      " (SĐT: " +
      phone +
      "). Mình đang quan tâm vấn đề: " +
      issue +
      ". Nhờ tư vấn lộ trình 1-1 và gửi quà tặng giúp mình.";

    const zaloUrl =
      (window.__cxkAffiliateZalo || "https://zalo.me/" + ZALO_PHONE) +
      "?text=" +
      encodeURIComponent(message);

    // Ghi nhận khóa SĐT 90 ngày trên Server D1 (nếu Worker đang chạy)
    fetch("/api/affiliate/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name,
        phone: phone,
        issue: issue,
        ref: localStorage.getItem("cxk_ref_code") || "",
        visitor_token: localStorage.getItem("cxk_ref_vid") || ""
      })
    }).catch(function () {});

    statusBox.className = "form-status is-visible";
    statusBox.setAttribute("role", "status");
    statusBox.innerHTML =
      "Đã ghi nhận thông tin của <strong>" +
      escapeHtml(name) +
      "</strong>. Nếu trình duyệt chưa tự mở Zalo (" +
      ZALO_PHONE +
      "), bạn bấm trực tiếp nút bên dưới:<br><a class='btn btn-zalo btn-full' style='margin-top:10px;' href='" +
      zaloUrl +
      "' target='_blank' rel='noopener noreferrer'>Mở Zalo nhận tài liệu ngay</a>";

    window.open(zaloUrl, "_blank", "noopener,noreferrer");
    form.reset();
    if (nameInput) nameInput.setAttribute("aria-invalid", "false");
    if (phoneInput) phoneInput.setAttribute("aria-invalid", "false");
  });

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, function (match) {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return map[match];
    });
  }

  // Khóa Affiliate 90 ngày & định tuyến nút Zalo về đúng thành viên ?ref=
  (function initAffiliateLock() {
    const params = new URLSearchParams(window.location.search);
    const refParam = (params.get("ref") || "").trim().toUpperCase();
    const savedRef = localStorage.getItem("cxk_ref_code") || "";
    const refToSend = savedRef || refParam; // First-Click Lock

    if (!refToSend && !localStorage.getItem("cxk_ref_vid")) return;

    fetch("/api/affiliate/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ref: refToSend,
        visitor_token: localStorage.getItem("cxk_ref_vid") || ""
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok) return;
        if (data.visitor_token) localStorage.setItem("cxk_ref_vid", data.visitor_token);
        if (data.locked && data.owner_code && data.owner_code !== "SYSTEM_POOL") {
          localStorage.setItem("cxk_ref_code", data.owner_code);
        }
        if (data.zalo_url && data.zalo_url.indexOf("https://zalo.me/") === 0) {
          window.__cxkAffiliateZalo = data.zalo_url.split("?")[0];
          document.querySelectorAll('a[href*="zalo.me/"]').forEach(function (a) {
            const qIdx = a.href.indexOf("?");
            a.href = window.__cxkAffiliateZalo + (qIdx >= 0 ? a.href.slice(qIdx) : "");
          });
        }
      })
      .catch(function () {});
  })();
})();

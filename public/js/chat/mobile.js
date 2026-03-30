(function () {
  const setupMobile = () => {
    const body = document.body;
    const isMobile = () => window.matchMedia("(max-width: 900px)").matches;
    const openChat = () => {
      if (isMobile()) body.classList.add("chat-open");
    };
    const closeChat = () => body.classList.remove("chat-open");

    const list = document.querySelector(".chat-list");
    if (list) {
      list.addEventListener("click", (e) => {
        const item = e.target.closest(".chat-item");
        if (item) openChat();
      });
    }

    const backBtn = document.getElementById("backToList");
    if (backBtn) {
      backBtn.addEventListener("click", (e) => {
        e.preventDefault();
        closeChat();
        document.dispatchEvent(new CustomEvent("chat:closed"));
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeChat();
        document.dispatchEvent(new CustomEvent("chat:closed"));
      }
    });

    window.addEventListener("resize", () => {
      if (!isMobile()) body.classList.remove("chat-open");
    });
  };

  window.ChatMobile = { setupMobile };
})();

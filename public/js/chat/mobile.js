(function () {
  const setupMobile = () => {
    const body = document.body;
    const isMobile = () => window.matchMedia("(max-width: 900px)").matches;
    const openChat = () => {
      if (isMobile()) body.classList.add("chat-open");
    };
    const closeChat = () => body.classList.remove("chat-open");

    document.querySelectorAll(".chat-item").forEach((item) => {
      item.addEventListener("click", openChat);
    });

    const backBtn = document.getElementById("backToList");
    if (backBtn) {
      backBtn.addEventListener("click", (e) => {
        e.preventDefault();
        closeChat();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeChat();
    });

    window.addEventListener("resize", () => {
      if (!isMobile()) body.classList.remove("chat-open");
    });
  };

  window.ChatMobile = { setupMobile };
})();

(function () {
  const formatTimeOnly = (date) =>
    new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  const formatFullDate = (date) =>
    new Date(date).toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const formatTimeAgo = (timestamp) => {
    const now = Date.now();
    const past = new Date(timestamp).getTime();
    const diffMs = now - past;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);

    if (diffMin < 1) return "Last seen just now";
    if (diffMin < 60) return `Last seen ${diffMin} min ago`;

    const sameDay = new Date(now).toDateString() === new Date(past).toDateString();
    if (sameDay) {
      return `Last seen at ${new Date(past).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
    }

    return `Last seen on ${new Date(past).toLocaleDateString()}`;
  };

  const escapeHtml = (str) => {
    if (!str) return "";
    return String(str).replace(
      /[&<>"']/g,
      (s) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[s],
    );
  };

  window.ChatUtils = {
    formatTimeOnly,
    formatFullDate,
    formatTimeAgo,
    escapeHtml,
  };
})();

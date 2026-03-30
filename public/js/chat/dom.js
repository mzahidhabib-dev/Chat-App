(function () {
  const $ = (sel) => document.querySelector(sel);

  const dom = {
    headerLeft: document.querySelector(".header-left"),
    headerRight: document.querySelector(".header-right"),
    lastSeenEl: $("#lastSeenStatus"),
    nameEl: $("#receiver-name"),
    imgEl: $("#receiver-img"),
    statusDot: document.getElementById("status-dot"),
    blockBtn: $("#blockButton"),
    clearChatBtn: $("#clearChatBtn"),
    chatContainer: $(".chat-messages"),
    messageInput: $("#messageInput"),
    sendButton: $("#sendButton"),
    blockedNotice: $("#blockedNotice"),
    blockStatusText: $("#blockStatusText"),
  };

  window.ChatDOM = dom;
})();

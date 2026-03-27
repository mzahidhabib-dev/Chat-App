(function () {
  const params = new URLSearchParams(window.location.search);

  const state = {
    cursor: null,
    hasMore: true,
    isLoading: false,
    senderId: params.get("senderId"),
    receiverId: params.get("receiverId"),
    isReceiverOnline: false,
    youBlockedReceiver: false,
    isBlockedByReceiver: false,
  };

  window.ChatState = state;
})();

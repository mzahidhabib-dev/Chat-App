(function () {
  const state = {
    cursor: null,
    hasMore: true,
    isLoading: false,
    senderId: null,
    receiverId: null,
    isReceiverOnline: false,
    youBlockedReceiver: false,
    isBlockedByReceiver: false,
  };

  window.ChatState = state;
})();

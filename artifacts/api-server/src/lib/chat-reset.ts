import { db, chatMessagesTable } from "@workspace/db";

export function scheduleChatReset(): void {
  const checkAndReset = () => {
    const now = new Date();
    const jakartaOffset = 7 * 60;
    const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    const jakartaMinutes = (utcMinutes + jakartaOffset) % (24 * 60);

    if (jakartaMinutes >= 0 && jakartaMinutes < 1) {
      db.delete(chatMessagesTable)
        .then(() => {
          console.log("[ChatReset] Chat messages cleared at 00:00 WIB");
        })
        .catch((err) => {
          console.error("[ChatReset] Failed to clear chat:", err);
        });
    }
  };

  setInterval(checkAndReset, 60 * 1000);
  console.log("[ChatReset] Chat auto-reset scheduled for 00:00 WIB");
}

import preact from "@preact/preset-vite";
import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  outDir: "build",
  vite: () => ({ plugins: [preact()] }),
  manifest: {
    name: "SGS QuickSync",
    description: "วางคะแนนทั้งห้องจาก Excel หรือ Google Sheets ลงตาราง SGS จับคู่ด้วยเลขประจำตัว ตรวจก่อนกรอก และไม่ส่งข้อมูลออกจากเครื่อง",
    minimum_chrome_version: "116",
    permissions: ["activeTab", "clipboardRead", "scripting", "sidePanel", "storage"],
    // Works like a click on the icon. The teacher can change it in Chrome.
    commands: { _execute_action: { suggested_key: { default: "Alt+Shift+S" } } },
    action: { default_title: "SGS QuickSync" },
  },
});

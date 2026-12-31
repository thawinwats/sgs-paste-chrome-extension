import { Panel } from "../../ui/panel";
import { start } from "../../ui/start";

start(<Panel layout="panel" />);
// Another layout was chosen, so this one gives the space back.
chrome.storage.local.onChanged.addListener(({ layout }) => {
  if (layout && layout.newValue !== "panel") window.close();
});

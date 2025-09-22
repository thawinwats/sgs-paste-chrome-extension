import { useState } from "react";
import "./App.css";
import { pasteDataToSGS } from "./utils/pasteDataToSGS";

function App() {
	const [clipboardData, setClipboardData] = useState<string>("");

	const handlePaste = async () => {
		try {
			const text = await navigator.clipboard.readText();
			setClipboardData(text);

			chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
				if (tabs[0].id) {
					chrome.scripting.executeScript({
						target: { tabId: tabs[0].id },
						func: pasteDataToSGS,
						args: [text],
					});
				}
			});
		} catch (err) {
			console.error("Failed to read clipboard: ", err);
		}
	};

	return (
		<div>
			<h3>SGS Copy-Paste Automation</h3>
			<button type="button" onClick={handlePaste}>
				Paste Clipboard Data to SGS
			</button>
			<p>{clipboardData}</p>
		</div>
	);
}

export default App;

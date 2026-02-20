import { useState, useEffect } from "react";
import "./App.css";
import { runPasteInPage } from "./utils/pasteDataToSGS";
import { findCurrent } from "./utils/findCurrent";
import { FEATURES, getFeatureIds, type FeatureKey } from "./constant";

function App() {
	const [clipboardData, setClipboardData] = useState<string>("");
	const [currentTab, setCurrentTab] = useState<FeatureKey | null>(null);

	const featureIds = getFeatureIds();

	// Fetch the current tab when component mounts
	useEffect(() => {
		const fetchCurrentTab = async () => {
			try {
				chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
					if (tabs[0]?.id) {
						chrome.scripting.executeScript(
							{
								target: { tabId: tabs[0].id },
								func: findCurrent,
								args: [FEATURES],
							},
							(results) => {
								if (results && results[0]?.result) {
									setCurrentTab(results[0].result as FeatureKey);
								}
							}
						);
					}
				});
			} catch (err) {
				console.error("Failed to find current tab: ", err);
			}
		};

		fetchCurrentTab();
	}, []);

	const handlePaste = async () => {
		if (!currentTab) {
			console.error("No active tab detected. Please ensure you're on an SGS page.");
			return;
		}

		try {
			const text = await navigator.clipboard.readText();
			setClipboardData(text);

			// Get the table ID from FEATURES using the current tab key
			const tableId = FEATURES[currentTab].id;
			console.log(`🚀 ~ handlePaste ~ currentTab:`, currentTab)
			console.log(`🚀 ~ handlePaste ~ tableId:`, tableId)

			chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
				if (tabs[0].id) {
					chrome.scripting.executeScript({
						target: { tabId: tabs[0].id },
						func: runPasteInPage,
						args: [tableId, featureIds, text],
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
			<div>
				<strong>Current Tab:</strong> {currentTab ? FEATURES?.[currentTab].name : "No active tab found"}
			</div>
			<button type="button" onClick={handlePaste}>
				Paste Clipboard Data to SGS
			</button>
			<p>{clipboardData}</p>
		</div>
	);
}

export default App;

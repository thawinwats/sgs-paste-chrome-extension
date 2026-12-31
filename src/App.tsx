import { useState } from "react";
import "./App.css";
import { type PasteResult, pasteDataToSGS } from "./utils/pasteDataToSGS";

type Message = { kind: "ok" | "warn" | "error"; text: string };

function messageFor(result: PasteResult): Message {
	switch (result.status) {
		case "pasted": {
			const count = Math.min(result.students, result.rows);
			const done = `วางลงช่อง ${result.column} แล้ว ${count} คน`;
			return result.students === result.rows
				? { kind: "ok", text: `${done} ตรวจคะแนนใน SGS อีกครั้ง` }
				: {
						kind: "warn",
						text: `${done} แต่คัดลอกมา ${result.rows} แถว และหน้านี้มีนักเรียน ${result.students} คน ตรวจว่าคะแนนตรงคน`,
					};
		}
		case "not-sgs":
			return {
				kind: "error",
				text: "ไม่พบตารางคะแนน เปิดหน้ากรอกคะแนนใน SGS ก่อน",
			};
		case "empty":
			return {
				kind: "error",
				text: "ยังไม่ได้คัดลอกคะแนน คัดลอกจาก Excel หรือ Google Sheets ก่อน",
			};
		case "no-column":
			return {
				kind: "error",
				text: "ยังไม่ได้เลือกช่อง ติ๊กหัวช่องที่จะใส่คะแนนก่อน",
			};
		case "columns":
			return {
				kind: "error",
				text: `ติ๊กไว้ ${result.ticked} ช่อง แต่คัดลอกมา ${result.copied} ช่อง ต้องเท่ากัน`,
			};
		case "over":
			return {
				kind: "error",
				text: `ยังไม่ได้วาง แถวที่ ${result.row} ได้ ${result.score} เกินคะแนนเต็ม ${result.max} ของช่อง ${result.column}`,
			};
	}
}

async function pasteIntoPage(): Promise<Message> {
	let text: string;
	try {
		text = await navigator.clipboard.readText();
	} catch {
		return { kind: "error", text: "อ่านคะแนนที่คัดลอกไว้ไม่ได้ ลองกดอีกครั้ง" };
	}
	try {
		const [tab] = await chrome.tabs.query({
			active: true,
			currentWindow: true,
		});
		const [frame] = await chrome.scripting.executeScript({
			target: { tabId: tab.id ?? 0 },
			func: pasteDataToSGS,
			args: [text],
		});
		return messageFor(frame.result ?? { status: "not-sgs" });
	} catch {
		// Chrome does not let an extension into its own pages, such as a new tab.
		return messageFor({ status: "not-sgs" });
	}
}

function App() {
	const [message, setMessage] = useState<Message | null>(null);

	return (
		<main>
			<h1>วางคะแนนลง SGS</h1>
			<p>คัดลอกคะแนน แล้วติ๊กหัวช่องใน SGS ที่จะใส่</p>
			<button
				type="button"
				onClick={async () => setMessage(await pasteIntoPage())}
			>
				วางคะแนน
			</button>
			<output className={message?.kind}>{message?.text}</output>
		</main>
	);
}

export default App;

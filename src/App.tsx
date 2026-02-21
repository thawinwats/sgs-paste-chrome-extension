import { useState, useEffect } from "react";
import { runPasteInPage } from "./utils/pasteDataToSGS";
import { findCurrent } from "./utils/findCurrent";
import { FEATURES, getFeatureIds, type FeatureKey } from "./constant";
import {
	AlertCircle,
	CheckCircle2,
	CircleAlert,
	ClipboardPaste,
	MonitorCheck,
	Sparkles,
	Zap,
} from "lucide-react";

function App() {
	const [isSuccess, setIsSuccess] = useState<boolean>(false);
	const [currentTab, setCurrentTab] = useState<FeatureKey | null>(null);
	const [version, setVersion] = useState<string>("");

	const featureIds = getFeatureIds();

	// Get version from manifest
	useEffect(() => {
		try {
			if (
				typeof chrome !== "undefined" &&
				chrome.runtime &&
				chrome.runtime.getManifest
			) {
				const manifest = chrome.runtime.getManifest();
				setVersion(manifest.version || "");
			}
		} catch (err) {
			console.error("Failed to get manifest version: ", err);
		}
	}, []);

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
								if (results?.[0]?.result) {
									setCurrentTab(results[0].result as FeatureKey);
								}
							},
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
			console.error(
				"No active tab detected. Please ensure you're on an SGS page.",
			);
			return;
		}

		try {
			const text = await navigator.clipboard.readText();
			// setClipboardData(text);

			// Get the table ID from FEATURES using the current tab key
			const tableId = FEATURES[currentTab].id;

			chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
				if (tabs[0].id) {
					chrome.scripting.executeScript(
						{
							target: { tabId: tabs[0].id },
							func: runPasteInPage,
							args: [tableId, featureIds, text],
						},
						(results) => {
							if (results?.[0]?.result) {
								setIsSuccess(results[0].result as boolean);
								// Reset success state after 3 seconds
								setTimeout(() => setIsSuccess(false), 3000);
							} else {
								setIsSuccess(false);
							}
						},
					);
				}
			});
		} catch (err) {
			console.error("Failed to read clipboard: ", err);
		}
	};

	return (
		<div className="w-96 min-h-[380px] bg-slate-50 flex flex-col font-sans shadow-lg overflow-hidden border border-slate-200">
			{/* Header Section */}
			<div className="bg-white border-b border-slate-100 p-5">
				<div className="flex items-center gap-3">
					<div className="bg-linear-to-br from-blue-600 to-indigo-700 p-2 rounded-xl shadow">
						<Zap className="text-white w-6 h-6" fill="currentColor" />
					</div>
					<div>
						<h1 className="text-xl font-extrabold text-slate-800 leading-none">
							SGS QuickSync
						</h1>
						<p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-bold italic">
							{version
								? `EXTENSION VERSION ${version}`
								: "EXTENSION VERSION N/A"}
						</p>
					</div>
				</div>
			</div>

			{/* Main Content Area */}
			<div className="p-5 flex flex-col grow">
				{/* Connection Status Card */}
				<div
					className={`p-4 rounded-2xl mb-4 border transition-all duration-300 ${
						currentTab
							? "bg-white border-blue-100 shadow-xs"
							: "bg-red-50 border-red-100"
					}`}
				>
					<div className="flex justify-between items-start mb-2">
						<span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
							สถานะการตรวจพบหน้าเว็บ
						</span>
						<div
							className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full ${
								currentTab
									? "bg-green-100 text-green-700"
									: "bg-red-100 text-red-700"
							}`}
						>
							<div
								className={`w-1.5 h-1.5 rounded-full ${currentTab ? "bg-green-500 animate-pulse" : "bg-red-500"}`}
							/>
							<span className="text-[10px] font-bold">
								{currentTab ? "เชื่อมต่อแล้ว" : "ไม่พบหน้า SGS"}
							</span>
						</div>
					</div>

					<div className="flex items-center gap-2">
						{currentTab ? (
							<MonitorCheck className={"size-4 text-blue-500"} />
						) : (
							<CircleAlert className="size-4 text-red-400" />
						)}
						<h2
							className={`text-base font-bold ${currentTab ? "text-slate-700" : "text-red-600"}`}
						>
							{currentTab ? FEATURES[currentTab].name : "กรุณาเปิดหน้าบันทึกข้อมูล"}
						</h2>
					</div>
				</div>

				{/* Dynamic Instruction Context */}
				<div className="grow">
					{currentTab === "transcript" ? (
						<div className="bg-amber-50 rounded-xl p-4 border border-l-4 border-amber-400 mb-4 animate-in fade-in slide-in-from-top-2">
							<div className="flex gap-3 text-amber-900">
								<AlertCircle className="w-5 h-5 shrink-0" />
								<div>
									<h4 className="text-xs font-bold mb-1">ขั้นตอนสำคัญ:</h4>
									<p className="text-[11px] leading-relaxed opacity-90">
										โปรด{" "}
										<span className="underline font-bold">ติ๊กเลือก Checkbox</span>{" "}
										ที่หัวตารางให้ตรงกับจำนวนคอลัมน์ที่ Copy มาก่อนกดปุ่ม Sync
									</p>
								</div>
							</div>
						</div>
					) : currentTab ? (
						<div className="bg-blue-50 rounded-xl p-4 border border-l-4 border-blue-400 mb-4 animate-in fade-in slide-in-from-top-2">
							<div className="flex gap-3 text-blue-900">
								<Sparkles className="w-5 h-5 shrink-0" />
								<div>
									<h4 className="text-xs font-bold mb-1">โหมดการวางอัตโนมัติ:</h4>
									<p className="text-[11px] leading-relaxed opacity-90">
										ระบบจะวางข้อมูลลงตามช่องที่ตรวจพบในหน้าเว็บโดยอัตโนมัติตามลำดับแถวและคอลัมน์
									</p>
								</div>
							</div>
						</div>
					) : (
						<div className="bg-slate-100 rounded-xl p-6 text-center border-2 border-dashed border-slate-200">
							<p className="text-xs text-slate-500 italic">
								โปรดเข้าสู่ระบบ SGS และเปิดหน้าบันทึกคะแนน
							</p>
						</div>
					)}
				</div>

				{/* Action Button Container */}
				<div className="mt-6 space-y-3">
					<button
						type="button"
						disabled={!currentTab}
						onClick={handlePaste}
						className={`group relative w-full overflow-hidden rounded-2xl py-4 transition-all duration-300 shadow-md active:scale-95 ${
							currentTab
								? "bg-blue-600 hover:bg-indigo-700 text-white cursor-pointer"
								: "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
						}`}
					>
						<div className="flex items-center justify-center gap-2 font-bold relative z-10">
							{isSuccess ? (
								<>
									<CheckCircle2 className="w-5 h-5 animate-bounce" />
									<span>Sync ข้อมูลสำเร็จ!</span>
								</>
							) : (
								<>
									<ClipboardPaste className="w-5 h-5 group-hover:scale-110 transition-transform" />
									<span>เริ่ม Sync ข้อมูลเข้า SGS</span>
								</>
							)}
						</div>
						{currentTab && (
							<div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity" />
						)}
					</button>

					<div className="flex justify-between items-center px-1">
						<span className="text-[9px] text-slate-400 font-medium italic">
							รองรับ Excel & Google Sheets
						</span>
						{/* <a href="#" className="flex items-center gap-1 text-[9px] text-blue-500 font-bold hover:underline">
               คู่มือการใช้งาน <ExternalLink className="w-2 h-2" />
             </a> */}
					</div>
				</div>
			</div>
		</div>
	);
}

export default App;

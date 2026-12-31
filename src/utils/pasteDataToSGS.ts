/** What happened, for the popup to say. Nothing is written unless `status` is "pasted". */
export type PasteResult =
	| { status: "pasted"; students: number; rows: number; column: string }
	| { status: "not-sgs" }
	| { status: "empty" }
	| { status: "no-column" }
	| { status: "columns"; ticked: number; copied: number }
	| { status: "over"; row: number; score: string; max: number; column: string };

// This function is injected into the SGS page, so it can use nothing from outside itself.
export function pasteDataToSGS(clipboardText: string): PasteResult {
	const region = document.getElementById(
		"ctl00_PageContent_TblTranscriptsTableControlCollapsibleRegion",
	);
	const header = region?.querySelector("tr.tch");
	if (!header?.parentElement) return { status: "not-sgs" };

	// Blank lines between students are kept: they are students without a score.
	const text = clipboardText.replace(/\r/g, "").replace(/\n$/, "");
	if (!text.trim()) return { status: "empty" };
	const data = text.split("\n").map((row) => row.split("\t"));

	const ticked = Array.from(header.children).flatMap((cell, index) => {
		const box = cell.querySelector<HTMLInputElement>('input[type="checkbox"]');
		const name = cell.querySelector("a")?.innerText.trim();
		if (!box?.checked || !name) return [];
		// The full score is written under the column's name; 0 or nothing means it has none.
		const max = Number(cell.textContent?.replace(name, "").trim() || 0);
		return [{ index, name, max: Number.isFinite(max) ? max : 0 }];
	});
	if (!ticked.length) return { status: "no-column" };
	const copied = Math.max(...data.map((row) => row.length));
	if (ticked.length !== copied)
		return { status: "columns", ticked: ticked.length, copied };

	const students = Array.from(header.parentElement.children).filter(
		(row) =>
			!row.classList.contains("tch") &&
			row.children[ticked[0].index]?.querySelector('input[type="text"]'),
	);
	const rows = Math.min(students.length, data.length);

	// Check everything before writing anything.
	for (let i = 0; i < rows; i++) {
		for (const [at, { max, name }] of ticked.entries()) {
			const score = (data[i][at] ?? "").trim();
			if (max > 0 && score && Number(score) > max)
				return { status: "over", row: i + 1, score, max, column: name };
		}
	}

	for (let i = 0; i < rows; i++) {
		for (const [at, { index }] of ticked.entries()) {
			const fields =
				students[i].children[index].querySelectorAll<HTMLInputElement>(
					'input[type="text"]',
				);
			for (const field of fields) field.value = (data[i][at] ?? "").trim();
		}
	}
	return {
		status: "pasted",
		students: students.length,
		rows: data.length,
		column: ticked.map((column) => column.name).join(", "),
	};
}

/**
 * Self-contained function for chrome.scripting.executeScript.
 * Chrome serializes only the function body, so the tab has no access to FEATURES
 * or module scope. All needed data (feature ids) must be passed as args.
 */
export function runPasteInPage(
  id: string,
  featureIds: Record<string, string>,
  clipboardText: string,
): boolean {
  function pasteTranscript(id: string, clipboardText: string): boolean {
    const dataRows = clipboardText.split("\n").map((row) => row.split("\t"));

    const transcriptsTable = document.getElementById(id);

    if (!transcriptsTable) return false;

    const table = transcriptsTable.querySelectorAll("tr.tch")[0].parentElement;

    if (!table) return false;

    const allRows = table.children;

    const headers: Element[] = [];
    const otherRows: Element[] = [];

    for (const row of allRows) {
      if (row.classList.contains("tch")) {
        headers.push(row);
      } else {
        otherRows.push(row);
      }
    }

    const checkedHeader = Array.from(headers[0].children)
      .map((item, index) => {
        const checkbox = item.querySelector('input[type="checkbox"]');
        if (checkbox && (checkbox as HTMLInputElement).checked) {
          const columnHeader = item.querySelector("a")?.innerText.trim();
          if (columnHeader) {
            return { position: index, column: columnHeader };
          }
        }
        return null;
      })
      .filter((item): item is { position: number; column: string } => item !== null);

    if (checkedHeader.length !== dataRows[0].length) {
      console.error(
        "The number of checked columns does not match the number of data rows.",
      );
      return false;
    }

    for (let i = 0; i < Math.min(otherRows.length, dataRows.length); i++) {
      const row = otherRows[i];
      const values = dataRows[i];

      checkedHeader.forEach((checkedColumn, index) => {
        const columnElement =
          row.querySelectorAll("td.ttc")[checkedColumn.position - 1];

        const fields = columnElement.querySelectorAll<HTMLInputElement>("input");

        for (const field of fields) {
          field.value = values[index];
        }
      });
    }
    return true;
  }

	function pasteCoreValues(id: string, clipboardText: string): boolean {
		// Parse clipboard into 2D array (strings)
		const data = clipboardText
			.trim()
			.split("\n")
			.map((row) =>
				row
					.trim()
					// Support tab- or comma-separated values
					.split(/\t|,/)
					.map((cell) => cell.trim()),
			);


		const tableRoot = document.getElementById(id);
		if (!tableRoot) return false;

		// Find the first input to infer the ID pattern, e.g.
		// ctl00_PageContent_TblTranscriptsQTableControlRepeater_ctl00_Q1
		const firstInput = tableRoot.querySelector<HTMLInputElement>(
			"input[id*='TblTranscriptsQTableControlRepeater'][id$='_Q1']",
		);

		if (!firstInput) return false;

		const [prefix] = firstInput.id.split("_ctl");
		const baseIdPrefix = prefix; // "ctl00_PageContent_TblTranscriptsQTableControlRepeater"

		data.forEach((rowData, rowIndex) => {
			rowData.forEach((value, colIndex) => {
				// Build the expected SGS input id, starting at ctl00_..._Q1
				const rowPart = rowIndex.toString().padStart(2, "0");
				const colPart = colIndex + 1; // Q1, Q2, Q3, ...
				const inputId = `${baseIdPrefix}_ctl${rowPart}_Q${colPart}`;

				const input = document.getElementById(inputId) as HTMLInputElement | null;
				if (!input) return;

				input.value = String(value);
				input.dispatchEvent(new Event("change", { bubbles: true }));
			});
		});
		return true;
	}

	function pasteLiteracy(id: string, clipboardText: string): boolean {
		// Parse clipboard into 2D array (strings)
		const data = clipboardText
			.trim()
			.split("\n")
			.map((row) =>
				row
					.trim()
					// Support tab- or comma-separated values
					.split(/\t|,/)
					.map((cell) => cell.trim()),
			);


		const tableRoot = document.getElementById(id);
		if (!tableRoot) return false;

		// Find the first input to infer the ID pattern, e.g.
		// ctl00_PageContent_TblTranscriptsLTableControlRepeater_ctl00_L1
		const firstInput = tableRoot.querySelector<HTMLInputElement>(
			"input[id*='TblTranscriptsLTableControlRepeater'][id$='_L1']",
		);

		if (!firstInput) return false;

		const [prefix] = firstInput.id.split("_ctl");
		const baseIdPrefix = prefix; // "ctl00_PageContent_TblTranscriptsLTableControlRepeater"

		data.forEach((rowData, rowIndex) => {
			rowData.forEach((value, colIndex) => {
				// Build the expected SGS input id, starting at ctl00_..._L1
				const rowPart = rowIndex.toString().padStart(2, "0");
				const colPart = colIndex + 1; // L1, L2, L3, ...
				const inputId = `${baseIdPrefix}_ctl${rowPart}_L${colPart}`;

				const input = document.getElementById(inputId) as HTMLInputElement | null;
				if (!input) return;

				input.value = String(value);
				input.dispatchEvent(new Event("change", { bubbles: true }));
			});
		});
		return true;
	}

  const handlers: Record<string, (id: string, clipboardText: string) => boolean> = {
    [featureIds.transcript]: pasteTranscript,
    [featureIds.coreValues]: pasteCoreValues,
    [featureIds.literacy]: pasteLiteracy,
  };

  const handler = handlers[id];
  if (handler) {
    return handler(id, clipboardText);
  }
  return false;
}

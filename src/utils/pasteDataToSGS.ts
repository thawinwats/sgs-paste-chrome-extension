// This function will be injected into the SGS page to fill the form
export function pasteDataToSGS(clipboardText: string): void {
	const dataRows = clipboardText.split("\n").map((row) => row.split("\t"));

	const transcriptsTable = document.getElementById(
		"ctl00_PageContent_TblTranscriptsTableControlCollapsibleRegion",
	);

	if (!transcriptsTable) return;

	const table = transcriptsTable.querySelectorAll("tr.tch")[0].parentElement;

	if (!table) return;

	// Select all 'tr' elements inside the table (or tbody)
	const allRows = table.children;

	// Arrays to store rows with and without the 'tch' class
	const headers = [];
	const otherRows = [];

	// Loop through all rows and separate them based on the presence of the 'tch' class
	for (const row of allRows) {
		if (row.classList.contains("tch")) {
			headers.push(row); // Rows with 'tch' class
		} else {
			otherRows.push(row); // Rows without 'tch' class
		}
	}

	const checkedHeader = Array.from(headers[0].children)
		.map((item, index) => {
			const checkbox = item.querySelector('input[type="checkbox"]');
			if (checkbox && (checkbox as HTMLInputElement).checked) {
				// Return an object with position and column name if checked
				const columnHeader = item.querySelector("a")?.innerText.trim();
				if (columnHeader) {
					return { position: index, column: columnHeader };
				}
			}
			// Return null for unchecked columns or if columnHeader is null
			return null;
		})
		.filter((item) => item !== null);

	if (checkedHeader.length !== dataRows[0].length) {
		console.error(
			"The number of checked columns does not match the number of data rows.",
		);

		return;
	}

	for (let i = 0; i < Math.min(otherRows.length, dataRows.length); i++) {
		const row = otherRows[i];
		const values = dataRows[i];

		checkedHeader.forEach((checkedColumn, index) => {
			const columnElement =
				row.querySelectorAll("td.ttc")[checkedColumn.position - 1]; // Use checkedColumn.position

			const fields = columnElement.querySelectorAll<HTMLInputElement>("input"); // Select your form inputs

			for (const field of fields) {
				field.value = values[index];
			}
		});
	}
}

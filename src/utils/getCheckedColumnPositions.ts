export function getCheckedColumnPositions(): {
	position: number;
	column: string;
}[] {
	const headers = document.querySelectorAll("tr.tch th");

	// Use map to create an array of checked columns, then filter out the unchecked ones
	const checkedColumns = Array.from(headers)
		.map((header, index) => {
			const checkbox = header.querySelector('input[type="checkbox"]');
			// Return an object with position and column name if checked
			if (checkbox && (checkbox as HTMLInputElement).checked) {
				const columnHeader = header.querySelector("a")?.innerText.trim();
				if (columnHeader) {
					return { position: index + 1, column: columnHeader };
				}
			}
			// Return null for unchecked columns or if columnHeader is null
			return null;
		})
		.filter((item) => item !== null) as { position: number; column: string }[]; // Filter out null values

	if (!checkedColumns.length) {
		return [{ position: 0, column: "Not found" }];
	}

	return checkedColumns;
}

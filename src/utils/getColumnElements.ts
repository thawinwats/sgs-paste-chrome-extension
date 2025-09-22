export function getColumnElements(columnIndex: number): (HTMLElement | null)[] {
	// Select all rows in the tbody
	const rows = document.querySelectorAll("tr");

	// Initialize an array to store the column elements
	const columnElements: (HTMLElement | null)[] = Array.from(rows)
		.map((row) => {
			const columnElement = row.querySelectorAll("td.ttc")[columnIndex]; // Get the th at the specified index
			return columnElement ? (columnElement as HTMLElement) : null;
		})
		.filter(Boolean);

	return columnElements;
}

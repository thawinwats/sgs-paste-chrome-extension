console.log('Content script loaded.');

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'PASTE_CLIPBOARD') {
    const clipboardData: string = message.data;

    // Here, fill out the SGS form fields with the clipboard data
    const dataRows = clipboardData.split('\n').map(row => row.split('\t'));

    const fields = document.querySelectorAll<HTMLInputElement>('input'); // Adjust the selector to match the form
    dataRows[0].forEach((value, index) => {
      if (fields[index]) fields[index].value = value;
    });

    sendResponse({ status: 'success' });
  }
});

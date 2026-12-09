/** Saves a text as a file on the device: the browser downloads it under the given name. */
export function downloadTextFile(fileName: string, text: string, type = "application/json") {
  const urlApi = URL;
  const url = urlApi.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // The address stays valid for a moment, so the download can start before it is released.
  setTimeout(() => urlApi.revokeObjectURL(url), 1000);
}

function escapeCell(value: string) {
  let cell = value.replace(/\r?\n/g, " ");
  if (/^[=+\-@]/.test(cell)) cell = `'${cell}`;
  if (/[",]/.test(cell)) return `"${cell.replace(/"/g, '""')}"`;
  return cell;
}

export function toCsv(rows: string[][]) {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

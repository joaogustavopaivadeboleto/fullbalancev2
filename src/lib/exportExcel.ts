import writeExcelFile from "write-excel-file/universal";

export type SheetSpec = { name: string; rows: Record<string, unknown>[] };

const cellValue = (value: unknown): string | number | boolean | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean") return value;
  if (value == null) return null;
  // Nunca interpretar conteúdo importado pelo usuário como fórmula da planilha.
  return String(value);
};

export const exportSheets = async (fileName: string, sheets: SheetSpec[]): Promise<void> => {
  const blob = await writeExcelFile(sheets.map(({ name, rows }) => {
    const data = rows.length ? rows : [{ Aviso: "Sem dados" }];
    const headers = Object.keys(data[0]);
    return {
      sheet: name.slice(0, 31),
      data: [
        headers.map((header) => ({ value: header, fontWeight: "bold" as const })),
        ...data.map((row) => headers.map((header) => ({ value: cellValue(row[header]) }))),
      ],
      columns: headers.map((header) => ({
        width: Math.min(40, Math.max(10, data.reduce((n, row) => Math.max(n, String(row[header] ?? "").length), header.length) + 2)),
      })),
      stickyRowsCount: 1,
    };
  })).toBlob();

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const formatDateBR = (d: string | Date) =>
  new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

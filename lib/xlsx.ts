import "server-only";
import ExcelJS from "exceljs";

/** A spreadsheet download. Text that starts like a formula stays text, so a typed answer can never run in Excel. */
export async function xlsxResponse(name: string, sheetName: string, rows: (string | number | null)[][], rtl = false): Promise<Response> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet1", { views: [{ state: "frozen", ySplit: 1, rightToLeft: rtl }] });
  sheet.addRows(rows);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((c, i) => { c.width = i === 0 ? 40 : 18; });
  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(buffer as ArrayBuffer, {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="export.xlsx"; filename*=UTF-8''${encodeURIComponent(name)}.xlsx`,
      "cache-control": "private, no-store",
    },
  });
}

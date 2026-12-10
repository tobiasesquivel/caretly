using ClosedXML.Excel;

namespace Clinica.Infrastructure.Http;

public static class Excel
{
    public const string ContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    public static IResult File(string fileName, string sheet, IReadOnlyList<string> headers, IEnumerable<object?[]> rows)
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add(sheet.Length > 31 ? sheet[..31] : sheet);
        for (var column = 0; column < headers.Count; column++)
        {
            worksheet.Cell(1, column + 1).Value = headers[column];
        }

        var row = 2;
        foreach (var values in rows)
        {
            for (var column = 0; column < values.Length; column++)
            {
                worksheet.Cell(row, column + 1).Value = values[column] switch
                {
                    null => Blank.Value,
                    int i => i,
                    long l => l,
                    double d => d,
                    decimal m => m,
                    bool b => b,
                    DateTimeOffset dto => dto.UtcDateTime,
                    DateTime dt => dt,
                    DateOnly date => date.ToDateTime(TimeOnly.MinValue),
                    var other => other.ToString(),
                };
            }

            row++;
        }

        var header = worksheet.Range(1, 1, 1, Math.Max(headers.Count, 1));
        header.Style.Font.Bold = true;
        header.Style.Fill.BackgroundColor = XLColor.FromHtml("#EEF2F7");
        worksheet.SheetView.FreezeRows(1);
        if (row > 2)
        {
            worksheet.Range(1, 1, row - 1, headers.Count).SetAutoFilter();
        }

        worksheet.Columns().AdjustToContents(1, Math.Min(row, 200));

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return TypedResults.File(stream.ToArray(), ContentType, $"{fileName}.xlsx");
    }
}

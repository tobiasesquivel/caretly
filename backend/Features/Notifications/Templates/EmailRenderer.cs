using System.Net;
using System.Text;
using Clinica.Features.Clinic.Contracts;
using Clinica.Features.Notifications.Contracts;

namespace Clinica.Features.Notifications.Templates;

internal static class EmailRenderer
{
    public static (string Subject, string Html, string Text) Render(EmailRequest request, ClinicRules clinic)
    {
        var values = new Dictionary<string, string>(request.Values, StringComparer.Ordinal) { ["clinic"] = clinic.Name };
        var (subject, heading, body, highlight) = EmailTexts.For(request.Template, request.Language);
        string Fill(string text, bool html)
        {
            var builder = new StringBuilder(text);
            foreach (var (key, value) in values)
            {
                builder.Replace("{" + key + "}", html ? WebUtility.HtmlEncode(value) : value);
            }

            return builder.ToString();
        }

        var footer = EmailTexts.Footer(request.Language);
        var actionLabel = EmailTexts.ActionLabel(request.Template, request.Language);
        var actionUrl = values.GetValueOrDefault("actionUrl");
        var hasAction = actionLabel is not null && Uri.TryCreate(actionUrl, UriKind.Absolute, out var actionUri) && actionUri.Scheme is "http" or "https";
        var brand = clinic.BrandColor;
        var highlightHtml = highlight is null
            ? string.Empty
            : $"""<p style="margin:24px 0;padding:16px 20px;border-radius:14px;background:#F1F5FB;font-size:{(highlight == "{code}" ? "30px;letter-spacing:8px;font-weight:600" : "17px;font-weight:600")};color:#0B1220;text-align:center;font-variant-numeric:tabular-nums">{Fill(highlight, true)}</p>""";
        var actionHtml = hasAction
            ? $"""<p style="margin:8px 0 0;text-align:center"><a href="{WebUtility.HtmlEncode(actionUrl)}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:{brand};color:#FFFFFF;font-weight:600;text-decoration:none">{WebUtility.HtmlEncode(actionLabel)}</a></p>"""
            : string.Empty;
        var html = $"""
            <!doctype html>
            <html><body style="margin:0;background:#F5F7FA;font-family:-apple-system,'Segoe UI',Inter,Roboto,sans-serif;color:#0B1220">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border-radius:20px;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.08)">
            <tr><td style="height:6px;background:{brand}"></td></tr>
            <tr><td style="padding:28px 32px 8px;font-size:15px;font-weight:600;color:{brand}">{WebUtility.HtmlEncode(clinic.Name)}</td></tr>
            <tr><td style="padding:0 32px;font-size:24px;font-weight:600;letter-spacing:-0.02em">{Fill(heading, true)}</td></tr>
            <tr><td style="padding:12px 32px 28px;font-size:15px;line-height:1.55;color:#384152">{Fill(body, true)}{highlightHtml}{actionHtml}</td></tr>
            </table>
            <p style="max-width:520px;margin:16px auto 0;font-size:12px;color:#8A94A6">{Fill(footer, true)}{(clinic.Address is null ? string.Empty : " · " + WebUtility.HtmlEncode(clinic.Address))}</p>
            </td></tr></table></body></html>
            """;
        var text = $"{Fill(heading, false)}\n\n{Fill(body, false)}\n{(highlight is null ? string.Empty : "\n" + Fill(highlight, false) + "\n")}{(hasAction ? $"\n{actionLabel}: {actionUrl}\n" : string.Empty)}\n— {clinic.Name}";
        return (Fill(subject, false), html, text);
    }
}

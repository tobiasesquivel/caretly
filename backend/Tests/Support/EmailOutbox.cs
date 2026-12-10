using System.Text.RegularExpressions;
using Npgsql;

namespace Clinica.Tests.Support;

public static partial class EmailOutbox
{
    public static async Task<string> LatestVerificationCodeAsync(string connectionString, string email, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = new NpgsqlCommand(
            "SELECT text_body FROM notifications.email_messages WHERE \"to\" = @to ORDER BY created_at DESC LIMIT 1",
            connection);
        command.Parameters.AddWithValue("to", email);
        var body = (string?)await command.ExecuteScalarAsync(cancellationToken)
            ?? throw new InvalidOperationException($"No email was queued for {email}.");
        return CodePattern().Match(body) is { Success: true } match
            ? match.Value
            : throw new InvalidOperationException("The queued email has no 6-digit code.");
    }

    public static async Task<List<(string Subject, string Text)>> MessagesToAsync(string connectionString, string email, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = new NpgsqlCommand(
            "SELECT subject, text_body FROM notifications.email_messages WHERE \"to\" = @to ORDER BY created_at",
            connection);
        command.Parameters.AddWithValue("to", email);
        var messages = new List<(string Subject, string Text)>();
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            messages.Add((reader.GetString(0), reader.GetString(1)));
        }

        return messages;
    }

    [GeneratedRegex(@"\b\d{6}\b")]
    private static partial Regex CodePattern();
}

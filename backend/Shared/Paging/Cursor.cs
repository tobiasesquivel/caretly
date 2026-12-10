using System.Buffers.Text;
using System.Text.Json;

namespace Clinica.Shared.Paging;

public static class Cursor
{
    public static string Encode<T>(T value) =>
        Base64Url.EncodeToString(JsonSerializer.SerializeToUtf8Bytes(value));

    public static T? Decode<T>(string? cursor)
        where T : class
    {
        if (string.IsNullOrWhiteSpace(cursor))
        {
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize<T>(Base64Url.DecodeFromChars(cursor));
        }
        catch (Exception ex) when (ex is FormatException or JsonException)
        {
            return null;
        }
    }

    public static Page<TItem> ToPage<TItem, TKey>(
        List<TItem> fetched,
        int take,
        int total,
        Func<TItem, TKey> key)
    {
        if (fetched.Count <= take)
        {
            return new Page<TItem>(fetched, null, total);
        }

        fetched.RemoveAt(fetched.Count - 1);
        return new Page<TItem>(fetched, Encode(key(fetched[^1])), total);
    }
}

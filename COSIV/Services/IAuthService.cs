namespace COSIV.Services;

public interface IAuthService
{
    string GetLoginUrl();
    Task<string> HandleCallbackAsync(string code, CancellationToken ct = default);
}

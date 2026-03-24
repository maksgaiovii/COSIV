using COSIV.DTOs;
using COSIV.Models;
using COSIV.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace COSIV.Controllers;

[ApiController]
[Route("api/v1/user")]
[Authorize]
public class UserController(IMongoRepository<User> userRepo) : ControllerBase
{
    [HttpGet("preferences")]
    public async Task<IActionResult> GetPreferences(CancellationToken ct)
    {
        var userId = User.FindFirst("userId")?.Value;
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var user = await userRepo.GetByIdAsync(userId, ct);
        if (user is null) return NotFound();

        return Ok(new UserPreferencesDto(user.FavoriteSports, user.FavoriteTeams, user.FavoriteLeagues));
    }

    [HttpPut("preferences")]
    public async Task<IActionResult> UpdatePreferences([FromBody] UserPreferencesDto dto, CancellationToken ct)
    {
        var userId = User.FindFirst("userId")?.Value;
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var user = await userRepo.GetByIdAsync(userId, ct);
        if (user is null) return NotFound();

        user.FavoriteSports  = dto.FavoriteSports;
        user.FavoriteTeams   = dto.FavoriteTeams;
        user.FavoriteLeagues = dto.FavoriteLeagues;

        await userRepo.UpdateAsync(userId, user, ct);
        return Ok(new UserPreferencesDto(user.FavoriteSports, user.FavoriteTeams, user.FavoriteLeagues));
    }
}

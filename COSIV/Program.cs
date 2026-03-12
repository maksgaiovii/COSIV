using COSIV.Extensions;
using MongoDB.Bson;
using MongoDB.Driver;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddControllers();
builder.Services.AddMongoDbServices(builder.Configuration);
builder.Services.AddCors(options =>
{
    options.AddPolicy("Angular", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
var app = builder.Build();

// Eagerly resolve IMongoClient singleton so DNS/SRV lookup happens at startup,
// not lazily on the first incoming request (avoids timeout on corporate DNS).
app.Services.GetRequiredService<IMongoClient>();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors("Angular");
app.MapControllers();

app.MapGet("/api/health/db", async (IMongoDatabase db, CancellationToken ct) =>
{
    try
    {
        await db.RunCommandAsync<BsonDocument>(new BsonDocument("ping", 1), cancellationToken: ct);
        return Results.Ok(new { status = "healthy" });
    }
    catch (Exception)
    {
        return Results.StatusCode(503);
    }
});

app.Run();

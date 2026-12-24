using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.JsonWebTokens;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Antiforgery;

[ApiController]
[Route("api/Auth")]

public class AuthController : ControllerBase
{
    private static readonly PasswordHasher<Usuario> Hasher = new();
    private static readonly Usuario UsuarioDeVerificacao = new();
    private static readonly string HashDeVerificacao = Hasher.HashPassword(
        UsuarioDeVerificacao, Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));

    private readonly FinanceiroDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IAntiforgery _antiforgery;
    private readonly IWebHostEnvironment _environment;


    public AuthController(
        FinanceiroDbContext context,
        IConfiguration configuration,
        IAntiforgery antiforgery,
        IWebHostEnvironment environment)
    {
        _context = context;
        _configuration = configuration;
        _antiforgery = antiforgery;
        _environment = environment;
    }

    [HttpPost("login")]
    [EnableRateLimiting("Login")]
    public async Task<IActionResult> Login([FromBody] LoginDTO dto)
    {

        // Serializa tentativas simultâneas para a mesma conta no PostgreSQL.
        await using var transaction = await _context.Database.BeginTransactionAsync();
        var email = dto.Email.Trim().ToLowerInvariant();
        var usuario = await _context.Usuarios
            .FromSqlInterpolated($"SELECT * FROM usuarios WHERE LOWER(email) = {email} FOR UPDATE")
            .SingleOrDefaultAsync();

        var agora = DateTimeOffset.UtcNow;
        if (usuario?.LoginBloqueadoAte > agora)
        {
            Response.Headers.RetryAfter = Math.Ceiling(
                (usuario.LoginBloqueadoAte.Value - agora).TotalSeconds)
                .ToString(System.Globalization.CultureInfo.InvariantCulture);
            return StatusCode(StatusCodes.Status429TooManyRequests);
        }

        var temHash = !string.IsNullOrEmpty(usuario?.SenhaHash);
        var resultado = Hasher.VerifyHashedPassword(
            usuario ?? UsuarioDeVerificacao,
            temHash ? usuario!.SenhaHash : HashDeVerificacao,
            dto.Senha
        );

        if (usuario == null || !temHash || resultado == PasswordVerificationResult.Failed)
        {
            if (usuario != null)
            {
                usuario.TentativasLoginFalhas = usuario.LoginBloqueadoAte <= agora
                    ? 1 : usuario.TentativasLoginFalhas + 1;
                usuario.LoginBloqueadoAte = usuario.TentativasLoginFalhas >= 5
                    ? agora.AddMinutes(15) : null;
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
                if (usuario.LoginBloqueadoAte is { } bloqueadoAte)
                {
                    Response.Headers.RetryAfter = Math.Ceiling((bloqueadoAte - agora).TotalSeconds)
                        .ToString(System.Globalization.CultureInfo.InvariantCulture);
                    return StatusCode(StatusCodes.Status429TooManyRequests);
                }
            }
            return Unauthorized("E-mail ou senha inválidos.");
        }

        usuario!.TentativasLoginFalhas = 0;
        usuario.LoginBloqueadoAte = null;
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        var chave = _configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Chave JWT não configurada");

        var chaveSegura = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(chave));

        var configuracaoToken = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
        new Claim("sub", usuario.Id.ToString()),
        new Claim("session_version", usuario.SessaoVersao.ToString(System.Globalization.CultureInfo.InvariantCulture))
    }),

            Expires = DateTime.UtcNow.AddMinutes(30),
            Issuer = _configuration["Jwt:Issuer"],
            Audience = _configuration["Jwt:Audience"],

            SigningCredentials = new SigningCredentials(
                chaveSegura,
                SecurityAlgorithms.HmacSha256)
        };

        var token = new JsonWebTokenHandler()
    .CreateToken(configuracaoToken);


        var opcoes = new CookieOptions
        {
            HttpOnly = true,
            Secure = !_environment.IsDevelopment() || Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Expires = DateTimeOffset.UtcNow.AddMinutes(30),
            Path = "/"
        };

        Response.Cookies.Append("dabar_token", token, opcoes);
        return Ok();
    }

    [HttpPost("logout")]
    [Microsoft.AspNetCore.Authorization.Authorize]
    public async Task<IActionResult> Logout()
    {
        var idTexto = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");
        var versaoTexto = User.FindFirstValue("session_version");
        if (!long.TryParse(idTexto, out var idUsuario) ||
            !long.TryParse(versaoTexto, out var versaoToken))
            return Unauthorized();

        await _context.Usuarios
            .Where(u => u.Id == idUsuario && u.SessaoVersao == versaoToken)
            .ExecuteUpdateAsync(atualizacao => atualizacao
                .SetProperty(u => u.SessaoVersao, u => u.SessaoVersao + 1));

        Response.Cookies.Delete("dabar_token", new CookieOptions
        {
            HttpOnly = true,
            Secure = !_environment.IsDevelopment() || Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/"
        });
        return NoContent();
    }

    [HttpGet("csrf")]
    public IActionResult Csrf()
    {
        var tokens = _antiforgery.GetAndStoreTokens(HttpContext);
        Response.Cookies.Append("XSRF-TOKEN", tokens.RequestToken
            ?? throw new InvalidOperationException("Token CSRF não gerado."), new CookieOptions
        {
            HttpOnly = false,
            Secure = !_environment.IsDevelopment() || Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/"
        });
        return NoContent();
    }

}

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

        var usuario = await _context.Usuarios
    .FirstOrDefaultAsync(u => u.Email == dto.Email);

        var temHash = !string.IsNullOrEmpty(usuario?.SenhaHash);
        var resultado = Hasher.VerifyHashedPassword(
            usuario ?? UsuarioDeVerificacao,
            temHash ? usuario!.SenhaHash : HashDeVerificacao,
            dto.Senha
        );

        if (usuario == null || !temHash || resultado == PasswordVerificationResult.Failed)
        {
            return Unauthorized("E-mail ou senha inválidos.");
        }

        var chave = _configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Chave JWT não configurada");

        var chaveSegura = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(chave));

        var configuracaoToken = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
        new Claim("sub", usuario.Id.ToString())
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
    public IActionResult Logout()
    {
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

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

    public AuthController(
        FinanceiroDbContext context,
        IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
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
            Secure = Request.IsHttps,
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
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path = "/"
        });
        return NoContent();
    }
}
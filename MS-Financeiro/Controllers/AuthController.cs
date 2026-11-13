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


[ApiController]
[Route("api/Auth")]

public class AuthController : ControllerBase
{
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
    public async Task<IActionResult> Login([FromBody] LoginDTO dto)
    {

        var usuario = await _context.Usuarios
    .FirstOrDefaultAsync(u => u.Email == dto.Email);

        if (usuario == null || string.IsNullOrEmpty(usuario.SenhaHash))
            return Unauthorized("E-mail ou senha inválidos");

        var hasher = new PasswordHasher<Usuario>();

        var resultado = hasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash!,
            dto.Senha
        );

        if (resultado == PasswordVerificationResult.Failed)
        {
            return Unauthorized("Email ou senha invalidos");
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

        return Ok(new { token });

    }


}
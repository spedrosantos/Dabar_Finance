using System.Security.Cryptography.X509Certificates;
using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Identity;

[ApiController]
[Route("api/Auth")]

public class AuthController : ControllerBase
{
    private readonly FinanceiroDbContext _context;

    public AuthController(FinanceiroDbContext context)
    {
        _context = context;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDTO dto)
    {

        var usuario = await _context.Usuarios
    .FirstOrDefaultAsync(u => u.Email == dto.Email);

        if (usuario == null)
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

        return Ok("Login realizado");

    }


}
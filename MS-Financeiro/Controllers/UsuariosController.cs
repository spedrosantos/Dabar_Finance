using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Microsoft.AspNetCore.RateLimiting;


[ApiController]
[Route("api/usuarios")]
public class UsuariosController : ControllerBase
{
    private long? ObterIdUsuario()
    {
        var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");

        if (!long.TryParse(idToken, out var idUsuario))
            return null;

        return idUsuario;
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> MeuPerfil()
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var usuario = await _context.Usuarios.FindAsync(idUsuario.Value);

        if (usuario == null)
        {
            return NotFound();
        }

        return Ok(new
        {
            usuario.Id,
            usuario.Nome,
            usuario.Email
        });

    }

    [HttpPost]
    [EnableRateLimiting("Cadastro")]
    public async Task<IActionResult> Cadastrar([FromBody] CadastrarUsuarioDTO dto)
    {
        var usuario = new Usuario
        {
            Nome = dto.Nome,
            Email = dto.Email
        };

        bool existe = await _context.Usuarios
        .AnyAsync(u => u.Email == dto.Email);

        if (existe)
        {
            return Conflict("E-mail já cadastrado");
        }

        var hasher = new PasswordHasher<Usuario>();

        usuario.SenhaHash = hasher.HashPassword(usuario, dto.Senha);

        _context.Usuarios.Add(usuario);
        await _context.SaveChangesAsync();

        return StatusCode(201, new
        {
            usuario.Id,
            usuario.Nome,
            usuario.Email
        });

    }


    private readonly FinanceiroDbContext _context;

    public UsuariosController(FinanceiroDbContext context)
    {
        _context = context;
    }
}

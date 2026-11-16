using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authorization;

[Authorize]
[ApiController]
[Route("api/usuarios")]
public class UsuariosController : ControllerBase
{
    [HttpGet]
    public async Task<List<Usuario>> Listar()
    {
        var usuarios = await _context.Usuarios.ToListAsync();

        return usuarios;
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Usuario?>> BuscarId(long id)
    {
        var usuario = await _context.Usuarios.FindAsync(id);

        if (usuario == null)
            return NotFound();

        return Ok(usuario);

    }

    [HttpPost]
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

        return CreatedAtAction(nameof(BuscarId), new { id = usuario.Id }, usuario);

    }


    private readonly FinanceiroDbContext _context;

    public UsuariosController(FinanceiroDbContext context)
    {
        _context = context;
    }
}
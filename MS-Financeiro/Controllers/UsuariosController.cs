using System.Security.Cryptography.X509Certificates;
using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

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
    public IActionResult Cadastrar([FromBody] Usuario usuario)
    {
        return Ok(usuario);

    }


    private readonly FinanceiroDbContext _context;

    public UsuariosController(FinanceiroDbContext context)
    {
        _context = context;
    }
}
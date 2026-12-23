
using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

[Authorize]
[ApiController]
[Route("api/categorias")]
public class CategoriasController : ControllerBase
{
    private readonly FinanceiroDbContext _context;

    public CategoriasController(FinanceiroDbContext context)
    {
        _context = context;
    }

    private long? ObterIdUsuario()
    {
        var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");

        if (!long.TryParse(idToken, out var idUsuario))
            return null;

        return idUsuario;
    }

    [HttpGet]
    public async Task<ActionResult<List<Categoria>>> Listar()
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
            return Unauthorized();

        var categorias = await _context.Categorias
            .Where(c => c.UsuarioId == idUsuario.Value)
            .OrderBy(c => c.Tipo)
            .ThenBy(c => c.Nome)
            .ToListAsync();

        return Ok(categorias);
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<Categoria>> BuscarId(long id)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
            return Unauthorized();

        var categoria = await _context.Categorias
            .FirstOrDefaultAsync(c =>
                c.Id == id && c.UsuarioId == idUsuario.Value);

        if (categoria == null)
            return NotFound("Categoria não encontrada.");

        return Ok(categoria);
    }

    [HttpPost]
    public async Task<IActionResult> Cadastrar([FromBody] CategoriaDTO dto)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
            return Unauthorized();

        if (string.IsNullOrWhiteSpace(dto.Nome))
            return BadRequest("Nome da categoria obrigatório.");

        if (dto.Tipo != "RECEITA" && dto.Tipo != "DESPESA")
            return BadRequest("Tipo de categoria inválido.");

        string nome = dto.Nome.Trim();

        bool categoriaExiste = await _context.Categorias
            .AnyAsync(c =>
                c.UsuarioId == idUsuario.Value &&
                c.Tipo == dto.Tipo &&
                c.Nome.ToLower() == nome.ToLower());

        if (categoriaExiste)
            return Conflict("Já existe uma categoria com esse nome e tipo.");

        var categoria = new Categoria
        {
            UsuarioId = idUsuario.Value,
            Nome = nome,
            Tipo = dto.Tipo
        };

        _context.Categorias.Add(categoria);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(BuscarId),
            new { id = categoria.Id },
            categoria);
    }

    [HttpPut("{id:long}")]
    public async Task<IActionResult> Atualizar(
        long id,
        [FromBody] CategoriaDTO dto)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
            return Unauthorized();

        var categoria = await _context.Categorias
            .FirstOrDefaultAsync(c =>
                c.Id == id && c.UsuarioId == idUsuario.Value);

        if (categoria == null)
            return NotFound("Categoria não encontrada.");

        if (string.IsNullOrWhiteSpace(dto.Nome))
            return BadRequest("Nome da categoria obrigatório.");

        if (dto.Tipo != "RECEITA" && dto.Tipo != "DESPESA")
            return BadRequest("Tipo de categoria inválido.");

        string nome = dto.Nome.Trim();

        bool categoriaExiste = await _context.Categorias
            .AnyAsync(c =>
                c.Id != id &&
                c.UsuarioId == idUsuario.Value &&
                c.Tipo == dto.Tipo &&
                c.Nome.ToLower() == nome.ToLower());

        if (categoriaExiste)
            return Conflict("Já existe uma categoria com esse nome e tipo.");

        bool possuiMovimentacoes = await _context.Movimentacoes
            .AnyAsync(m => m.CategoriaId == id);

        if (possuiMovimentacoes && categoria.Tipo != dto.Tipo)
            return Conflict("Não é possível alterar o tipo de uma categoria que possui movimentações.");

        categoria.Nome = nome;
        categoria.Tipo = dto.Tipo;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Excluir(long id)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
            return Unauthorized();

        var categoria = await _context.Categorias
            .FirstOrDefaultAsync(c =>
                c.Id == id && c.UsuarioId == idUsuario.Value);

        if (categoria == null)
            return NotFound("Categoria não encontrada.");

        bool possuiMovimentacoes = await _context.Movimentacoes
            .AnyAsync(m => m.CategoriaId == id);

        if (possuiMovimentacoes)
            return Conflict("Não é possível excluir uma categoria que possui movimentações.");

        _context.Categorias.Remove(categoria);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}

using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;


[Authorize]
[ApiController]
[Route("api/movimentacoes")]
public class MovimentacoesController : ControllerBase
{

    private long? ObterIdUsuario()
    {
        var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");

        if (!long.TryParse(idToken, out var idUsuario))
            return null;

        return idUsuario;
    }

    [HttpGet]
    public async Task<ActionResult<List<Movimentacao>>> Listar()
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var contas = await _context.Contas
        .Where(c => c.UsuarioId == idUsuario)
        .Select(c => c.Id)
        .ToListAsync();

        var movimentacoes = await _context.Movimentacoes
        .Where(m => contas.Contains(m.ContaId))
        .ToListAsync();

        return movimentacoes;
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<Movimentacao?>> BuscarId(long id)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var idsContas = await _context.Contas
    .Where(c => c.UsuarioId == idUsuario.Value)
    .Select(c => c.Id)
    .ToListAsync();

        var movimentacao = await _context.Movimentacoes
        .FirstOrDefaultAsync(m =>
        m.Id == id && idsContas.Contains(m.ContaId));

        if (movimentacao == null)
            return NotFound();

        return Ok(movimentacao);

    }

    [HttpPost]
    public async Task<IActionResult> CadastrarMovimentacao([FromBody] CadastrarMovimentacaoDTO dto)
    {

        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var movimentacao = new Movimentacao
        {
            ContaId = dto.ContaId,
            Valor = dto.Valor,
            Tipo = dto.Tipo,
            Descricao = dto.Descricao,
            DataMovimentacao = dto.DataMovimentacao,
            CategoriaId = dto.CategoriaId
        };


        if (movimentacao.Tipo == "RECEITA" && movimentacao.Valor <= 0)
        {
            return BadRequest("Valor Invalido");
        }

        if (movimentacao.Tipo == "DESPESA" && movimentacao.Valor >= 0)
        {
            return BadRequest("Valor Invalido");
        }
        if (movimentacao.Tipo != "RECEITA" && movimentacao.Tipo != "DESPESA")
        {
            return BadRequest("Tipo de movimentacao invalida");
        }

        if (dto.CategoriaId == null)
        {
            return BadRequest("Categoria obrigatória.");
        }

        var categoriaValida = await _context.Categorias
            .AnyAsync(c =>
                c.Id == dto.CategoriaId &&
                c.UsuarioId == idUsuario.Value &&
                c.Tipo == dto.Tipo
            );

        if (!categoriaValida)
        {
            return BadRequest("Categoria inválida para esta movimentação.");
        }

        await using var transacao = await _context.Database.BeginTransactionAsync();

        var contas = await _context.Contas
          .FromSqlInterpolated(
              $"SELECT * FROM contas WHERE id = {dto.ContaId} FOR UPDATE")
              .ToListAsync();

        var conta = contas.FirstOrDefault();

        if (conta == null)
        {
            return NotFound();
        }

        if (conta.UsuarioId != idUsuario.Value)
        {
            return NotFound();
        }

        if (!conta.Ativa)
        {
            return Conflict("Conta arquivada não pode receber movimentações.");
        }


        decimal saldoOrigem = await _context.Movimentacoes.Where(s => s.ContaId == dto.ContaId).SumAsync(v => v.Valor);

        if (dto.Tipo == "DESPESA" && saldoOrigem + dto.Valor < 0)
        {
            return BadRequest("Saldo Insuficiente");
        }

        _context.Movimentacoes.Add(movimentacao);
        await _context.SaveChangesAsync();

        await transacao.CommitAsync();


        return CreatedAtAction(nameof(BuscarId), new { id = movimentacao.Id }, movimentacao);

    }


    private readonly FinanceiroDbContext _context;

    public MovimentacoesController(FinanceiroDbContext context)
    {
        _context = context;
    }
}

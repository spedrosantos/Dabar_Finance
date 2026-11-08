using System.Security.Cryptography.X509Certificates;
using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using System.Diagnostics.CodeAnalysis;
using System.ComponentModel.DataAnnotations;

[ApiController]
[Route("api/movimentacoes")]
public class MovimentacoesController : ControllerBase
{
    [HttpGet]
    public async Task<List<Movimentacao>> Listar()
    {
        var movimentacoes = await _context.Movimentacoes.ToListAsync();

        return movimentacoes;
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<Movimentacao?>> BuscarId(long id)
    {
        var movimentacao = await _context.Movimentacoes.FindAsync(id);

        if (movimentacao == null)
            return NotFound();

        return Ok(movimentacao);

    }

    [HttpPost]
    public async Task<IActionResult> CadastrarMovimentacao([FromBody] CadastrarMovimentacaoDTO dto)
    {
        var movimentacao = new Movimentacao
        {
            ContaId = dto.ContaId,
            Valor = dto.Valor,
            Tipo = dto.Tipo,
            Descricao = dto.Descricao,
            DataMovimentacao = dto.DataMovimentacao
        };


        if (movimentacao.Tipo == "RECEITA" && movimentacao.Valor <=0)
        {
            return BadRequest("Valor Invalido");
        }

        if (movimentacao.Tipo == "DESPESA" && movimentacao.Valor >=0)
        {
            return BadRequest("Valor Invalido");
        }
        if (movimentacao.Tipo != "RECEITA" && movimentacao.Tipo != "DESPESA")
        {
            return BadRequest("Tipo de movimentacao invalida");
        }

        bool contaExiste = await _context.Contas.AnyAsync(c => c.Id == dto.ContaId);

        if (!contaExiste)
        {
            return BadRequest("Essa conta nao existe");
        }

        _context.Movimentacoes.Add(movimentacao);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(BuscarId), new { id = movimentacao.Id }, movimentacao);




    }


    private readonly FinanceiroDbContext _context;

    public MovimentacoesController(FinanceiroDbContext context)
{
    _context = context;
}
}
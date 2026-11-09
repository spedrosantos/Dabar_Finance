using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;

[ApiController]
[Route("api/transferencias")]
public class TransferenciasController : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult> Transferir([FromBody] TransferirDTO dto)
    {
        var contaOrigem = await _context.Contas.FindAsync(dto.ContaOrigemId);

        var contaDestino = await _context.Contas.FindAsync(dto.ContaDestinoId);

        var transferenciaId = Guid.NewGuid();

        var movimentacaoSaida = new Movimentacao();

        movimentacaoSaida.Valor = -dto.Valor;

        if (contaOrigem == null || contaDestino == null)
        {
            return NotFound("Conta nao exite");
        }

        if (contaOrigem.UsuarioId != contaDestino.UsuarioId)
        {
            return BadRequest("As contas pertcem a usuarios diferentes");
        }

        if (dto.Valor <= 0)
        {
            return BadRequest("O valor deve ser maior que zero");
        }

        if (dto.ContaOrigemId == dto.ContaDestinoId)
        {
            return BadRequest("A conta de destino nao pode ser a mesma que a de origem");
        }
        
        decimal saldoOrigem = await _context.Movimentacoes.Where(s => s.ContaId == dto.ContaOrigemId).SumAsync(v => v.Valor);

        if (saldoOrigem < dto.Valor)
        {
            return BadRequest("Saldo Insuficiente");
        }

        return Ok("Transferencia realizada");
    }

    private readonly FinanceiroDbContext _context;

    public TransferenciasController(FinanceiroDbContext context)
    {
        _context = context;
    }
}


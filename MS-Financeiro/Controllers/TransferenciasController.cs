using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

[Authorize]
[ApiController]
[Route("api/transferencias")]
public class TransferenciasController : ControllerBase
{
    private long? ObterIdUsuario()
    {
        var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");

        if (!long.TryParse(idToken, out var idUsuario))
            return null;

        return idUsuario;
    }

    [HttpPost]
    public async Task<ActionResult> Transferir([FromBody] TransferirDTO dto)
    {

        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        if (!Request.Headers.TryGetValue("Idempotency-Key", out var chaveHeader) ||
            chaveHeader.Count != 1 || !Guid.TryParseExact(chaveHeader.ToString(), "D", out var chave) ||
            chave == Guid.Empty)
            return BadRequest("Idempotency-Key deve ser um UUID válido.");

        await using var transacao = await _context.Database.BeginTransactionAsync();
        var hash = Idempotencia.Hash(dto);
        var (registro, nova) = await Idempotencia.ReservarAsync(_context, idUsuario.Value,
            Idempotencia.Transferencia, chave, hash);
        if (!nova)
        {
            if (registro.HashRequisicao != hash)
                return Conflict("Chave de idempotência já usada com dados diferentes.");
            return Ok("Transferencia realizada");
        }

        var contaOrigem = await _context.Contas.AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == dto.ContaOrigemId);

        var contaDestino = await _context.Contas.AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == dto.ContaDestinoId);



        var transferenciaId = Guid.NewGuid();

        var movimentacaoSaida = new Movimentacao();

        movimentacaoSaida.Valor = -dto.Valor;

        movimentacaoSaida.Tipo = "TRANSFERENCIA_SAIDA";

        movimentacaoSaida.Descricao = "Transferência enviada";

        movimentacaoSaida.ContaId = dto.ContaOrigemId;

        movimentacaoSaida.TransferenciaId = transferenciaId;

        movimentacaoSaida.DataMovimentacao = DateOnly.FromDateTime(DateTime.Today);

        var movimentacaoEntrada = new Movimentacao();

        movimentacaoEntrada.Valor = dto.Valor;

        movimentacaoEntrada.Tipo = "TRANSFERENCIA_ENTRADA";

        movimentacaoEntrada.Descricao = "Transferência recebida";

        movimentacaoEntrada.ContaId = dto.ContaDestinoId;

        movimentacaoEntrada.TransferenciaId = transferenciaId;

        movimentacaoEntrada.DataMovimentacao = DateOnly.FromDateTime(DateTime.Today);

        if (contaOrigem == null || contaDestino == null)
        {
            return NotFound("Conta nao exite");
        }
        if (contaOrigem.UsuarioId != idUsuario.Value ||
                   contaDestino.UsuarioId != idUsuario.Value)
        {
            return NotFound("Conta não encontrada");
        }
        
        if (dto.Valor <= 0)
        {
            return BadRequest("O valor deve ser maior que zero");
        }

        if (dto.ContaOrigemId == dto.ContaDestinoId)
        {
            return BadRequest("A conta de destino nao pode ser a mesma que a de origem");
        }


        var primeiroId = Math.Min(dto.ContaOrigemId, dto.ContaDestinoId);
        var segundoId = Math.Max(dto.ContaOrigemId, dto.ContaDestinoId);

        var primeiraConta = await _context.Contas
            .FromSqlInterpolated($"SELECT * FROM contas WHERE id = {primeiroId} FOR UPDATE")
            .SingleAsync();
        var segundaConta = await _context.Contas
            .FromSqlInterpolated($"SELECT * FROM contas WHERE id = {segundoId} FOR UPDATE")
            .SingleAsync();

        if (!primeiraConta.Ativa || !segundaConta.Ativa)
        {
            return Conflict("Contas arquivadas não podem participar de transferências.");
        }

        decimal saldoOrigem = await _context.Movimentacoes.Where(s => s.ContaId == dto.ContaOrigemId).SumAsync(v => v.Valor);

        if (saldoOrigem < dto.Valor)
        {
            return BadRequest("Saldo Insuficiente");
        }

        _context.Movimentacoes.Add(movimentacaoSaida);
        _context.Movimentacoes.Add(movimentacaoEntrada);
        await _context.SaveChangesAsync();

        await Idempotencia.ConcluirAsync(_context, idUsuario.Value,
            Idempotencia.Transferencia, chave, movimentacaoSaida.Id);

        await transacao.CommitAsync();

        return Ok("Transferencia realizada");
    }

    private readonly FinanceiroDbContext _context;

    public TransferenciasController(FinanceiroDbContext context)
    {
        _context = context;
    }
}


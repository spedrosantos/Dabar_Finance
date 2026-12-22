using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;


[Authorize]
[ApiController]
[Route("api/contas")]
public class ContasController : ControllerBase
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
    public async Task<ActionResult<List<Conta>>> Listar()
    {

        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var contas = await _context.Contas
        .Where(c => c.UsuarioId == idUsuario.Value)
        .ToListAsync();

        return contas;
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<Conta?>> BuscarId(long id)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var conta = await _context.Contas
        .FirstOrDefaultAsync(c =>
    c.Id == id && c.UsuarioId == idUsuario.Value);

        if (conta == null)
            return NotFound();

        return Ok(conta);

    }

    [HttpPost]
    public async Task<IActionResult> CadastrarConta([FromBody] CadastrarContaDTO dto)
    {

        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var conta = new Conta
        {
            UsuarioId = idUsuario.Value,
            InstituicaoId = dto.InstituicaoId,
            Nome = dto.Nome,
            Tipo = dto.Tipo,
            Agencia = dto.Agencia,
            Numero = dto.Numero
        };


        if (dto.Tipo != "BANCO" && dto.Tipo != "CARTEIRA")
        {
            return BadRequest("Tipo de conta invalido");
        }

        if (dto.Tipo == "BANCO" && dto.InstituicaoId == null)
        {
            return BadRequest("Instituicao Finaceira Obrigatoria");
        }

        if (dto.Tipo == "BANCO" && string.IsNullOrWhiteSpace(dto.Agencia))
        {
            return BadRequest("Agencia Obrigatoria");
        }
        if (dto.Tipo == "BANCO" && string.IsNullOrWhiteSpace(dto.Numero))
        {
            return BadRequest("Numero da conta Obrigatoria");
        }

        if (dto.Tipo == "BANCO")
        {
            bool instituicaoExiste = await _context.Instituicoes
           .AnyAsync(c => c.Id == dto.InstituicaoId);
            if (!instituicaoExiste)
            {
                return BadRequest("Instituicao nao existe");
            }
        }

        _context.Contas.Add(conta);
        await _context.SaveChangesAsync();



        return CreatedAtAction(nameof(BuscarId), new { id = conta.Id }, conta);

    }

    [HttpGet("{id:long}/saldo")]
    public async Task<ActionResult> ConsultarSaldo(long id)
    {
        var conta = await _context.Contas.FindAsync(id);

        if (conta == null)
        {
            return NotFound("Conta nao encontrada");
        }

        var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier)
    ?? User.FindFirstValue("sub");

        if (!long.TryParse(idToken, out var idUsuario))
            return Unauthorized();

        if (conta.UsuarioId != idUsuario)
            return NotFound("Conta não encontrada");

        decimal total = await _context.Movimentacoes.Where(s => s.ContaId == id).SumAsync(v => v.Valor);

        return Ok(new { saldo = total });

    }

    [HttpGet("saldo/consolidado")]
    public async Task<ActionResult> ConsultarSaldoConsolidado()
    {

        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var contas = await _context.Contas
            .Where(c => c.UsuarioId == idUsuario)
            .ToListAsync();

        var idsContas = contas.Select(c => c.Id).ToList();

        var movimentacoes = await _context.Movimentacoes.Where(m => idsContas.Contains(m.ContaId)).ToListAsync();

        decimal saldoConsolidado = movimentacoes.Sum(m => m.Valor);

        return Ok(saldoConsolidado);


    }

    [HttpPatch("{id:long}/arquivar")]
    public async Task<IActionResult> Arquivar(long id)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
            return Unauthorized();

        var conta = await _context.Contas
            .FirstOrDefaultAsync(c =>
                c.Id == id && c.UsuarioId == idUsuario.Value);

        if (conta == null)
            return NotFound("Conta não encontrada.");

        if (!conta.Ativa)
            return BadRequest("Esta conta já está arquivada.");

        conta.Ativa = false;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpPatch("{id:long}/reativar")]
    public async Task<IActionResult> Reativar(long id)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
            return Unauthorized();

        var conta = await _context.Contas
            .FirstOrDefaultAsync(c =>
                c.Id == id && c.UsuarioId == idUsuario.Value);

        if (conta == null)
            return NotFound("Conta não encontrada.");

        if (conta.Ativa)
            return BadRequest("Esta conta já está ativa.");

        conta.Ativa = true;

        await _context.SaveChangesAsync();

        return NoContent();
    }


    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Excluir(long id)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
            return Unauthorized();

        var conta = await _context.Contas
            .FirstOrDefaultAsync(c =>
                c.Id == id && c.UsuarioId == idUsuario.Value);

        if (conta == null)
            return NotFound("Conta não encontrada.");

        bool possuiMovimentacoes = await _context.Movimentacoes
            .AnyAsync(m => m.ContaId == id);

        if (possuiMovimentacoes)
            return Conflict("Não é possível excluir uma conta que possui movimentações. Arquive-a.");

        _context.Contas.Remove(conta);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpGet("{id:long}/extrato")]
    public async Task<ActionResult> ConsultarExtrato(long id, DateOnly? dataInicio, DateOnly? dataFim)
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var conta = await _context.Contas
    .FirstOrDefaultAsync(c =>
        c.Id == id && c.UsuarioId == idUsuario.Value);

        if (conta == null)
        {
            return NotFound("Conta não encontrada");
        }

        var query = _context.Movimentacoes.Where(e => e.ContaId == id);

        if (dataInicio.HasValue && dataFim.HasValue && dataInicio.Value > dataFim.Value)
        {
            return BadRequest("A data inicial não pode ser maior que a data final.");
        }

        if (dataInicio.HasValue)
        {
            query = query.Where(e => e.DataMovimentacao >= dataInicio.Value);
        }

        if (dataFim.HasValue)
        {
            query = query.Where(e => e.DataMovimentacao <= dataFim.Value);
        }

        List<Movimentacao> extrato = await query
       .OrderByDescending(m => m.DataMovimentacao)
       .ToListAsync();

        return Ok(extrato);
    }


    private readonly FinanceiroDbContext _context;

    public ContasController(FinanceiroDbContext context)
    {
        _context = context;
    }
}
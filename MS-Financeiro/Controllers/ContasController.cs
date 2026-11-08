using System.Security.Cryptography.X509Certificates;
using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;

[ApiController]
[Route("api/contas")]
public class ContasController : ControllerBase
{
    [HttpGet]
    public async Task<List<Conta>> Listar()
    {
        var contas = await _context.Contas.ToListAsync();

        return contas;
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<Conta?>> BuscarId(long id)
    {
        var conta = await _context.Contas.FindAsync(id);

        if (conta == null)
            return NotFound();

        return Ok(conta);

    }

    [HttpPost]
    public async Task<IActionResult> CadastrarConta([FromBody] CadastrarContaDTO dto)
    {
        var conta = new Conta
        {
            UsuarioId = dto.UsuarioId,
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

        bool usuarioExiste = await _context.Usuarios
        .AnyAsync(c => c.Id == dto.UsuarioId);

        if (!usuarioExiste)
        {
            return BadRequest("Usuario nao existe");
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

        decimal total = await _context.Movimentacoes.Where(s => s.ContaId == id).SumAsync(v => v.Valor);

        return Ok(new { saldo = total });

    }

    [HttpGet ("{id:long}/extrato")]
    public async Task<ActionResult> ConsultarExtrato(long id)
    {
        var conta = await _context.Contas.FindAsync(id);

        if (conta == null)
        {
            return NotFound("Conat nao econtrada");
        }

        List<Movimentacao> extrato = await _context.Movimentacoes.Where(e => e.ContaId == id).OrderByDescending(m => m.DataMovimentacao).ToListAsync();

        return Ok(extrato);
    }


    private readonly FinanceiroDbContext _context;

    public ContasController(FinanceiroDbContext context)
    {
        _context = context;
    }
}
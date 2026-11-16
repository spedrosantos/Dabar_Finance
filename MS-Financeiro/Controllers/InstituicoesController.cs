using System.Security.Cryptography.X509Certificates;
using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[Authorize]
[ApiController]
[Route("api/instituicoes")]
public class InstituicoesController : ControllerBase
{
    [HttpGet]
    public async Task<List<Instituicao>> Listar()
    {
        var instituicoes = await _context.Instituicoes.ToListAsync();

        return instituicoes;
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<Instituicao?>> BuscarId(long id)
    {
        var instituicao = await _context.Instituicoes.FindAsync(id);

        if (instituicao == null)
            return NotFound();

        return Ok(instituicao);

    }


    private readonly FinanceiroDbContext _context;

    public InstituicoesController(FinanceiroDbContext context)
    {
        _context = context;
    }
}
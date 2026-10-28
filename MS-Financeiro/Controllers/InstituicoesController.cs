using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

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

    private readonly FinanceiroDbContext _context;

    public InstituicoesController(FinanceiroDbContext context)
    {
        _context = context;
    }
}
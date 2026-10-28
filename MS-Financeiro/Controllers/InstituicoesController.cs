using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/instituicoes")]
public class InstituicoesController : ControllerBase
{
    [HttpGet]
    public string Listar()
    {

        return "instituicoes";
    }

    private readonly FinanceiroDbContext _context;

    public InstituicoesController(FinanceiroDbContext context)
    {
        _context = context;
    }
}
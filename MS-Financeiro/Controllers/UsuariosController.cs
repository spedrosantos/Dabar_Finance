using DabarFinance.Financeiro.Api.Data;
using DabarFinance.Financeiro.Api.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DabarFinance.Financeiro.Api.DTOs;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Cryptography;
using System.Text;
using DabarFinance.Financeiro.Api.Services;
using System.Net.Mail;


[ApiController]
[Route("api/usuarios")]
public class UsuariosController : ControllerBase
{
    private long? ObterIdUsuario()
    {
        var idToken = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");

        if (!long.TryParse(idToken, out var idUsuario))
            return null;

        return idUsuario;
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> MeuPerfil()
    {
        var idUsuario = ObterIdUsuario();

        if (idUsuario == null)
        {
            return Unauthorized();
        }

        var usuario = await _context.Usuarios.FindAsync(idUsuario.Value);

        if (usuario == null)
        {
            return NotFound();
        }

        return Ok(new
        {
            usuario.Id,
            usuario.Nome,
            usuario.Email
        });

    }

    [HttpPost]
    [EnableRateLimiting("Cadastro")]
    public async Task<IActionResult> Cadastrar([FromBody] CadastrarUsuarioDTO dto)
    {
        if (!_emailCadastro.Configurado)
            return StatusCode(StatusCodes.Status503ServiceUnavailable, "Cadastro indisponível.");

        var email = dto.Email.Trim().ToLowerInvariant();
        var nome = dto.Nome.Trim();
        if (string.IsNullOrWhiteSpace(nome))
            return BadRequest("Nome obrigatório.");

        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var hash = HashToken(token);
        var expiracao = DateTimeOffset.UtcNow.AddHours(24);

        await _context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO solicitacoes_cadastro (email, nome, token_hash, expira_em) VALUES ({email}, {nome}, {hash}, {expiracao}) ON CONFLICT (email) DO UPDATE SET nome = EXCLUDED.nome, token_hash = EXCLUDED.token_hash, expira_em = EXCLUDED.expira_em");

        try
        {
            await _emailCadastro.EnviarAsync(email, token);
        }
        catch (Exception erro) when (erro is SmtpException or InvalidOperationException)
        {
            _logger.LogError(erro, "Falha no envio da confirmação de cadastro.");
            return StatusCode(StatusCodes.Status503ServiceUnavailable, "Cadastro indisponível. Tente novamente.");
        }

        return Accepted(new { mensagem = "Confira o e-mail para concluir o cadastro, se ainda não tiver uma conta." });
    }

    [HttpPost("confirmar-cadastro")]
    [EnableRateLimiting("ConfirmacaoCadastro")]
    public async Task<IActionResult> ConfirmarCadastro([FromBody] ConfirmarCadastroDTO dto)
    {
        await using var transacao = await _context.Database.BeginTransactionAsync();
        var hash = HashToken(dto.Token.ToUpperInvariant());
        var solicitacoes = await _context.SolicitacoesCadastro
            .FromSqlInterpolated($"SELECT * FROM solicitacoes_cadastro WHERE token_hash = {hash} FOR UPDATE")
            .ToListAsync();
        var solicitacao = solicitacoes.SingleOrDefault();
        if (solicitacao == null || solicitacao.ExpiraEm <= DateTimeOffset.UtcNow)
            return BadRequest("Link de confirmação inválido ou expirado.");

        var jaExiste = await _context.Usuarios.AnyAsync(u => u.Email.ToLower() == solicitacao.Email);
        if (jaExiste)
        {
            _context.SolicitacoesCadastro.Remove(solicitacao);
            await _context.SaveChangesAsync();
            await transacao.CommitAsync();
            return Conflict("Conta já existente. Faça login.");
        }

        var usuario = new Usuario { Nome = solicitacao.Nome, Email = solicitacao.Email };
        usuario.SenhaHash = new PasswordHasher<Usuario>().HashPassword(usuario, dto.Senha);
        _context.Usuarios.Add(usuario);
        _context.SolicitacoesCadastro.Remove(solicitacao);
        await _context.SaveChangesAsync();
        await transacao.CommitAsync();
        return NoContent();
    }

    private static string HashToken(string token) => Convert.ToHexString(
        SHA256.HashData(Encoding.UTF8.GetBytes(token)));


    private readonly FinanceiroDbContext _context;
    private readonly EmailCadastro _emailCadastro;
    private readonly ILogger<UsuariosController> _logger;

    public UsuariosController(FinanceiroDbContext context, EmailCadastro emailCadastro,
        ILogger<UsuariosController> logger)
    {
        _context = context;
        _emailCadastro = emailCadastro;
        _logger = logger;
    }
}
